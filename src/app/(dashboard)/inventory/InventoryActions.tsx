"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition } from "react";

interface Props {
  categories: string[];
  defaultSearch: string;
  defaultCategory: string;
  defaultLowStock: boolean;
}

export function InventoryActions({ categories, defaultSearch, defaultCategory, defaultLowStock }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [search, setSearch] = useState(defaultSearch);
  const [category, setCategory] = useState(defaultCategory);
  const [lowStock, setLowStock] = useState(defaultLowStock);

  function apply(s: string, c: string, ls: boolean) {
    const params = new URLSearchParams();
    if (s) params.set("search", s);
    if (c) params.set("category", c);
    if (ls) params.set("lowStock", "true");
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  return (
    <div className="flex flex-wrap gap-3">
      <input
        type="text"
        placeholder="Search by name or SKU..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          apply(e.target.value, category, lowStock);
        }}
        className="flex-1 min-w-52 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <select
        value={category}
        onChange={(e) => {
          setCategory(e.target.value);
          apply(search, e.target.value, lowStock);
        }}
        className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
      >
        <option value="">All Categories</option>
        {categories.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none px-3 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
        <input
          type="checkbox"
          checked={lowStock}
          onChange={(e) => {
            setLowStock(e.target.checked);
            apply(search, category, e.target.checked);
          }}
          className="rounded"
        />
        Low stock only
      </label>
    </div>
  );
}
