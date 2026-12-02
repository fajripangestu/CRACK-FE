"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001";

type Department = "QA" | "PPC" | "PROCUREMENT" | "PRODUCTION";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getToken() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("token="));
  return cookie ? decodeURIComponent(cookie.slice("token=".length)) : null;
}

export default function DepartmentManagerAccessGuard({
  department,
  position = "MANAGER",
  children,
}: {
  department: Department;
  position?: "MANAGER" | "ADMINISTRATIVE_STAFF";
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let active = true;
    void fetch(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (response) => {
        const profile: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            router.replace("/login");
            return;
          }
          throw new Error("Gagal memverifikasi akses dashboard.");
        }
        if (
          !isRecord(profile) ||
          typeof profile.role !== "string" ||
          typeof profile.department !== "string" ||
          typeof profile.position !== "string"
        ) {
          throw new Error("Respons profil pengguna tidak valid.");
        }
        if (
          profile.role !== "ADMIN" ||
          profile.department !== department ||
          profile.position !== position
        ) {
          router.replace("/login");
          return;
        }
        if (active) setAuthorized(true);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memverifikasi akses dashboard.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [department, position, router]);

  if (loading) {
    return <p role="status" className="p-6 text-sm text-slate-500">Memverifikasi akses...</p>;
  }
  if (error) {
    return (
      <p role="alert" className="p-6 text-sm text-red-700">
        {error} Silakan muat ulang halaman.
      </p>
    );
  }
  if (!authorized) return null;

  return <>{children}</>;
}
