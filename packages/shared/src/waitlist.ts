import { z } from "zod";
import { paginationQuerySchema } from "./common";

export const joinWaitlistSchema = z.object({
	ngoName: z.string().trim().min(2, "Enter your NGO name").max(160),
	website: z
		.union([
			z
				.string()
				.trim()
				.url("Enter a valid website URL")
				.regex(/^https?:\/\//i, "Use an http or https website"),
			z.literal(""),
		])
		.optional(),
	email: z
		.string()
		.trim()
		.email("Enter a valid email address")
		.max(254)
		.transform((value) => value.toLowerCase()),
});

export const waitlistQuerySchema = paginationQuerySchema;
export type JoinWaitlistInput = z.input<typeof joinWaitlistSchema>;
export type WaitlistQuery = z.infer<typeof waitlistQuerySchema>;
export interface WaitlistEntry {
	id: string;
	ngoName: string;
	website: string | null;
	email: string;
	createdAt: string;
}
