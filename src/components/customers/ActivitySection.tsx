"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime } from "@/lib/utils";

interface Activity {
  id: string;
  type: string;
  subject?: string | null;
  body: string;
  createdAt: Date;
  user: { name: string };
}

const typeColors: Record<string, string> = {
  NOTE: "bg-slate-100 text-slate-600",
  CALL: "bg-blue-100 text-blue-700",
  EMAIL: "bg-purple-100 text-purple-700",
  SALE: "bg-green-100 text-green-700",
  VISIT: "bg-orange-100 text-orange-700",
};

interface Props {
  customerId: string;
  activities: Activity[];
}

export function ActivitySection({ customerId, activities }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({ type: "NOTE", subject: "", body: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.body.trim()) { setError("Activity details are required"); return; }
    setError("");
    setLoading(true);

    const res = await fetch(`/api/customers/${customerId}/activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to add activity");
      setLoading(false);
      return;
    }

    setForm({ type: "NOTE", subject: "", body: "" });
    router.refresh();
  }

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-800 text-sm">Activity</h3>
      </div>

      <form onSubmit={handleSubmit} className="px-5 py-4 border-b border-slate-100 space-y-2">
        {error && <p className="text-xs text-red-600">{error}</p>}
        <select className={inputClass} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
          <option value="NOTE">Note</option>
          <option value="CALL">Call</option>
          <option value="EMAIL">Email</option>
          <option value="VISIT">Visit</option>
        </select>
        <input type="text" className={inputClass} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} placeholder="Subject (optional)" />
        <textarea className={inputClass} rows={3} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} placeholder="Activity details..." required />
        <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors">
          {loading ? "Adding..." : "Add Activity"}
        </button>
      </form>

      <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
        {activities.length === 0 && (
          <p className="px-5 py-6 text-sm text-slate-400 text-center">No activity yet</p>
        )}
        {activities.map((a) => (
          <div key={a.id} className="px-5 py-3">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[a.type]}`}>{a.type}</span>
              {a.subject && <span className="text-xs font-medium text-slate-700">{a.subject}</span>}
            </div>
            <p className="text-sm text-slate-700">{a.body}</p>
            <p className="text-xs text-slate-400 mt-1">{a.user.name} · {formatDateTime(a.createdAt)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
