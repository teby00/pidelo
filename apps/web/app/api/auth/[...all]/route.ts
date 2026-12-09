import { auth } from "@repo/auth";
import { toNextJsHandler } from "@repo/auth/extra";

export const { GET, POST } = toNextJsHandler(auth.handler);
