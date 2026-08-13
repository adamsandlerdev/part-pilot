"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils";

interface Customer {
  id: string;
  name: string;
  vehicles: { id: string; make: string; model: string; year: number; registration?: string | null }[];
}

interface Part {
  id: string;
  sku: string;
  name: string;
  sellingPrice: number | string;
  stockQty: number;
}

interface OrderItem {
  partId: string;
  qty: number;
  unitPrice: number;
  discount: number;
}

interface Props {
  customers: Customer[];
  parts: Part[];
  defaultCustomerId?: string;
}

export function SalesOrderForm({ customers, parts, defaultCustomerId }: Props) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(defaultCustomerId || "");
  const [vehicleId, setVehicleId] = useState("");
  const [notes, setNotes] = useState("");
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(20);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [partSearch, setPartSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const partsMap = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);

  const filteredParts = parts.filter(
    (p) =>
      !items.some((i) => i.partId === p.id) &&
      (p.name.toLowerCase().includes(partSearch.toLowerCase()) ||
        p.sku.toLowerCase().includes(partSearch.toLowerCase()))
  );

  function addItem(partId: string) {
    const part = partsMap.get(partId);
    if (!part) return;
    setItems((prev) => [
      ...prev,
      { partId, qty: 1, unitPrice: Number(part.sellingPrice), discount: 0 },
    ]);
    setPartSearch("");
  }

  function updateItem(index: number, field: keyof OrderItem, value: number) {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice * (1 - item.discount / 100), 0);
  const discountAmount = subtotal * (discount / 100);
  const afterDiscount = subtotal - discountAmount;
  const taxAmount = afterDiscount * (tax / 100);
  const total = afterDiscount + taxAmount;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) { setError("Add at least one item"); return; }
    setError("");
    setLoading(true);

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: customerId || null,
        vehicleId: vehicleId || null,
        notes,
        discount,
        tax,
        items,
      }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to create order");
      setLoading(false);
      return;
    }

    const saved = await res.json();
    router.push(`/orders/${saved.id}`);
    router.refresh();
  }

  const inputClass = "px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Customer */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="font-semibold text-slate-800 text-sm">Customer (Optional)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Customer</label>
            <select className={`w-full ${inputClass}`} value={customerId} onChange={(e) => { setCustomerId(e.target.value); setVehicleId(""); }}>
              <option value="">No customer (walk-in)</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {selectedCustomer && selectedCustomer.vehicles.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle</label>
              <select className={`w-full ${inputClass}`} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                <option value="">No vehicle</option>
                {selectedCustomer.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.year} {v.make} {v.model} {v.registration ? `(${v.registration})` : ""}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
          <textarea className={`w-full ${inputClass}`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Order notes..." />
        </div>
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="font-semibold text-slate-800 text-sm">Order Items</h3>

        {/* Part search */}
        <div className="relative">
          <input
            type="text"
            value={partSearch}
            onChange={(e) => setPartSearch(e.target.value)}
            className={`w-full ${inputClass}`}
            placeholder="Search parts to add..."
          />
          {partSearch && filteredParts.length > 0 && (
            <div className="absolute z-10 top-full mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {filteredParts.slice(0, 10).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addItem(p.id)}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-slate-800">{p.name}</span>
                      <span className="text-xs text-slate-400 ml-2 font-mono">{p.sku}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-700">{formatCurrency(Number(p.sellingPrice))}</p>
                      <p className={`text-xs ${p.stockQty <= 0 ? "text-red-500" : "text-slate-400"}`}>{p.stockQty} in stock</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-4">Search and add parts above</p>
        )}

        {items.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left py-2 font-medium text-slate-600 text-xs">Part</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-20">Qty</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-24 hidden sm:table-cell">Price</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-20 hidden sm:table-cell">Disc%</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-24">Total</th>
                <th className="py-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {items.map((item, idx) => {
                const part = partsMap.get(item.partId);
                const lineTotal = item.qty * item.unitPrice * (1 - item.discount / 100);
                return (
                  <tr key={item.partId}>
                    <td className="py-2">
                      <p className="font-medium text-slate-800">{part?.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{part?.sku}</p>
                      {part && item.qty > part.stockQty && (
                        <p className="text-xs text-red-500">⚠ Only {part.stockQty} in stock</p>
                      )}
                    </td>
                    <td className="py-2">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => updateItem(idx, "qty", parseInt(e.target.value) || 1)}
                        className="w-16 text-right px-2 py-1 border border-slate-300 rounded text-sm ml-auto block"
                      />
                    </td>
                    <td className="py-2 text-right text-slate-600 hidden sm:table-cell">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="py-2 hidden sm:table-cell">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={item.discount}
                        onChange={(e) => updateItem(idx, "discount", parseFloat(e.target.value) || 0)}
                        className="w-16 text-right px-2 py-1 border border-slate-300 rounded text-sm ml-auto block"
                      />
                    </td>
                    <td className="py-2 text-right font-semibold text-slate-800">{formatCurrency(lineTotal)}</td>
                    <td className="py-2">
                      <button type="button" onClick={() => removeItem(idx)} className="text-slate-400 hover:text-red-500 transition-colors ml-2">✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Totals */}
      {items.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="max-w-xs ml-auto space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>Order Discount (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                className="w-16 text-right px-2 py-1 border border-slate-300 rounded text-sm"
              />
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>Tax (%)</span>
              <input
                type="number"
                min="0"
                value={tax}
                onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                className="w-16 text-right px-2 py-1 border border-slate-300 rounded text-sm"
              />
            </div>
            <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-200">
              <span>Total</span><span>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          {loading ? "Creating..." : "Create Draft Order"}
        </button>
        <button type="button" onClick={() => router.back()} className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
