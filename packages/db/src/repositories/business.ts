import type { BusinessRepository, BusinessSummary } from "@repo/application";
import { ConflictError, NotFoundError } from "@repo/domain";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../client";
import { createId } from "../cuid2";
import { business, member, organization } from "../schema";

const summaryColumns = {
	id: business.id,
	organizationId: business.organizationId,
	organizationName: organization.name,
	description: business.description,
	phone: business.phone,
	address: business.address,
	status: business.status,
	submittedAt: business.submittedAt,
	reviewedAt: business.reviewedAt,
	rejectionReason: business.rejectionReason,
};

function toSummary(row: BusinessSummary): BusinessSummary {
	return row;
}

function baseSlug(name: string): string {
	const slug = name
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 40);

	return slug || "negocio";
}

async function uniqueSlug(name: string): Promise<string> {
	const base = baseSlug(name);

	for (let attempt = 0; attempt < 5; attempt += 1) {
		const candidate =
			attempt === 0 ? base : `${base}-${createId().slice(0, 6)}`;
		const [existing] = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.slug, candidate))
			.limit(1);

		if (!existing) return candidate;
	}

	return `${base}-${createId()}`;
}

export const businessRepository: BusinessRepository = {
	async submitApplication(input) {
		const organizationId = createId();
		const slug = await uniqueSlug(input.name);

		return db.transaction(async (tx) => {
			await tx.insert(organization).values({
				id: organizationId,
				name: input.name,
				slug,
				createdAt: new Date(),
				metadata: input.contactEmail
					? JSON.stringify({ contactEmail: input.contactEmail })
					: null,
			});

			await tx.insert(member).values({
				id: createId(),
				organizationId,
				userId: input.userId,
				role: "owner",
				createdAt: new Date(),
			});

			const [created] = await tx
				.insert(business)
				.values({
					organizationId,
					description: input.description,
					phone: input.phone,
					address: input.address,
					status: "pending",
				})
				.returning({ id: business.id });

			if (!created) {
				throw new Error("No se pudo crear el negocio.");
			}

			return { organizationId, businessId: created.id };
		});
	},

	async listPending() {
		const rows = await db
			.select(summaryColumns)
			.from(business)
			.innerJoin(organization, eq(business.organizationId, organization.id))
			.where(eq(business.status, "pending"))
			.orderBy(desc(business.submittedAt));

		return rows.map(toSummary);
	},

	async listAll() {
		const rows = await db
			.select(summaryColumns)
			.from(business)
			.innerJoin(organization, eq(business.organizationId, organization.id))
			.orderBy(desc(business.submittedAt));

		return rows.map(toSummary);
	},

	async getByOrganizationId(organizationId) {
		const [row] = await db
			.select(summaryColumns)
			.from(business)
			.innerJoin(organization, eq(business.organizationId, organization.id))
			.where(eq(business.organizationId, organizationId))
			.limit(1);

		return row ? toSummary(row) : null;
	},

	async findForUser(userId) {
		const [row] = await db
			.select(summaryColumns)
			.from(business)
			.innerJoin(organization, eq(business.organizationId, organization.id))
			.innerJoin(member, eq(member.organizationId, business.organizationId))
			.where(and(eq(member.userId, userId), eq(member.role, "owner")))
			.orderBy(desc(business.submittedAt))
			.limit(1);

		return row ? toSummary(row) : null;
	},

	async review(input) {
		await db.transaction(async (tx) => {
			const [current] = await tx
				.select({ id: business.id, status: business.status })
				.from(business)
				.where(eq(business.id, input.businessId))
				.for("update")
				.limit(1);

			if (!current) {
				throw new NotFoundError("La solicitud del negocio no existe.");
			}

			if (current.status !== "pending") {
				throw new ConflictError("La solicitud del negocio ya fue revisada.");
			}

			await tx
				.update(business)
				.set({
					status: input.approved ? "approved" : "rejected",
					reviewedAt: new Date(),
					reviewedByUserId: input.reviewerUserId,
					rejectionReason: input.approved ? null : input.rejectionReason,
				})
				.where(eq(business.id, input.businessId));
		});
	},
};
