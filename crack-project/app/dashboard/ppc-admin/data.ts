const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001";

export interface PpcAdminOrder {
  id: string;
  SO: string;
  productName: string;
  productType: string;
  coatingType: string;
  coatingMass: number;
  TCT: number;
  minTCT: number;
  maxTCT: number;
  BMT: number;
  minBMT: number;
  maxBMT: number;
  width: number;
  minWidth: number;
  maxWidth: number;
  Grade: string;
  YS: number;
  minYS: number;
  maxYS: number;
  TS: number;
  minTS: number;
  maxTS: number;
  EL: number;
  minEL: number;
  maxEL: number;
  chemicalTreatment: string;
  minCoilWeight: number;
  maxCoilWeight: number;
  totalQuantity: number;
  export: string;
  orderStatus: string;
  orderAt: string;
  updatedAt: string;
  deliveryTime: string;
  note: string;
  customerDetail: {
    companyName: string;
    companyAddress: string;
    contactPerson: string;
    email: string | null;
    phone: string | null;
  };
}

export interface PpcAdminDashboardData {
  summary: {
    totalOrders: number;
    totalWeight: number;
    statuses: { orderStatus: string; count: number }[];
  };
  orders: PpcAdminOrder[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isOrder(value: unknown): value is PpcAdminOrder {
  if (!isRecord(value) || !isRecord(value.customerDetail)) return false;
  const numericFields = [
    "coatingMass", "TCT", "minTCT", "maxTCT", "BMT", "minBMT", "maxBMT",
    "width", "minWidth", "maxWidth", "YS", "minYS", "maxYS", "TS",
    "minTS", "maxTS", "EL", "minEL", "maxEL", "minCoilWeight",
    "maxCoilWeight", "totalQuantity",
  ];

  return (
    typeof value.id === "string" &&
    typeof value.SO === "string" &&
    value.SO.startsWith("SO") &&
    typeof value.productName === "string" &&
    typeof value.productType === "string" &&
    typeof value.coatingType === "string" &&
    typeof value.chemicalTreatment === "string" &&
    typeof value.Grade === "string" &&
    typeof value.export === "string" &&
    typeof value.orderStatus === "string" &&
    typeof value.orderAt === "string" &&
    typeof value.updatedAt === "string" &&
    typeof value.deliveryTime === "string" &&
    typeof value.note === "string" &&
    numericFields.every((field) => typeof value[field] === "number") &&
    typeof value.customerDetail.companyName === "string" &&
    typeof value.customerDetail.companyAddress === "string" &&
    typeof value.customerDetail.contactPerson === "string" &&
    (typeof value.customerDetail.email === "string" || value.customerDetail.email === null) &&
    (typeof value.customerDetail.phone === "string" || value.customerDetail.phone === null)
  );
}

function isDashboardData(value: unknown): value is PpcAdminDashboardData {
  if (!isRecord(value) || !isRecord(value.summary) || !Array.isArray(value.orders)) {
    return false;
  }
  const { summary } = value;
  return (
    typeof summary.totalOrders === "number" &&
    typeof summary.totalWeight === "number" &&
    Array.isArray(summary.statuses) &&
    summary.statuses.every(
      (status: unknown) =>
        isRecord(status) &&
        typeof status.orderStatus === "string" &&
        typeof status.count === "number",
    ) &&
    value.orders.every(isOrder)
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

export async function getPpcAdminDashboard(): Promise<PpcAdminDashboardData> {
  const token = getToken();
  if (!token) throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");

  const response = await fetch(`${API_URL}/customer-orders/ppc/admin-dashboard`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(getErrorMessage(body, "Gagal memuat dashboard PPC Admin."));
  }
  if (!isDashboardData(body)) {
    throw new Error("Respons dashboard PPC Admin tidak valid.");
  }
  return body;
}

export function formatPpcAdminDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

export function formatPpcAdminNumber(value: number, unit = "") {
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(value);
  return unit ? `${formatted} ${unit}` : formatted;
}
