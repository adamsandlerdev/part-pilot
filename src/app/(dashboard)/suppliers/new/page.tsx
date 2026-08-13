import { SupplierForm } from "@/components/suppliers/SupplierForm";

export default function NewSupplierPage() {
  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Add Supplier</h2>
        <p className="text-sm text-slate-500">Add a new supplier to your network</p>
      </div>
      <SupplierForm />
    </div>
  );
}
