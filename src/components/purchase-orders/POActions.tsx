"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  poId: string;
  status: string;
}

export function POActions({ poId, status }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function doAction(action: "order" | "receive" | "cancel") {
    if (!confirm(`Are you sure you want to mark this PO as ${action === "order" ? "Ordered" : action === "receive" ? "Received" : "Cancelled"}?`)) return;
    setError("");
    setLoading(action);

    const res = await fetch(`/api/purchase-orders/${poId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || `Failed`);
      setLoading(null);
      return;
    }

    router.refresh();
    setLoading(null);
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {error && <p className="text-xs text-red-600 max-w-xs text-right">{error}</p>}
      <div className="flex gap-2">
        {status === "DRAFT" && (
          <>
            <button
              onClick={() => doAction("order")}
              disabled={loading === "order"}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {loading === "order" ? "..." : "Mark as Ordered"}
            </button>
            <button
              onClick={() => doAction("cancel")}
              disabled={loading === "cancel"}
              className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </>
        )}
        {status === "ORDERED" && (
          <>
            <button
              onClick={() => doAction("receive")}
              disabled={loading === "receive"}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {loading === "receive" ? "..." : "Mark as Received"}
            </button>
            <button
              onClick={() => doAction("cancel")}
              disabled={loading === "cancel"}
              className="border border-red-300 text-red-600 hover:bg-red-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}
