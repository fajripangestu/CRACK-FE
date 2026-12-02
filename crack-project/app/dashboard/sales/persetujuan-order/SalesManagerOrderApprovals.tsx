"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircleIcon, MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001";
const INPUT_CLASS =
  "w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const DEPARTMENTS = [
  { value: "QA", label: "QA Manager" },
  { value: "PRODUCTION", label: "Production Manager" },
  { value: "PPC", label: "PPC Manager" },
  { value: "PROCUREMENT", label: "Procurement Manager" },
] as const;
const CHECKLIST_KEYS = DEPARTMENTS.flatMap(({ value }) => [
  `${value}_APPROVAL`,
  `${value}_NOTE`,
]);

type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

interface DepartmentApproval {
  id: string;
  department: (typeof DEPARTMENTS)[number]["value"];
  status: ApprovalStatus;
  note: string | null;
  decidedAt: string | null;
  decidedBy: { name: string } | null;
}

interface SalesManagerOrder {
  id: string;
  SO: string;
  orderStatus: string;
  orderAt: string;
  updatedAt: string;
  totalQuantity: number;
  export: string;
  deliveryTime: string;
  productName: string;
  productType: string;
  approval: {
    status: ApprovalStatus;
    note: string | null;
  } | null;
  departmentApprovals: DepartmentApproval[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDepartmentApproval(value: unknown): value is DepartmentApproval {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    DEPARTMENTS.some(({ value: department }) => department === value.department) &&
    ["PENDING", "APPROVED", "REJECTED"].includes(String(value.status)) &&
    (typeof value.note === "string" || value.note === null) &&
    (typeof value.decidedAt === "string" || value.decidedAt === null) &&
    (value.decidedBy === null ||
      (isRecord(value.decidedBy) && typeof value.decidedBy.name === "string"))
  );
}

function isSalesManagerOrder(value: unknown): value is SalesManagerOrder {
  if (!isRecord(value)) return false;
  const approval = value.approval;
  const validApproval =
    approval === null ||
    (isRecord(approval) &&
      ["PENDING", "APPROVED", "REJECTED"].includes(String(approval.status)) &&
      (typeof approval.note === "string" || approval.note === null));

  return (
    validApproval &&
    typeof value.id === "string" &&
    typeof value.SO === "string" &&
    typeof value.orderStatus === "string" &&
    typeof value.orderAt === "string" &&
    typeof value.updatedAt === "string" &&
    typeof value.totalQuantity === "number" &&
    typeof value.export === "string" &&
    typeof value.deliveryTime === "string" &&
    typeof value.productName === "string" &&
    typeof value.productType === "string" &&
    Array.isArray(value.departmentApprovals) &&
    value.departmentApprovals.every(isDepartmentApproval)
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

async function fetchOrders(token: string): Promise<SalesManagerOrder[]> {
  const response = await fetch(`${API_URL}/customer-orders/sales/manager`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(getErrorMessage(body, "Gagal memuat customer order."));
  }
  if (!Array.isArray(body) || !body.every(isSalesManagerOrder)) {
    throw new Error("Respons daftar customer order Sales Manager tidak valid.");
  }
  return body;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function approvalLabel(status: ApprovalStatus) {
  if (status === "APPROVED") return "Disetujui";
  if (status === "REJECTED") return "Ditolak";
  return "Menunggu";
}

function statusStyle(status: ApprovalStatus) {
  if (status === "APPROVED") return "bg-emerald-50 text-emerald-700";
  if (status === "REJECTED") return "bg-red-50 text-red-700";
  return "bg-amber-50 text-amber-700";
}

export default function SalesManagerOrderApprovals() {
  const router = useRouter();
  const [orders, setOrders] = useState<SalesManagerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<SalesManagerOrder | null>(null);
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const allApprovalsReviewed = CHECKLIST_KEYS.every((key) => checked[key]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let active = true;
    void fetchOrders(token)
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat customer order.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return orders.filter(
      (order) =>
        order.SO.startsWith("QO") &&
        (!query ||
          [order.SO, order.productName, order.productType].some((value) =>
            value.toLocaleLowerCase("id-ID").includes(query),
          )),
    );
  }, [orders, search]);

  async function submitDecision(status: "APPROVED" | "REJECTED") {
    if (!selectedOrder || saving) return;
    if (status === "APPROVED" && !allApprovalsReviewed) return;

    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(
        `${API_URL}/customer-orders/${selectedOrder.id}/sales-approval`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status, note: note.trim() || undefined }),
        },
      );
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          getErrorMessage(body, "Gagal menyimpan persetujuan Sales."),
        );
      }

      setOrders(await fetchOrders(token));
      setSelectedOrder(null);
      setNote("");
      setChecked({});
      setSuccess(`Persetujuan order ${selectedOrder.SO} berhasil diperbarui.`);
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Terjadi kesalahan saat menyimpan persetujuan Sales.",
      );
    } finally {
      setSaving(false);
    }
  }

  function closeModal() {
    if (saving) return;
    setSelectedOrder(null);
    setChecked({});
    setNote("");
  }

  return (
    <div className="flex w-full flex-col">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-text sm:text-3xl">
          Persetujuan Penawaran
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {loading
            ? "Memuat data..."
            : `${orders.filter((order) => order.SO.startsWith("QO")).length} penawaran tersedia untuk Sales Manager`}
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
      {success && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border p-4">
          <label className="relative block">
            <span className="sr-only">Cari penawaran</span>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nomor penawaran atau produk"
              className={`${INPUT_CLASS} pl-9`}
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-background text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">No. Penawaran</th>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Jumlah</th>
                <th className="px-4 py-3 font-semibold">Tanggal Order</th>
                <th className="px-4 py-3 font-semibold">Persetujuan Sales</th>
                <th className="px-4 py-3 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Memuat penawaran customer...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {orders.every((order) => !order.SO.startsWith("QO"))
                      ? "Belum ada penawaran customer."
                      : "Tidak ada penawaran yang cocok dengan pencarian."}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const status = order.approval?.status ?? "PENDING";
                  return (
                    <tr key={order.id} className="text-slate-700">
                      <td className="px-4 py-3 font-medium text-text">{order.SO}</td>
                      <td className="px-4 py-3">{order.productName}</td>
                      <td className="px-4 py-3">
                        {order.totalQuantity.toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3">{formatDate(order.orderAt)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(status)}`}
                        >
                          {approvalLabel(status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(order);
                            setNote(order.approval?.note ?? "");
                            setChecked({});
                            setError("");
                          }}
                          className="rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10"
                        >
                          Tinjau
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-4 py-3 text-xs text-slate-500">
          {filteredOrders.length} dari {orders.length} order
        </div>
      </section>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sales-approval-title"
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="sales-approval-title"
                className="text-lg font-semibold text-text"
              >
                Tinjau Order {selectedOrder.SO}
              </h2>
              <button
                type="button"
                aria-label="Tutup detail persetujuan"
                onClick={closeModal}
                disabled={saving}
                className="rounded-full p-1 text-slate-500 hover:bg-background"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <section className="mt-5 rounded-xl bg-background p-4">
              <h3 className="font-semibold text-text">Informasi Order</h3>
              <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-slate-500">Nomor penawaran</dt>
                  <dd className="mt-1 font-medium text-text">{selectedOrder.SO}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Status order</dt>
                  <dd className="mt-1 font-medium text-text">
                    {selectedOrder.orderStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tanggal order</dt>
                  <dd className="mt-1 font-medium text-text">
                    {formatDate(selectedOrder.orderAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Terakhir diperbarui</dt>
                  <dd className="mt-1 font-medium text-text">
                    {formatDate(selectedOrder.updatedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Jumlah order</dt>
                  <dd className="mt-1 font-medium text-text">
                    {selectedOrder.totalQuantity.toLocaleString("id-ID")}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tujuan</dt>
                  <dd className="mt-1 font-medium text-text">
                    {selectedOrder.export}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Jadwal pengiriman</dt>
                  <dd className="mt-1 font-medium text-text">
                    {formatDate(selectedOrder.deliveryTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Nama produk</dt>
                  <dd className="mt-1 font-medium text-text">
                    {selectedOrder.productName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tipe produk</dt>
                  <dd className="mt-1 font-medium text-text">
                    {selectedOrder.productType}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="mt-4 rounded-xl border border-border p-4">
              <h3 className="font-semibold text-text">Persetujuan Departemen</h3>
              <div className="mt-3 space-y-3">
                {DEPARTMENTS.map(({ value, label }) => {
                  const approval = selectedOrder.departmentApprovals.find(
                    (item) => item.department === value,
                  );
                  return (
                    <article
                      key={value}
                      className="rounded-lg border border-border p-3"
                    >
                      <h4 className="font-medium text-text">{label}</h4>
                      <label className="mt-2 flex items-start gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={checked[`${value}_APPROVAL`] ?? false}
                          onChange={(event) =>
                            setChecked((current) => ({
                              ...current,
                              [`${value}_APPROVAL`]: event.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                        />
                        <span>
                          Persetujuan:{" "}
                          <span
                            className={`font-semibold ${statusStyle(approval?.status ?? "PENDING")}`}
                          >
                            {approvalLabel(approval?.status ?? "PENDING")}
                          </span>
                          {approval?.decidedBy
                            ? ` — ${approval.decidedBy.name}`
                            : ""}
                          {approval?.decidedAt
                            ? `, ${formatDate(approval.decidedAt)}`
                            : ""}
                        </span>
                      </label>
                      <label className="mt-2 flex items-start gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={checked[`${value}_NOTE`] ?? false}
                          onChange={(event) =>
                            setChecked((current) => ({
                              ...current,
                              [`${value}_NOTE`]: event.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                        />
                        <span>
                          Catatan:{" "}
                          <span className="whitespace-pre-wrap">
                            {approval?.note?.trim() || "Tidak ada catatan"}
                          </span>
                        </span>
                      </label>
                    </article>
                  );
                })}
              </div>
            </section>

            <label
              htmlFor="sales-approval-note"
              className="mt-5 block text-sm font-medium text-slate-700"
            >
              Catatan Sales <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="sales-approval-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={2000}
              rows={3}
              className={`${INPUT_CLASS} mt-1.5 resize-y`}
              placeholder="Tambahkan catatan untuk keputusan ini"
            />

            <div className="mt-5 flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void submitDecision("REJECTED")}
                disabled={saving}
                className="rounded-full border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
              >
                Tolak
              </button>
              <button
                type="button"
                onClick={() => void submitDecision("APPROVED")}
                disabled={saving || !allApprovalsReviewed}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                <CheckCircleIcon className="h-4 w-4" />
                {saving ? "Menyimpan..." : "Setujui"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
