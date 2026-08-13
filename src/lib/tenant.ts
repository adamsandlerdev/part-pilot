import { requireSession, requireAdmin } from "@/lib/session";

export async function getTenantId(): Promise<string> {
  const session = await requireSession();
  return session.user.tenantId;
}

export async function getTenantContext() {
  const session = await requireSession();
  return {
    tenantId: session.user.tenantId,
    userId: session.user.id,
    role: session.user.role,
  };
}

export async function requireAdminContext() {
  const session = await requireAdmin();
  return {
    tenantId: session.user.tenantId,
    userId: session.user.id,
    role: session.user.role,
  };
}
