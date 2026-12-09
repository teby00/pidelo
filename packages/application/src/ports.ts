import type {
	BusinessRole,
	Currency,
	IntakeRequestStatus,
	InventoryMovementType,
	WithdrawalRequestStatus,
} from "@repo/domain";

export type CategorySummary = {
	id: string;
	title: string;
	slug: string;
};

export type ProductListItem = {
	id: string;
	title: string;
	slug: string;
	description: string;
	priceCents: number;
	categoryId: string;
	categoryTitle: string | null;
	deletedAt: Date | null;
	variantsCount: number;
	availableStock: number;
	imageUrl: string | null;
};

export type ProductImageRecord = {
	url: string;
	publicId: string;
	position?: number;
};

export type ProductOptionInput = {
	name: string;
	values: string[];
};

export type ProductVariantInput = {
	sku?: string;
	priceCents: number;
	weightGrams: number;
	/** Etiquetas de valores de opción que identifican la variante. */
	optionValues: Array<{ option: string; value: string }>;
	image?: ProductImageRecord;
};

export type CreateProductInput = {
	organizationId: string;
	title: string;
	description: string;
	priceCents: number;
	categoryId: string;
	images: ProductImageRecord[];
	options: ProductOptionInput[];
	variants: ProductVariantInput[];
};

export type ProductDetail = {
	id: string;
	organizationId: string;
	title: string;
	slug: string;
	description: string;
	priceCents: number;
	categoryId: string;
	deletedAt: Date | null;
	variants: Array<{
		id: string;
		sku: string;
		priceCents: number;
		weightGrams: number;
		availableStock: number;
	}>;
};

export type VariantListItem = {
	variantId: string;
	productId: string;
	productTitle: string;
	sku: string;
	priceCents: number;
	weightGrams: number;
	availableStock: number;
	deletedAt: Date | null;
};

export type CatalogRepository = {
	listCategories(): Promise<CategorySummary[]>;
	listVariantsByOrganization(organizationId: string): Promise<VariantListItem[]>;
	listProductsByOrganization(organizationId: string): Promise<ProductListItem[]>;
	getProduct(organizationId: string, productId: string): Promise<ProductDetail | null>;
	categoryExists(categoryId: string): Promise<boolean>;
	createProduct(input: CreateProductInput): Promise<{ id: string }>;
	updateProductDetails(input: {
		organizationId: string;
		productId: string;
		title: string;
		description: string;
		categoryId: string;
	}): Promise<void>;
	updateVariant(input: {
		organizationId: string;
		variantId: string;
		priceCents: number;
		weightGrams: number;
	}): Promise<void>;
	addVariant(input: {
		organizationId: string;
		productId: string;
		variant: ProductVariantInput;
	}): Promise<{ id: string }>;
	removeVariant(input: { organizationId: string; variantId: string }): Promise<void>;
	softDeleteProduct(input: { organizationId: string; productId: string }): Promise<{ hasStock: boolean }>;
	restoreProduct(input: { organizationId: string; productId: string }): Promise<void>;
};

export type InventoryRow = {
	variantId: string;
	productId: string;
	productTitle: string;
	variantSku: string;
	weightGrams: number;
	quantityOnHand: number;
	quantityReserved: number;
	available: number;
	warehouseName: string;
};

export type InventoryRepository = {
	listByOrganization(organizationId: string): Promise<InventoryRow[]>;
	availableForVariant(organizationId: string, variantId: string): Promise<number>;
};

export type IntakeRequestLineSummary = {
	id: string;
	variantId: string;
	productTitle: string;
	variantSku: string;
	requestedQuantity: number;
	receivedQuantity: number;
	acceptedQuantity: number;
	rejectionReason: string | null;
};

export type IntakeRequestSummary = {
	id: string;
	organizationId: string;
	status: IntakeRequestStatus;
	notes: string | null;
	createdAt: Date;
	reviewedAt: Date | null;
	rejectionReason: string | null;
	linesCount: number;
	totalRequested: number;
	totalAccepted: number;
};

export type IntakeRequestDetail = IntakeRequestSummary & {
	lines: IntakeRequestLineSummary[];
};

export type IntakeRequestRepository = {
	create(input: {
		organizationId: string;
		submittedByUserId: string;
		notes: string | null;
		lines: Array<{ variantId: string; quantity: number }>;
	}): Promise<{ id: string }>;
	listByOrganization(organizationId: string): Promise<IntakeRequestSummary[]>;
	getById(input: { organizationId: string; requestId: string }): Promise<IntakeRequestDetail | null>;
	getForReview(requestId: string): Promise<{
		organizationId: string;
		status: IntakeRequestStatus;
		lines: Array<{ id: string; requestedQuantity: number }>;
	} | null>;
	review(input: {
		requestId: string;
		reviewerUserId: string;
		status: IntakeRequestStatus;
		rejectionReason: string | null;
		decisions: Array<{
			lineId: string;
			receivedQuantity: number;
			acceptedQuantity: number;
			rejectionReason: string | null;
		}>;
	}): Promise<void>;
	listPendingForPlatform(): Promise<IntakeRequestSummary[]>;
};

export type WithdrawalRequestLineSummary = {
	id: string;
	variantId: string;
	productTitle: string;
	variantSku: string;
	requestedQuantity: number;
	preparedQuantity: number;
	withdrawnQuantity: number;
};

export type WithdrawalRequestSummary = {
	id: string;
	organizationId: string;
	status: WithdrawalRequestStatus;
	notes: string | null;
	createdAt: Date;
	preparedAt: Date | null;
	completedAt: Date | null;
	receivedBy: string | null;
	rejectionReason: string | null;
	linesCount: number;
	totalRequested: number;
	totalWithdrawn: number;
};

export type WithdrawalRequestDetail = WithdrawalRequestSummary & {
	lines: WithdrawalRequestLineSummary[];
};

export type WithdrawalRequestRepository = {
	create(input: {
		organizationId: string;
		submittedByUserId: string;
		notes: string | null;
		lines: Array<{ variantId: string; quantity: number }>;
	}): Promise<{ id: string }>;
	listByOrganization(organizationId: string): Promise<WithdrawalRequestSummary[]>;
	getById(input: { organizationId: string; requestId: string }): Promise<WithdrawalRequestDetail | null>;
	getForReview(requestId: string): Promise<{
		organizationId: string;
		status: WithdrawalRequestStatus;
		lines: Array<{
			id: string;
			requestedQuantity: number;
			preparedQuantity: number;
		}>;
	} | null>;
	prepare(input: {
		requestId: string;
		reviewerUserId: string;
		decisions: Array<{
			lineId: string;
			preparedQuantity: number;
		}>;
	}): Promise<void>;
	complete(input: {
		requestId: string;
		reviewerUserId: string;
		receivedBy: string;
		decisions: Array<{
			lineId: string;
			withdrawnQuantity: number;
		}>;
	}): Promise<void>;
	listPendingForPlatform(): Promise<WithdrawalRequestSummary[]>;
};

export type InventoryMovementInput = {
	organizationId: string;
	variantId: string;
	type: InventoryMovementType;
	quantity: number;
	reason: string;
	createdByUserId: string;
	orderId?: string | null;
	intakeRequestId?: string | null;
	withdrawalRequestId?: string | null;
};

/* -------------------------------------------------------------------------- */
/* Catálogo público (marketplace)                                             */
/* -------------------------------------------------------------------------- */

export type StorefrontProductSummary = {
	id: string;
	title: string;
	slug: string;
	description: string;
	priceCents: number;
	categoryId: string;
	categoryTitle: string | null;
	organizationId: string;
	organizationName: string;
	imageUrl: string | null;
	availableStock: number;
};

export type StorefrontOptionValue = {
	id: string;
	value: string;
	imageUrl: string | null;
};

export type StorefrontOption = {
	id: string;
	name: string;
	position: number;
	values: StorefrontOptionValue[];
};

export type StorefrontVariant = {
	id: string;
	sku: string;
	priceCents: number;
	weightGrams: number;
	availableStock: number;
	optionValues: Array<{ option: string; value: string }>;
};

export type StorefrontProductDetail = StorefrontProductSummary & {
	images: Array<{ url: string; position: number }>;
	options: StorefrontOption[];
	variants: StorefrontVariant[];
};

export type StorefrontFilters = {
	query?: string | null;
	categoryId?: string | null;
	limit?: number;
	offset?: number;
};

export type StorefrontRepository = {
	listCategories(): Promise<CategorySummary[]>;
	listProducts(filters?: StorefrontFilters): Promise<{ items: StorefrontProductSummary[]; total: number }>;
	getProduct(productId: string): Promise<StorefrontProductDetail | null>;
};

/* -------------------------------------------------------------------------- */
/* Carrito                                                                    */
/* -------------------------------------------------------------------------- */

export type CartItemView = {
	id: string;
	variantId: string;
	productId: string;
	productTitle: string;
	productSlug: string;
	variantSku: string;
	organizationId: string;
	organizationName: string;
	unitPriceCents: number;
	weightGrams: number;
	quantity: number;
	availableStock: number;
	imageUrl: string | null;
	optionLabels: string[];
};

export type CartView = {
	items: CartItemView[];
	subtotalCents: number;
	totalWeightGrams: number;
	currency: Currency;
};

export type VariantSaleState = {
	variantId: string;
	organizationId: string;
	productDeletedAt: Date | null;
	businessApproved: boolean;
	availableStock: number;
};

export type CartRepository = {
	get(userId: string): Promise<CartView>;
	addItem(input: { userId: string; variantId: string; quantity: number }): Promise<void>;
	setItemQuantity(input: { userId: string; itemId: string; quantity: number }): Promise<void>;
	removeItem(input: { userId: string; itemId: string }): Promise<void>;
	getVariantSaleState(variantId: string): Promise<VariantSaleState | null>;
};

export type Repositories = {
	catalog: CatalogRepository;
	inventory: InventoryRepository;
	intakeRequests: IntakeRequestRepository;
	withdrawalRequests: WithdrawalRequestRepository;
	storefront: StorefrontRepository;
	cart: CartRepository;
};

export type BusinessMemberSummary = {
	userId: string;
	name: string;
	email: string;
	role: BusinessRole;
};
