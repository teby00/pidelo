"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	Badge,
	Button,
	Input,
	Item,
	ItemContent,
	ItemHeader,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Textarea,
} from "@repo/ui/components";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@repo/ui/components/command";
import {
	Dropzone,
	DropzoneContent,
	DropzoneEmptyState,
} from "@repo/ui/components/dropzone";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@repo/ui/components/field";
import { FileUploader } from "@repo/ui/components/file-uploader";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@repo/ui/components/popover";
import { cn } from "@repo/ui/lib/utils";
import { CheckIcon, ChevronsUpDownIcon, CirclePlus } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { type Dispatch, type SetStateAction, useState } from "react";
import {
	Controller,
	type Resolver,
	type SubmitHandler,
	type UseFormReturn,
	useFieldArray,
	useForm,
	useWatch,
} from "react-hook-form";
import type { z } from "zod";
import { addProduct } from "@/app/[organizationId]/products/actions";
import { newProductSchema } from "@/app/[organizationId]/products/new/shema";
import type { Category } from "@/app/[organizationId]/products/new/types";

function getCombinations<T>(arrays: T[][]): T[][] {
	if (!arrays || arrays.length === 0) return [];
	return arrays.reduce(
		(acc, current) =>
			acc.flatMap((accItem) =>
				current.map((currentItem) => [...accItem, currentItem]),
			),
		[[]] as T[][],
	);
}

export default function NewProductForm({
	organizationId,
	categories,
}: {
	organizationId: string;
	categories: Category[];
}) {
	const router = useRouter();
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [open, setOpen] = useState(false);
	const [activeOptionIndex, setActiveOptionIndex] = useState<number | null>(0);

	const form = useForm<z.infer<typeof newProductSchema>>({
		resolver: zodResolver(newProductSchema) as unknown as Resolver<
			z.infer<typeof newProductSchema>
		>,
		defaultValues: {
			title: "",
			description: "",
			category: "",
			price: 0,
			images: [],
			options: [],
			variants: [],
		} as z.infer<typeof newProductSchema>,
	});

	const { fields, append } = useFieldArray({
		control: form.control,
		name: "options",
	});

	const { fields: fieldsVariants, replace } = useFieldArray({
		control: form.control,
		name: "variants",
	});

	const optionsWatch = useWatch({
		control: form.control,
		name: "options",
	});

	const variantsWatch = useWatch({
		control: form.control,
		name: "variants",
	});

	console.log(form.getValues());
	console.log(form.formState.errors);

	const handleGenerateVariants = () => {
		const currentOptions = form.getValues("options") || [];

		const validOptionsValues = currentOptions
			.map((opt) => opt.values.map((val) => val.value.trim()).filter(Boolean))
			.filter((arr) => arr.length > 0);

		if (validOptionsValues.length === 0) {
			replace([]);
			return;
		}

		const combinations = getCombinations(validOptionsValues);

		const newVariants = combinations.map((combo) => {
			return {
				options: combo,
				price: 0,
				weight: 0,
				image: "",
			};
		});

		replace(newVariants);
	};

	const onSubmit: SubmitHandler<z.infer<typeof newProductSchema>> = async (
		data,
	) => {
		setSubmitError(null);
		const result = await addProduct(organizationId, data);

		if (result.error) {
			setSubmitError(result.error);
			return;
		}

		router.push(`/${organizationId}/products`);
	};
	return (
		<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
			<FieldSet>
				<FieldLegend>Informacion general del producto</FieldLegend>
				<FieldDescription>
					Esta información debe ser comun para todas las variantes del producto
				</FieldDescription>
				<FieldGroup>
					<Controller
						name="title"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field>
								<FieldLabel>Título del producto</FieldLabel>
								<Input
									{...field}
									aria-invalid={fieldState.invalid}
									placeholder="Título..."
								/>
								{fieldState.invalid && (
									<FieldError errors={[fieldState.error]} />
								)}
							</Field>
						)}
					/>

					<Controller
						name="description"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field>
								<FieldLabel>Descripción del producto</FieldLabel>
								<Textarea
									{...field}
									aria-invalid={fieldState.invalid}
									placeholder="Descripción..."
								/>
								{fieldState.invalid && (
									<FieldError errors={[fieldState.error]} />
								)}
							</Field>
						)}
					/>

					<Controller
						name="images"
						control={form.control}
						render={({ field }) => <FileUploader onChange={field.onChange} />}
					/>

					<Controller
						name="category"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field>
								<FieldLabel>Categoría</FieldLabel>
								<Popover open={open} onOpenChange={setOpen}>
									<PopoverTrigger asChild>
										<Button
											variant="outline"
											role="combobox"
											aria-expanded={open}
											className={cn(
												"w-[200px] justify-between",
												!categories.find(
													(category) => category.id.toString() === field.value,
												) && "text-muted-foreground",
												fieldState.invalid && "border-red-500",
											)}
										>
											{field.value
												? categories.find(
														(category) =>
															category.id.toString() === field.value,
													)?.title
												: "Selecciona una categoría..."}
											<ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
										</Button>
									</PopoverTrigger>
									<PopoverContent className="w-[300px] p-0">
										<Command>
											<CommandInput placeholder="Buscar categoría..." />
											<CommandList>
												<CommandEmpty>
													No se encontraron resultados.
												</CommandEmpty>
												<CommandGroup>
													{categories.map((category) => (
														<CommandItem
															key={category.id}
															value={category.id.toString()}
															onSelect={(currentValue) => {
																field.onChange(
																	currentValue === field.value
																		? ""
																		: currentValue,
																);
																setOpen(false);
															}}
														>
															<CheckIcon
																className={cn(
																	"mr-2 h-4 w-4",
																	field.value === category.id.toString()
																		? "opacity-100"
																		: "opacity-0",
																)}
															/>
															{category.title}
														</CommandItem>
													))}
												</CommandGroup>
											</CommandList>
										</Command>
									</PopoverContent>
								</Popover>
								{fieldState.invalid && (
									<FieldError errors={[fieldState.error]} />
								)}
							</Field>
						)}
					/>
					<Controller
						name="price"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field>
								<FieldLabel>Precio</FieldLabel>
								<Input
									{...field}
									type="number"
									step="0.01"
									aria-invalid={fieldState.invalid}
									placeholder="Precio..."
									onChange={(e) =>
										field.onChange(Number.parseFloat(e.target.value) || 0)
									}
									value={field.value || ""}
								/>
								{fieldState.invalid && (
									<FieldError errors={[fieldState.error]} />
								)}
							</Field>
						)}
					/>
				</FieldGroup>
			</FieldSet>
			<div className="border p-4 rounded-lg">
				<FieldSet>
					<FieldLegend>Variantes</FieldLegend>
					<FieldDescription>
						Las diferentes opciones que puedes ofrecer a tus clientes. Ej:
						Color, Tamaño, Material, etc.
					</FieldDescription>
					{fields.map((field, index) => (
						<Variants
							key={field.id}
							index={index}
							activeOptionIndex={activeOptionIndex}
							setActiveOptionIndex={setActiveOptionIndex}
							handleGenerateVariants={handleGenerateVariants}
							form={form}
						/>
					))}
					<Button
						onClick={() => {
							append({
								name: "",
								values: [{ value: "" }],
							});
							setActiveOptionIndex(fields.length);
						}}
						disabled={
							optionsWatch.at(-1)?.name.trim() === "" ||
							optionsWatch.at(-1)?.values?.length === 1 ||
							optionsWatch.at(-1)?.values?.[0]?.value.trim() === ""
						}
						type="button"
						variant="outline"
					>
						<CirclePlus />
						Añadir opciones
					</Button>
				</FieldSet>
			</div>
			{variantsWatch.length > 0 && (
				<VariantsTable form={form} fieldsVariants={fieldsVariants} />
			)}
			{submitError && (
				<p className="text-sm text-destructive" role="alert">
					{submitError}
				</p>
			)}
			<Button type="submit">Guardar</Button>
		</form>
	);
}

function Variants({
	index,
	form,
	activeOptionIndex,
	setActiveOptionIndex,
	handleGenerateVariants,
}: {
	index: number;
	form: UseFormReturn<z.infer<typeof newProductSchema>>;
	activeOptionIndex: number | null;
	setActiveOptionIndex: Dispatch<SetStateAction<number | null>>;
	handleGenerateVariants: () => void;
}) {
	const optionsWatch = useWatch({
		control: form.control,
		name: `options.${index}`,
	});

	if (activeOptionIndex !== index)
		return (
			<Item variant="outline">
				<ItemHeader>{optionsWatch.name}</ItemHeader>
				<ItemContent className="flex flex-row gap-2">
					{optionsWatch.values
						.filter((value) => value.value.length > 0)
						?.map((value) => (
							<Badge key={value.value}>{value.value}</Badge>
						))}
				</ItemContent>
			</Item>
		);
	return (
		<FieldGroup className="border rounded-lg p-4">
			<Controller
				name={`options.${index}.name`}
				control={form.control}
				render={({ field, fieldState }) => (
					<Field>
						<FieldLabel>Opción</FieldLabel>
						<Input
							{...field}
							aria-invalid={fieldState.invalid}
							placeholder="Opción..."
						/>
						{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
					</Field>
				)}
			/>
			<OptionValues optionIndex={index} form={form} />
			<Button
				onClick={() => {
					setActiveOptionIndex(null);
					handleGenerateVariants();
				}}
				type="button"
			>
				Hecho
			</Button>
		</FieldGroup>
	);
}

function VariantsTable({
	form,
	fieldsVariants,
}: {
	form: UseFormReturn<z.infer<typeof newProductSchema>>;
	fieldsVariants: Array<
		{ id: string } & z.infer<typeof newProductSchema>["variants"][number]
	>;
}) {
	const [filePreview, setFilePreview] = useState<string | undefined>();

	return (
		<div className="border rounded-lg">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-[180px]">Imagen</TableHead>
						<TableHead>Variante</TableHead>
						<TableHead className="w-[180px]">Precio</TableHead>
						<TableHead className="w-[180px]">Peso (kg)</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{fieldsVariants.map((field, index) => (
						<TableRow key={field.id}>
							{/* <TableCell className="">
                <Controller
                  name={`variants.${index}.image`}
                  control={form.control}
                  render={({ field }) => <Component />}
                />
              </TableCell> */}
							<TableCell>
								<Controller
									name={`variants.${index}.image`}
									control={form.control}
									render={({ field }) => (
										<Dropzone
											accept={{ "image/*": [".png", ".jpg", ".jpeg"] }}
											onDrop={(value) => {
												const file = value[0];
												if (!file) return;
												field.onChange(file);
												const reader = new FileReader();

												reader.onload = (e) => {
													if (typeof e.target?.result === "string") {
														setFilePreview(e.target?.result);
													}
												};
												reader.readAsDataURL(file);
											}}
											onError={console.error}
											src={
												field.value instanceof File ? [field.value] : undefined
											}
										>
											<DropzoneEmptyState />
											<DropzoneContent>
												{filePreview && (
													<div className="h-[102px] w-full ">
														<Image
															alt="Preview"
															className="h-full w-full object-cover"
															src={filePreview}
															width={102}
															height={102}
														/>
													</div>
												)}
											</DropzoneContent>
										</Dropzone>
									)}
								/>
							</TableCell>
							<TableCell className="font-medium">
								{form.watch(`variants.${index}.options`)?.join(" / ") || ""}
							</TableCell>
							<TableCell>
								<Controller
									name={`variants.${index}.price`}
									control={form.control}
									render={({ field }) => (
										<Input
											{...field}
											type="number"
											step="0.01"
											placeholder="0.00"
											onChange={(e) =>
												field.onChange(Number.parseFloat(e.target.value) || 0)
											}
											value={field.value || ""}
										/>
									)}
								/>
							</TableCell>
							<TableCell>
								<Controller
									name={`variants.${index}.weight`}
									control={form.control}
									render={({ field }) => (
										<Input
											{...field}
											type="number"
											step="0.01"
											placeholder="0.0"
											onChange={(e) =>
												field.onChange(Number.parseFloat(e.target.value) || 0)
											}
											value={field.value || ""}
										/>
									)}
								/>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

function OptionValues({
	optionIndex,
	form,
}: {
	optionIndex: number;
	form: UseFormReturn<z.infer<typeof newProductSchema>>;
}) {
	const { fields, append, remove } = useFieldArray({
		control: form.control,
		name: `options.${optionIndex}.values`,
	});

	return (
		<div className="space-y-2">
			{fields.map((optionValue, index) => (
				<Controller
					key={optionValue.id}
					name={`options.${optionIndex}.values.${index}.value`}
					control={form.control}
					render={({ field, fieldState }) => (
						<Field>
							{index === 0 && <FieldLabel>Valor</FieldLabel>}
							<Input
								{...field}
								className={cn()}
								onChange={(e) => {
									console.log(optionValue);
									field.onChange(e.target.value);
									index === fields.length - 1 &&
										e.target.value.length > 0 &&
										append({ value: "" }, { shouldFocus: false });
								}}
								onKeyDown={(e) => {
									if (
										e.key === "Backspace" &&
										field.value === "" &&
										index > 0
									) {
										form.setFocus(
											`options.${optionIndex}.values.${index - 1}.value`,
										);
										remove(index);
									}
								}}
								aria-invalid={fieldState.invalid}
								placeholder="Valor..."
							/>
							{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
						</Field>
					)}
				/>
			))}
		</div>
	);
}
