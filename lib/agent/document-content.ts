import {z} from 'zod';
/** Short exact text is valid. Never force model padding for a document body. */
export const documentContentSchema=z.string().min(1).max(20000);
