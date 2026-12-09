"use client";

import type { VariantListItem } from "@repo/application";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
	type RequestLineDraft,
	RequestLinesEditor,
} from "@/components/variant-lines-editor";
import { createIntakeRequestAction } from "../actions";

export function NewIntakeRequestForm({
	organizationId,
	variants,
}: {
	organizationId: string;
	variants: VariantListItem[];
}) {
	const router = useRouter();
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const onSubmit = async (lines: RequestLineDraft[], notes: string) => {
		setPending(true);
		setError(null);

		const result = await createIntakeRequestAction(organizationId, {
			notes: notes.trim() || null,
			lines,
		});

		setPending(false);

		if (result.error) {
			setError(result.error);
			return;
		}

		router.push(`/${organizationId}/intake-requests`);
	};

	return (
		<RequestLinesEditor
			variants={variants}
			submitLabel="Enviar solicitud de ingreso"
			pending={pending}
			error={error}
			onSubmit={onSubmit}
		/>
	);
}
