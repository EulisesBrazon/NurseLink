"use client";
import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Role } from "@/backend/types/roles.types";

// Routes each role is allowed to access (prefix match)
const ROLE_HOME: Record<Role, string> = {
  AdminTenant: "/dashboard",
  Nurse: "/enfermera",
  SuperAdmin: "/admin",
  Client: "/solicitar",
  Guest: "/solicitar",
};

interface AuthGuardProps {
  children: React.ReactNode;
  /** If set, only users with this role are allowed; others are redirected to their home */
  requiredRole?: Role;
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const safeRedirect = (to: string) => {
      if (typeof window === "undefined") return;
      if (window.location.pathname === to) return;
      window.location.replace(to);
    };

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
      if (!token) {
        safeRedirect("/login");
        return;
      }
      const role = (typeof window !== "undefined" ? localStorage.getItem("role") : null) as Role | null;
      if (requiredRole && role && role !== requiredRole) {
        safeRedirect(ROLE_HOME[role] ?? "/login");
        return;
      }
      setReady(true);
    } catch {
      safeRedirect("/login");
    }
  }, [pathname, requiredRole]);

  if (!ready) return null;
  return <>{children}</>;
}

