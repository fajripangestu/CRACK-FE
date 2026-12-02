"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import {
  formatPpcAdminDate,
  formatPpcAdminNumber,
  getPpcAdminDashboard,
  type PpcAdminOrder,
} from "../data";

export default function PpcAdminProductionSchedulePage() {
  const [orders, setOrders] = useState<PpcAdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<PpcAdminOrder | null>(null);

  useEffect(() => {
    let active = true;
    void getPpcAdminDashboard()
      .then((dashboard) => {
        if (active) setOrders(dashboard.orders);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat jadwal produksi.",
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
    return [...orders]
      .sort(
        (left, right) =>
          new Date(left.deliveryTime).getTime() - new Date(right.deliveryTime).getTime(),
      )
      .filter(
        (order) =>
          !query ||
          [
            order.SO,
            order.coatingType,
            order.Grade,
            order.chemicalTreatment,
            order.export,
            order.customerDetail.companyName,
          ].some((value) => value.toLocaleLowerCase("id-ID").includes(query)),
      );
  }, [orders, search]);

  return (
    <div className="w-full">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-text sm:text-3xl">Jadwal Produksi</h1>
        <p className="mt-1 text-sm text-slate-500">
          Jadwal pengiriman dan spesifikasi untuk pesanan customer berawalan SO.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section
        aria-labelledby="selected-schedule-title"
        className="mb-6 overflow-hidden rounded-xl border border-border bg-white shadow-sm"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="selected-schedule-title" className="font-semibold text-text">
            Jadwal Produksi Terpilih
          </h2>
          {selectedOrder && (
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              aria-label="Tutup detail jadwal terpilih"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-background hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
            <tbody className="divide-y divide-border">
              {selectedOrder ? (
                <>
                  <tr className="align-top text-slate-700">
                    <th scope="row" className="w-[12%] bg-background px-3 py-3 font-semibold text-text">Nomor SO</th>
                    <td className="w-[21%] break-words px-3 py-3">{selectedOrder.SO}</td>
                    <th scope="row" className="w-[12%] bg-background px-3 py-3 font-semibold text-text">Jadwal Pengiriman</th>
                    <td className="w-[21%] break-words px-3 py-3">{formatPpcAdminDate(selectedOrder.deliveryTime)}</td>
                    <th scope="row" className="w-[12%] bg-background px-3 py-3 font-semibold text-text">Customer</th>
                    <td className="w-[22%] break-words px-3 py-3">{selectedOrder.customerDetail.companyName}</td>
                  </tr>
                  <tr className="align-top text-slate-700">
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Coating</th>
                    <td className="px-3 py-3">{selectedOrder.coatingType}</td>
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">BMT</th>
                    <td className="px-3 py-3">{formatPpcAdminNumber(selectedOrder.BMT, "mm")}</td>
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Lebar</th>
                    <td className="px-3 py-3">{formatPpcAdminNumber(selectedOrder.width, "mm")}</td>
                  </tr>
                  <tr className="align-top text-slate-700">
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Grade</th>
                    <td className="px-3 py-3">{selectedOrder.Grade}</td>
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Coating Mass</th>
                    <td className="px-3 py-3">{formatPpcAdminNumber(selectedOrder.coatingMass, "g/m²")}</td>
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Chemical Treatment</th>
                    <td className="px-3 py-3">{selectedOrder.chemicalTreatment.replaceAll("_", " ")}</td>
                  </tr>
                  <tr className="align-top text-slate-700">
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Tujuan</th>
                    <td className="px-3 py-3">{selectedOrder.export}</td>
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Jumlah Pesanan</th>
                    <td className="px-3 py-3">{formatPpcAdminNumber(selectedOrder.totalQuantity, "kg")}</td>
                    <th scope="row" className="bg-background px-3 py-3 font-semibold text-text">Status</th>
                    <td className="px-3 py-3">{selectedOrder.orderStatus}</td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    Pilih baris jadwal produksi untuk melihat detail.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border p-4">
          <label className="relative block">
            <span className="sr-only">Cari jadwal produksi</span>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nomor SO, coating, grade, tujuan, atau customer"
              className="w-full rounded-lg border border-border bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1550px] text-left text-sm">
            <thead className="bg-primary text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Nomor SO</th>
                <th scope="col" className="px-4 py-3 font-semibold">Jadwal Pengiriman</th>
                <th scope="col" className="px-4 py-3 font-semibold">Coating</th>
                <th scope="col" className="px-4 py-3 font-semibold">BMT</th>
                <th scope="col" className="px-4 py-3 font-semibold">Lebar</th>
                <th scope="col" className="px-4 py-3 font-semibold">Grade</th>
                <th scope="col" className="px-4 py-3 font-semibold">Coating Mass</th>
                <th scope="col" className="px-4 py-3 font-semibold">Chemical Treatment</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tujuan</th>
                <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    Memuat jadwal produksi...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    {orders.length > 0
                      ? "Tidak ada jadwal yang cocok dengan pencarian."
                      : "Belum ada data jadwal produksi."}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedOrder(order);
                      }
                    }}
                    tabIndex={0}
                    aria-selected={selectedOrder?.id === order.id}
                    className={`cursor-pointer text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                      selectedOrder?.id === order.id
                        ? "bg-primary/5"
                        : "hover:bg-background/70"
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-primary">{order.SO}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatPpcAdminDate(order.deliveryTime)}
                    </td>
                    <td className="px-4 py-3">{order.coatingType}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatPpcAdminNumber(order.BMT, "mm")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatPpcAdminNumber(order.width, "mm")}
                    </td>
                    <td className="px-4 py-3">{order.Grade}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatPpcAdminNumber(order.coatingMass, "g/m²")}
                    </td>
                    <td className="px-4 py-3">{order.chemicalTreatment.replaceAll("_", " ")}</td>
                    <td className="px-4 py-3">{order.export}</td>
                    <td className="px-4 py-3">{order.customerDetail.companyName}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-5 py-4">
          <p className="text-sm text-slate-500">
            {loading ? "Memuat..." : `${filteredOrders.length} jadwal produksi`}
          </p>
        </div>
      </section>
    </div>
  );
}
