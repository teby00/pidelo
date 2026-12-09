"use client";

import clsx from "clsx";
import { useRouter, useSearchParams } from "next/navigation";

type OptionValue = {
	id: string;
	value: string;
};

type ProductOption = {
	id: string;
	name: string;
	values: OptionValue[];
};

type ProductVariant = {
	id: string;
	variantOptions: Array<{ optionValue: { value: string } }>;
};

type Combination = {
	id: string;
	availableForSale: boolean;
	[key: string]: string | boolean;
};

export function VariantSelector({
	options,
	variants,
}: {
	options: ProductOption[];
	variants: ProductVariant[];
}) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const hasNoOptionsOrJustOneOption =
		options.length === 0 ||
		(options.length === 1 && options[0]?.values.length === 1);

	if (hasNoOptionsOrJustOneOption) {
		return null;
	}

	const optionNameByValue = new Map<string, string>();
	for (const option of options) {
		for (const value of option.values) {
			optionNameByValue.set(value.value, option.name.toLowerCase());
		}
	}

	const combinations: Combination[] = variants.map((variant) => {
		const combination: Combination = {
			id: variant.id,
			availableForSale: true,
		};

		for (const { optionValue } of variant.variantOptions) {
			const optionName = optionNameByValue.get(optionValue.value);
			if (optionName) {
				combination[optionName] = optionValue.value;
			}
		}

		return combination;
	});

	const updateOption = (name: string, value: string) => {
		const params = new URLSearchParams(searchParams.toString());
		params.set(name, value);
		router.replace(`?${params.toString()}`, { scroll: false });
	};

	return options.map((option) => (
		<form key={option.id}>
			<dl className="mb-8">
				<dt className="mb-4 text-sm uppercase tracking-wide">{option.name}</dt>
				<dd className="flex flex-wrap gap-3">
					{option.values.map((value) => {
						const optionNameLowerCase = option.name.toLowerCase();

						// Base option params on current searchParams so we can preserve any other param state.
						const optionParams: Record<string, string> = {};
						searchParams.forEach((paramValue, key) => {
							optionParams[key] = paramValue;
						});
						optionParams[optionNameLowerCase] = value.value;

						// Filter out invalid options and check if the option combination is available for sale.
						const filtered = Object.entries(optionParams).filter(
							([key, paramValue]) =>
								options.some(
									(candidate) =>
										candidate.name.toLowerCase() === key &&
										candidate.values.some(
											(candidateValue) => candidateValue.value === paramValue,
										),
								),
						);
						const isAvailableForSale = combinations.some((combination) =>
							filtered.every(
								([key, paramValue]) =>
									combination[key] === paramValue &&
									combination.availableForSale,
							),
						);

						// The option is active if it's in the selected options.
						const isActive =
							searchParams.get(optionNameLowerCase) === value.value;

						return (
							<button
								type="button"
								onClick={() => updateOption(optionNameLowerCase, value.value)}
								key={value.id}
								aria-disabled={!isAvailableForSale}
								disabled={!isAvailableForSale}
								title={`${option.name} ${value.value}${!isAvailableForSale ? " (Out of Stock)" : ""}`}
								className={clsx(
									"flex min-w-12 items-center justify-center rounded-full border bg-neutral-100 px-2 py-1 text-sm dark:border-neutral-800 dark:bg-neutral-900",
									{
										"cursor-default ring-2 ring-blue-600": isActive,
										"ring-1 ring-transparent transition duration-300 ease-in-out hover:ring-blue-600":
											!isActive && isAvailableForSale,
										"relative z-10 cursor-not-allowed overflow-hidden bg-neutral-100 text-neutral-500 ring-1 ring-neutral-300 before:absolute before:inset-x-0 before:-z-10 before:h-px before:-rotate-45 before:bg-neutral-300 before:transition-transform dark:bg-neutral-900 dark:text-neutral-400 dark:ring-neutral-700 dark:before:bg-neutral-700":
											!isAvailableForSale,
									},
								)}
							>
								{value.value}
							</button>
						);
					})}
				</dd>
			</dl>
		</form>
	));
}
