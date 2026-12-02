"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ClipboardDocumentListIcon,
  ScaleIcon,
  Squares2X2Icon,
} from "@heroicons/react/24/outline";
import {
  formatPpcAdminNumber,
  getPpcAdminDashboard,
  type PpcAdminDashboardData,
} from "./data";

function statusStyle(status: string) {
  if (status === "Selesai" || status === "Dikirim") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (status === "Dibatalkan") return "bg-red-50 text-red-700";
  return "bg-primary/10 text-primary";
}

export default function PpcAdminDashboardPage() {
  const [dashboard, setDashboard] = useState<PpcAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getPpcAdminDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat dashboard PPC Admin.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-text sm:text-3xl">Dashboard PPC Admin</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ringkasan pemesanan customer dengan nomor SO.
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section aria-label="Ringkasan pesanan" className="mb-6 grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ClipboardDocumentListIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm text-slate-500">Jumlah Pesanan (SO)</p>
              <p className="mt-1 text-2xl font-semibold text-text">
                {loading ? "—" : (dashboard?.summary.totalOrders ?? 0).toLocaleString("id-ID")}
              </p>
            </div>
          </div>
        </article>
        <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <ScaleIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm text-slate-500">Berat Total Pesanan</p>
              <p className="mt-1 text-2xl font-semibold text-text">
                {loading
                  ? "—"
                  : formatPpcAdminNumber(dashboard?.summary.totalWeight ?? 0, "kg")}
              </p>
            </div>
          </div>
        </article>
      </section>

      <section className="mb-6 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="font-semibold text-text">Jumlah Pesanan per Status</h2>
          <p className="mt-1 text-sm text-slate-500">Distribusi seluruh pemesanan customer berawalan SO.</p>
        </div>
        {loading ? (
          <p className="py-6 text-center text-sm text-slate-500">Memuat status pesanan...</p>
        ) : dashboard && dashboard.summary.statuses.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dashboard.summary.statuses.map(({ orderStatus, count }) => (
              <li
                key={orderStatus}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
              >
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(orderStatus)}`}>
                  {orderStatus}
                </span>
                <span className="text-lg font-semibold text-text">
                  {count.toLocaleString("id-ID")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">Belum ada data pesanan.</p>
        )}
      </section>

      <Link
        href="/dashboard/ppc-admin/detail-pesanan"
        className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Squares2X2Icon className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-text">Detail Pesanan</span>
          <span className="mt-1 block text-sm text-slate-600">
            Lihat data pesanan customer, spesifikasi produk, dan status setiap pesanan.
          </span>
        </span>
        <ArrowRightIcon className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-primary" />
      </Link>
    </div>
  );
}
