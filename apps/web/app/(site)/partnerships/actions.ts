"use server";

import { submitBusinessApplication } from "@repo/application";
import { requireActor } from "@repo/auth/permissions";
import { createRepositories } from "@repo/db";
import { DomainError } from "@repo/domain";
import { headers } from "next/headers";

export type SubmitBusinessApplicationResult = {
	data: { organizationId: string } | null;
	error: string | null;
};

export async function submitBusinessApplicationAction(input: {
	name: string;
	email?: string;
	phone?: string;
	address?: string;
	message: string;
}): Promise<SubmitBusinessApplicationResult> {
	try {
		const actor = await requireActor(await headers());
		const result = await submitBusinessApplication(
			createRepositories(),
			actor,
			{
				name: input.name,
				description: input.message,
				phone: input.phone || null,
				address: input.address || null,
				contactEmail: input.email || null,
			},
		);

		return { data: result, error: null };
	} catch (error) {
		if (error instanceof DomainError) {
			return { data: null, error: error.message };
		}

		console.error(error);
		return {
			data: null,
			error: "No se pudo enviar la solicitud. Inténtalo de nuevo.",
		};
	}
}
