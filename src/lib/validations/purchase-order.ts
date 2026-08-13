import { z } from "zod";

export const poItemSchema = z.object({
  partId: z.string().min(1, "Part is required"),
  qty: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitCost: z.coerce.number().min(0, "Unit cost must be non-negative"),
});

export const purchaseOrderSchema = z.object({
  supplierId: z.string().optional().nullable(),
  notes: z.string().optional(),
  tax: z.coerce.number().min(0).default(0),
  items: z.array(poItemSchema).min(1, "At least one item is required"),
});

export const poStatusSchema = z.object({
  action: z.enum(["order", "receive", "cancel"]),
});

export type PurchaseOrderInput = z.infer<typeof purchaseOrderSchema>;
export type PoItemInput = z.infer<typeof poItemSchema>;
