import { z } from "zod";

export const partSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  unit: z.string().default("each"),
  costPrice: z.coerce.number().min(0, "Cost price must be non-negative"),
  sellingPrice: z.coerce.number().min(0, "Selling price must be non-negative"),
  stockQty: z.coerce.number().int().min(0, "Stock quantity must be non-negative").default(0),
  reorderLevel: z.coerce.number().int().min(0).default(5),
  location: z.string().optional(),
  supplierId: z.string().optional().nullable(),
  compatibleVehicles: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const stockAdjustSchema = z.object({
  qty: z.coerce.number().int().refine((n) => n !== 0, "Quantity cannot be zero"),
  note: z.string().min(1, "Reason is required"),
});

export type PartInput = z.infer<typeof partSchema>;
export type StockAdjustInput = z.infer<typeof stockAdjustSchema>;
