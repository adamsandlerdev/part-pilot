import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;

  const tenant = await prisma.tenant.findUnique({ where: { id: session.user.tenantId } });

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500">Account and company information</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-semibold text-slate-700">Company</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Company Name</p>
            <p className="font-medium text-slate-800">{tenant?.name}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Slug</p>
            <p className="font-mono text-slate-600 text-xs">{tenant?.slug}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Created</p>
            <p className="text-slate-600">{formatDate(tenant?.createdAt)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-semibold text-slate-700">Your Account</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Name</p>
            <p className="font-medium text-slate-800">{session.user.name}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Email</p>
            <p className="text-slate-600">{session.user.email}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Role</p>
            <p className="text-slate-600">{session.user.role}</p>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
        <p className="text-xs text-slate-500">
          PartPilot MVP — All data is scoped to your company. Contact your admin to change account details or company name.
        </p>
      </div>
    </div>
  );
}
