export function statusVariant(
	status: string,
): "default" | "secondary" | "outline" | "destructive" {
	switch (status) {
		case "approved":
		case "completed":
			return "default";
		case "partially_approved":
		case "prepared":
		case "pending":
			return "secondary";
		case "rejected":
		case "cancelled":
			return "destructive";
		default:
			return "outline";
	}
}
