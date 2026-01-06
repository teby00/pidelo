import { z } from "zod";

export const newBannerSchema = z.object({
  title: z.string().nonempty(),
  description: z.string().nonempty(),
  callToActionText: z.string().nonempty(),
  image: z.file(),
});
