import { z } from "zod";

export const inviteSchema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum(["ADMIN", "STAFF"]).default("STAFF"),
});

export const updateRoleSchema = z.object({
  role: z.enum(["ADMIN", "STAFF"]),
});

export type InviteInput = z.infer<typeof inviteSchema>;
