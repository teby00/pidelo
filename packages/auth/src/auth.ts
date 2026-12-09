import { db, eq, member } from "@repo/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { customSession, organization } from "better-auth/plugins";

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
	}),
	trustedOrigins: ["http://localhost:3000", "http://localhost:3001"],
	appName: "pídelo",
	socialProviders: {
		google: {
			clientId: process.env.GOOGLE_CLIENT_ID as string,
			clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
		},
	},
	plugins: [
		organization(),
		customSession(async ({ user, session }) => {
			const memberships = await db
				.select({
					organizationId: member.organizationId,
					role: member.role,
				})
				.from(member)
				.where(eq(member.userId, user.id));

			/**
			 * La organización activa solo se toma de una membresía real. Si la
			 * sesión no tiene una activa válida se usa la primera membresía.
			 */
			const activeOrganizationId = (
				session as typeof session & { activeOrganizationId?: string | null }
			).activeOrganizationId;

			const active =
				memberships.find(
					(membership) => membership.organizationId === activeOrganizationId,
				) ?? memberships[0];

			return {
				user: {
					...user,
					organizationId: active?.organizationId ?? null,
					businessRole: active?.role ?? null,
				},
				session,
			};
		}),
	],
});
