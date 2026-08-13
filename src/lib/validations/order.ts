import { z } from "zod";

export const orderItemSchema = z.object({
  partId: z.string().min(1, "Part is required"),
  qty: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0, "Unit price must be non-negative"),
  discount: z.coerce.number().min(0).max(100).default(0),
});

export const salesOrderSchema = z.object({
  customerId: z.string().optional().nullable(),
  vehicleId: z.string().optional().nullable(),
  notes: z.string().optional(),
  discount: z.coerce.number().min(0).max(100).default(0),
  tax: z.coerce.number().min(0).default(0),
  items: z.array(orderItemSchema).min(1, "At least one item is required"),
});

export const orderStatusSchema = z.object({
  action: z.enum(["confirm", "complete", "cancel"]),
});

export type SalesOrderInput = z.infer<typeof salesOrderSchema>;
export type OrderItemInput = z.infer<typeof orderItemSchema>;
