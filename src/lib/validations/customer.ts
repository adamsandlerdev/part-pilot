import { z } from "zod";

export const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["LEAD", "CUSTOMER", "INACTIVE"]).default("LEAD"),
});

export const vehicleSchema = z.object({
  make: z.string().min(1, "Make is required"),
  model: z.string().min(1, "Model is required"),
  year: z.coerce.number().int().min(1900).max(new Date().getFullYear() + 1),
  registration: z.string().optional(),
  vin: z.string().optional(),
  mileage: z.coerce.number().int().min(0).optional().nullable(),
  notes: z.string().optional(),
});

export const activitySchema = z.object({
  type: z.enum(["NOTE", "CALL", "EMAIL", "SALE", "VISIT"]).default("NOTE"),
  subject: z.string().optional(),
  body: z.string().min(1, "Activity details are required"),
});

export type CustomerInput = z.infer<typeof customerSchema>;
export type VehicleInput = z.infer<typeof vehicleSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
