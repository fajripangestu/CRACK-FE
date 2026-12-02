"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001";
const INPUT_CLASS =
  "w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

type Department = "QA" | "PPC" | "PROCUREMENT" | "PRODUCTION";

interface CustomerOrder {
  id: string;
  SO: string;
  productName: string;
  productType: string;
  totalQuantity: number;
  orderStatus: string;
  orderAt: string;
  deliveryTime: string;
  customerDetail: { companyName: string };
}

const DEPARTMENT_ENDPOINTS: Record<Department, string> = {
  QA: "qa",
  PPC: "ppc",
  PROCUREMENT: "procurement",
  PRODUCTION: "production",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCustomerOrder(value: unknown): value is CustomerOrder {
  return (
    isRecord(value) &&
    isRecord(value.customerDetail) &&
    typeof value.id === "string" &&
    typeof value.SO === "string" &&
    typeof value.productName === "string" &&
    typeof value.productType === "string" &&
    typeof value.totalQuantity === "number" &&
    typeof value.orderStatus === "string" &&
    typeof value.orderAt === "string" &&
    typeof value.deliveryTime === "string" &&
    typeof value.customerDetail.companyName === "string"
  );
}

function getToken() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("token="));
  return cookie ? decodeURIComponent(cookie.slice("token=".length)) : null;
}

function getErrorMessage(body: unknown, fallback: string) {
  if (isRecord(body)) {
    if (typeof body.message === "string") return body.message;
    if (Array.isArray(body.message)) return body.message.join(", ");
  }
  return fallback;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

export default function DepartmentCustomerOrders({
  department,
  departmentLabel,
}: {
  department: Department;
  departmentLabel: string;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let active = true;
    void fetch(`${API_URL}/customer-orders/${DEPARTMENT_ENDPOINTS[department]}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(getErrorMessage(body, "Gagal memuat pemesanan customer."));
        }
        if (!Array.isArray(body) || !body.every(isCustomerOrder)) {
          throw new Error("Respons daftar pemesanan customer tidak valid.");
        }
        if (active) setOrders(body);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat pemesanan customer.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [department, router]);

  const matchingOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return orders.filter(
      (order) =>
        order.SO.startsWith("SO") &&
        (!query ||
          [order.SO, order.customerDetail.companyName, order.productName, order.productType].some(
            (value) => value.toLocaleLowerCase("id-ID").includes(query),
          )),
    );
  }, [orders, search]);

  return (
    <div className="w-full">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-text sm:text-3xl">Pemesanan Customer</h1>
        <p className="mt-1 text-sm text-slate-500">
          {loading
            ? "Memuat data..."
            : `${matchingOrders.length} pemesanan tersedia untuk ${departmentLabel}`}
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
            <span className="sr-only">Cari pemesanan customer</span>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nomor SO, customer, atau produk"
              className={`${INPUT_CLASS} pl-9`}
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-background text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Nomor SO</th>
                <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                <th scope="col" className="px-4 py-3 font-semibold">Produk</th>
                <th scope="col" className="px-4 py-3 font-semibold">Jumlah</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tanggal Order</th>
                <th scope="col" className="px-4 py-3 font-semibold">Jadwal Pengiriman</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Memuat pemesanan customer...
                  </td>
                </tr>
              ) : matchingOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    {orders.some((order) => order.SO.startsWith("SO"))
                      ? "Tidak ada pemesanan yang cocok dengan pencarian."
                      : "Belum ada pemesanan customer."}
                  </td>
                </tr>
              ) : (
                matchingOrders.map((order) => (
                  <tr key={order.id} className="text-slate-700">
                    <td className="px-4 py-3 font-medium text-text">{order.SO}</td>
                    <td className="px-4 py-3">{order.customerDetail.companyName}</td>
                    <td className="px-4 py-3">
                      <p>{order.productName}</p>
                      <p className="text-xs text-slate-500">{order.productType}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {order.totalQuantity.toLocaleString("id-ID")} kg
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(order.orderAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(order.deliveryTime)}</td>
                    <td className="px-4 py-3">{order.orderStatus}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-5 py-4">
          <p className="text-sm text-slate-500">
            {loading ? "Memuat..." : `${matchingOrders.length} pemesanan`}
          </p>
        </div>
      </section>
    </div>
  );
}
