"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import {
  formatPpcAdminDate,
  formatPpcAdminNumber,
  getPpcAdminDashboard,
  type PpcAdminDashboardData,
  type PpcAdminOrder,
} from "../data";

export default function PpcAdminOrderDetailsPage() {
  const [dashboard, setDashboard] = useState<PpcAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<PpcAdminOrder | null>(null);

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
              : "Gagal memuat detail pesanan.",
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

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const orders = dashboard?.orders ?? [];
    if (!query) return orders;
    return orders.filter((order) =>
      [
        order.SO,
        order.customerDetail.companyName,
        order.customerDetail.contactPerson,
        order.productName,
        order.productType,
        order.orderStatus,
      ].some((value) => value.toLocaleLowerCase("id-ID").includes(query)),
    );
  }, [dashboard, search]);

  const specifications = selectedOrder
    ? [
        ["Nomor Pesanan", selectedOrder.SO],
        ["Status", selectedOrder.orderStatus],
        ["Tanggal Pesanan", formatPpcAdminDate(selectedOrder.orderAt)],
        ["Terakhir Diperbarui", formatPpcAdminDate(selectedOrder.updatedAt)],
        ["Jadwal Pengiriman", formatPpcAdminDate(selectedOrder.deliveryTime)],
        ["Customer", selectedOrder.customerDetail.companyName],
        ["Contact Person", selectedOrder.customerDetail.contactPerson],
        ["Email Customer", selectedOrder.customerDetail.email || "—"],
        ["Telepon Customer", selectedOrder.customerDetail.phone || "—"],
        ["Alamat Customer", selectedOrder.customerDetail.companyAddress],
        ["Nama Produk", selectedOrder.productName],
        ["Tipe Produk", selectedOrder.productType],
        ["Coating", selectedOrder.coatingType],
        ["Coating Mass", formatPpcAdminNumber(selectedOrder.coatingMass, "g/m²")],
        ["TCT", `${formatPpcAdminNumber(selectedOrder.TCT, "mm")} (${formatPpcAdminNumber(selectedOrder.minTCT, "")}–${formatPpcAdminNumber(selectedOrder.maxTCT, "mm")})`],
        ["BMT", `${formatPpcAdminNumber(selectedOrder.BMT, "mm")} (${formatPpcAdminNumber(selectedOrder.minBMT, "")}–${formatPpcAdminNumber(selectedOrder.maxBMT, "mm")})`],
        ["Lebar", `${formatPpcAdminNumber(selectedOrder.width, "mm")} (${formatPpcAdminNumber(selectedOrder.minWidth, "")}–${formatPpcAdminNumber(selectedOrder.maxWidth, "mm")})`],
        ["Grade", selectedOrder.Grade],
        ["Yield Strength (YS)", `${formatPpcAdminNumber(selectedOrder.YS, "MPa")} (${formatPpcAdminNumber(selectedOrder.minYS, "")}–${formatPpcAdminNumber(selectedOrder.maxYS, "MPa")})`],
        ["Tensile Strength (TS)", `${formatPpcAdminNumber(selectedOrder.TS, "MPa")} (${formatPpcAdminNumber(selectedOrder.minTS, "")}–${formatPpcAdminNumber(selectedOrder.maxTS, "MPa")})`],
        ["Elongation (EL)", `${formatPpcAdminNumber(selectedOrder.EL, "%")} (${formatPpcAdminNumber(selectedOrder.minEL, "")}–${formatPpcAdminNumber(selectedOrder.maxEL, "%")})`],
        ["Chemical Treatment", selectedOrder.chemicalTreatment],
        ["Berat Coil Minimum", formatPpcAdminNumber(selectedOrder.minCoilWeight, "kg")],
        ["Berat Coil Maksimum", formatPpcAdminNumber(selectedOrder.maxCoilWeight, "kg")],
        ["Jumlah Pesanan", formatPpcAdminNumber(selectedOrder.totalQuantity, "kg")],
        ["Tujuan", selectedOrder.export],
      ]
    : [];

  return (
    <div className="w-full">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-text sm:text-3xl">Detail Pesanan</h1>
        <p className="mt-1 text-sm text-slate-500">
          Daftar data customer order dengan nomor pesanan berawalan SO.
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border p-4">
          <label className="relative block">
            <span className="sr-only">Cari pesanan</span>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nomor SO, customer, produk, atau status"
              className="w-full rounded-lg border border-border bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-primary text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Nomor SO</th>
                <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                <th scope="col" className="px-4 py-3 font-semibold">Produk</th>
                <th scope="col" className="px-4 py-3 font-semibold">Berat Pesanan</th>
                <th scope="col" className="px-4 py-3 font-semibold">Jadwal Pengiriman</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">Memuat detail pesanan...</td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    {dashboard?.orders.length
                      ? "Tidak ada pesanan yang cocok dengan pencarian."
                      : "Belum ada data pesanan."}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="text-slate-700">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-text">{order.SO}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-text">{order.customerDetail.companyName}</p>
                      <p className="text-xs text-slate-500">{order.customerDetail.contactPerson}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{order.productName}</p>
                      <p className="text-xs text-slate-500">{order.productType}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatPpcAdminNumber(order.totalQuantity, "kg")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatPpcAdminDate(order.deliveryTime)}
                    </td>
                    <td className="px-4 py-3">{order.orderStatus}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-5 py-4">
          <p className="text-sm text-slate-500">
            {loading ? "Memuat..." : `${filteredOrders.length} dari ${dashboard?.orders.length ?? 0} pesanan`}
          </p>
        </div>
      </section>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedOrder(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-border bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="order-details-title" className="text-lg font-semibold text-text">
                  Detail Pesanan {selectedOrder.SO}
                </h2>
                <p className="mt-1 text-sm text-slate-500">Data customer order hanya dapat dilihat.</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup detail pesanan"
                className="rounded-full p-1 text-slate-500 hover:bg-background"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {specifications.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="mt-1 whitespace-pre-wrap font-medium text-text">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-border pt-3 text-sm">
              <h3 className="text-slate-500">Catatan Customer</h3>
              <p className="mt-1 whitespace-pre-wrap font-medium text-text">
                {selectedOrder.note || "—"}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
