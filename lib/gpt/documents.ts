import { z } from "zod";
import { ITEM_TYPE_IDS } from "@/lib/desks/config";

/** What a Custom GPT may send when saving a document. Strict: unknown fields are rejected. */
export const SaveDocumentSchema = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(60_000),
  type: z.enum(ITEM_TYPE_IDS as [string, ...string[]]).default("doc"),
}).strict();

export type SaveDocumentInput = z.infer<typeof SaveDocumentSchema>;
