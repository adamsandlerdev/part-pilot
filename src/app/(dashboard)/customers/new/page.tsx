import { CustomerForm } from "@/components/customers/CustomerForm";

export default function NewCustomerPage() {
  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Add Customer</h2>
        <p className="text-sm text-slate-500">Create a new customer record</p>
      </div>
      <CustomerForm />
    </div>
  );
}
