"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationCircleIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";

interface ActivityLog {
  id: string;
  userId: string | null;
  action: string;
  module: string | null;
  description: string | null;
  entityType: string | null;
  entityId: string | null;
  method: string | null;
  endpoint: string | null;
  referer: string | null;
  statusCode: number | null;
  ipAddress: string | null;
  userAgent: string | null;
  browser: string | null;
  os: string | null;
  deviceType: string | null;
  language: string | null;
  timezone: string | null;
  screenWidth: number | null;
  screenHeight: number | null;
  createdAt: string;
  user: { name: string } | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const PAGE_SIZE = 10;
const ACTIVITY_LOG_COLUMNS = [
  "ID",
  "User ID",
  "User",
  "Action",
  "Module",
  "Description",
  "Entity Type",
  "Entity ID",
  "Method",
  "Endpoint",
  "Referer",
  "Status Code",
  "IP Address",
  "User Agent",
  "Browser",
  "OS",
  "Device Type",
  "Language",
  "Timezone",
  "Screen Width",
  "Screen Height",
  "Created At",
];
const COLUMN_COUNT = ACTIVITY_LOG_COLUMNS.length;

const formatDate = (value: string) =>
  new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const badgeClass =
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";

function ActionBadge({ action }: { action: string }) {
  const color =
    action.toLowerCase() === "delete"
      ? "bg-red-50 text-red-700 ring-red-200"
      : action.toLowerCase() === "create"
        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
        : "bg-blue-50 text-blue-700 ring-blue-200";

  return (
    <span className={`${badgeClass} ${color}`}>
      {action.replaceAll("_", " ").toLowerCase()}
    </span>
  );
}

function StatusBadge({ statusCode }: { statusCode: number | null }) {
  if (statusCode === null) return <span className="text-slate-400">—</span>;

  const success = statusCode >= 200 && statusCode < 400;
  return (
    <span
      className={`${badgeClass} ${
        success
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-red-50 text-red-700 ring-red-200"
      }`}
    >
      {statusCode}
    </span>
  );
}

export default function ActivityLogPage() {
  const router = useRouter();
  const tokenRef = useRef<string | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [newestFirst, setNewestFirst] = useState(true);
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(
    async (authToken: string): Promise<ActivityLog[] | null> => {
      const response = await fetch(`${API_URL}/activity-logs`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (response.status === 401) {
        router.replace("/login");
        return null;
      }
      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data: unknown = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Respons log aktivitas tidak valid");
      }
      return data as ActivityLog[];
    },
    [router]
  );

  const fetchLogs = useCallback(
    async (authToken: string) => {
      setLoading(true);
      setError(null);
      try {
        const data = await loadLogs(authToken);
        if (data) setLogs(data);
      } catch (fetchError) {
        console.error("Gagal memuat log aktivitas:", fetchError);
        setError("Log aktivitas gagal dimuat. Periksa koneksi lalu coba lagi.");
      } finally {
        setLoading(false);
      }
    },
    [loadLogs]
  );

  useEffect(() => {
    const tokenCookie = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith("token="));
    const savedToken = tokenCookie
      ? decodeURIComponent(tokenCookie.slice("token=".length))
      : null;

    if (!savedToken) {
      router.replace("/login");
      return;
    }

    tokenRef.current = savedToken;
    let cancelled = false;
    void loadLogs(savedToken)
      .then((data) => {
        if (!cancelled && data) setLogs(data);
      })
      .catch((fetchError: unknown) => {
        if (cancelled) return;
        console.error("Gagal memuat log aktivitas:", fetchError);
        setError("Log aktivitas gagal dimuat. Periksa koneksi lalu coba lagi.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadLogs, router]);

  const actionOptions = useMemo(
    () => Array.from(new Set(logs.map((log) => log.action))).sort(),
    [logs]
  );
  const moduleOptions = useMemo(
    () =>
      Array.from(
        new Set(logs.map((log) => log.module).filter((value): value is string => Boolean(value)))
      ).sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = logs.filter((log) => {
      const searchable = [
        log.user?.name,
        log.id,
        log.userId,
        log.action,
        log.module,
        log.description,
        log.entityType,
        log.entityId?.toString(),
        log.method,
        log.endpoint,
        log.referer,
        log.statusCode?.toString(),
        log.ipAddress,
        log.userAgent,
        log.browser,
        log.os,
        log.deviceType,
        log.language,
        log.timezone,
        log.screenWidth?.toString(),
        log.screenHeight?.toString(),
        log.createdAt,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (actionFilter === "ALL" || log.action === actionFilter) &&
        (moduleFilter === "ALL" || log.module === moduleFilter) &&
        (!query || searchable.includes(query))
      );
    });

    result.sort((first, second) => {
      const difference =
        new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime();
      return newestFirst ? -difference : difference;
    });
    return result;
  }, [actionFilter, logs, moduleFilter, newestFirst, search]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredLogs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const startNumber = filteredLogs.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const endNumber = Math.min(currentPage * PAGE_SIZE, filteredLogs.length);

  return (
    <div className="w-full py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-text">Log Aktivitas</h1>
        <p className="mt-2 text-sm text-slate-600">
          Riwayat aktivitas pengguna, request, dan informasi perangkat.
        </p>
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:flex-wrap">
        <div className="relative min-w-56 flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari user, aktivitas, endpoint, IP..."
            aria-label="Cari log aktivitas"
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(event) => {
            setActionFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter aksi"
          className="rounded-full border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        >
          <option value="ALL">Semua aksi</option>
          {actionOptions.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>
        <select
          value={moduleFilter}
          onChange={(event) => {
            setModuleFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter modul"
          className="rounded-full border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        >
          <option value="ALL">Semua modul</option>
          {moduleOptions.map((module) => (
            <option key={module} value={module}>
              {module}
            </option>
          ))}
        </select>
        <select
          value={newestFirst ? "desc" : "asc"}
          onChange={(event) => {
            setNewestFirst(event.target.value === "desc");
            setPage(1);
          }}
          aria-label="Urutan tanggal"
          className="rounded-full border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        >
          <option value="desc">Terbaru dulu</option>
          <option value="asc">Terlama dulu</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[3000px] text-left text-sm">
            <thead className="bg-primary text-center text-white">
              <tr>
                {ACTIVITY_LOG_COLUMNS.map((column) => (
                  <th key={column} className="px-4 py-3 font-semibold">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading &&
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={COLUMN_COUNT} className="px-4 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))}

              {!loading && error && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
                      <ExclamationCircleIcon className="h-8 w-8 text-red-500" />
                      <p className="text-slate-600">{error}</p>
                      <button
                        onClick={() => {
                          const authToken = tokenRef.current;
                          if (!authToken) return;
                          setLoading(true);
                          setError(null);
                          void fetchLogs(authToken);
                        }}
                        className="rounded-full border border-border px-4 py-1.5 text-sm font-medium text-text transition hover:bg-background"
                      >
                        Muat ulang
                      </button>
                    </div>
                  </td>
                </tr>
              )}

              {!loading && !error && filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="px-4 py-12 text-center text-slate-500">
                    {logs.length === 0
                      ? "Belum ada log aktivitas."
                      : "Tidak ada aktivitas yang cocok dengan pencarian atau filter."}
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                pageItems.map((log) => {
                  const values = [
                    log.id,
                    log.userId,
                    log.user?.name ?? "Tidak diketahui",
                    <ActionBadge key="action" action={log.action} />,
                    log.module,
                    log.description,
                    log.entityType,
                    log.entityId,
                    log.method,
                    log.endpoint,
                    log.referer,
                    <StatusBadge key="status" statusCode={log.statusCode} />,
                    log.ipAddress,
                    log.userAgent,
                    log.browser,
                    log.os,
                    log.deviceType,
                    log.language,
                    log.timezone,
                    log.screenWidth,
                    log.screenHeight,
                    formatDate(log.createdAt),
                  ];

                  return (
                    <tr key={log.id} className="align-top transition hover:bg-background">
                      {values.map((value, index) => (
                        <td
                          key={ACTIVITY_LOG_COLUMNS[index]}
                          className="max-w-64 px-4 py-3 text-slate-600"
                          title={typeof value === "string" ? value : undefined}
                        >
                          <span className="block max-w-64 truncate">
                            {value ?? "—"}
                          </span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {!loading && !error && filteredLogs.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-slate-600 sm:flex-row">
            <p>
              Menampilkan {startNumber}–{endNumber} dari {filteredLogs.length} aktivitas
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Halaman sebelumnya"
                className="rounded-full border border-border p-2 transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <span className="min-w-[5rem] text-center">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Halaman berikutnya"
                className="rounded-full border border-border p-2 transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
