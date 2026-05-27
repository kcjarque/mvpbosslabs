"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";

const ROLES: { value: Role; label: string }[] = [
  { value: "owner", label: "Owner" },
  { value: "sales", label: "Sales" },
  { value: "ar", label: "Accounts Receivable" },
];

export function Nav() {
  const pathname = usePathname();
  const { role, setRole, reset } = useStore();

  const links = [
    { href: "/", label: "Dashboard", show: true },
    {
      href: "/pos/new",
      label: "PO Request",
      show: role === "owner" || role === "sales",
    },
    {
      href: "/deliveries/new",
      label: "Log Delivery",
      show: role === "owner" || role === "sales",
    },
    {
      href: "/invoices/new",
      label: "Build Invoice",
      show: role === "owner" || role === "ar",
    },
    { href: "/invoices", label: "Invoices", show: true },
  ];

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-7 rounded-md border border-dashed border-slate-400 bg-slate-50 text-slate-500 grid place-items-center px-2 text-[10px] font-semibold uppercase tracking-wider">
            New Logo
          </div>
          <span className="text-sm font-semibold text-slate-900">
            Blanket PO Tracker
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {links
            .filter((l) => l.show)
            .map((l) => {
              const active =
                l.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-md px-3 py-1.5 ${
                    active
                      ? "bg-slate-100 text-slate-900 font-medium"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={reset}
            className="text-xs text-slate-500 hover:text-slate-800 underline-offset-4 hover:underline"
            title="Reset demo data"
          >
            Reset data
          </button>
          <label className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm font-medium text-slate-900"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>
  );
}
