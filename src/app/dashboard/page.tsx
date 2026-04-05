"use client";
import React, { useEffect, useState } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { ServiceCard } from "@/components/ui/service-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { ClipboardList, Users, CreditCard, TrendingUp, Plus, UserRound, Clock } from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const [items, setItems] = useState<any[]>([]);
  const [patientsCount, setPatientsCount] = useState(0);
  const [nursesCount, setNursesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
    const headers: Record<string, string> = {};
    if (token) headers["authorization"] = `Bearer ${token}`;

    Promise.all([
      fetch("/api/service-requests", { headers }).then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return { data: [] };
        }
        return r.json().catch(() => ({}));
      }),
      fetch("/api/patients", { headers }).then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return { data: [] };
        }
        return r.json().catch(() => ({}));
      }),
      fetch("/api/nurses", { headers }).then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return { data: [] };
        }
        return r.json().catch(() => ({}));
      }),
    ])
      .then(([serviceData, patientsData, nursesData]) => {
        if (!mounted) return;

        const servicePayload = serviceData?.data;
        const list = Array.isArray(servicePayload)
          ? servicePayload
          : Array.isArray(servicePayload?.items)
          ? servicePayload.items
          : [];
        setItems(list);

        const patients = Array.isArray(patientsData?.data) ? patientsData.data : [];
        const nurses = Array.isArray(nursesData?.data) ? nursesData.data : [];
        setPatientsCount(patients.length);
        setNursesCount(nurses.length);
      })
      .catch(() => {})
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const pending = items.filter((i) => i.status === "pending").length;
  const inProgress = items.filter((i) => i.status === "in_progress").length;
  const completed = items.filter((i) => i.status === "completed").length;
  const recentItems = items.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resumen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Bienvenido de vuelta. Aquí está el estado actual.
          </p>
        </div>
        <Button asChild size="sm" className="gap-1.5">
          <Link href="/dashboard/solicitudes">
            <Plus className="h-4 w-4" />
            Nueva solicitud
          </Link>
        </Button>
      </div>

      {/* Stats */}
      {loading ? (
        <LoadingSkeleton variant="stat" rows={6} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
          <StatCard
            title="Total solicitudes"
            value={items.length}
            icon={ClipboardList}
            variant="primary"
            description="Acumulado total"
          />
          <StatCard
            title="Total pacientes"
            value={patientsCount}
            icon={UserRound}
            variant="default"
            description="Pacientes registrados"
          />
          <StatCard
            title="Total enfermeros"
            value={nursesCount}
            icon={Users}
            variant="default"
            description="Equipo activo"
          />
          <StatCard
            title="Pendientes"
            value={pending}
            icon={TrendingUp}
            variant="warning"
            description="Requieren atención"
          />
          <StatCard
            title="En curso"
            value={inProgress}
            icon={Clock}
            variant="default"
            description="Servicios activos"
          />
          <StatCard
            title="Completados"
            value={completed}
            icon={CreditCard}
            variant="success"
            description="Servicios finalizados"
          />
        </div>
      )}

      {/* Recent service requests */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Solicitudes recientes</h2>
          <Button asChild variant="ghost" size="sm" className="text-xs text-primary hover:text-primary">
            <Link href="/dashboard/solicitudes">Ver todas</Link>
          </Button>
        </div>

        {loading ? (
          <LoadingSkeleton variant="list" rows={4} />
        ) : recentItems.length ? (
          <div className="grid gap-3">
            {recentItems.map((item) => (
              <ServiceCard key={item._id ?? item.id} service={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="Sin solicitudes aún"
            description="Las solicitudes de servicio aparecerán aquí una vez que se creen."
            action={
              <Button asChild size="sm">
                <Link href="/dashboard/solicitudes">
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Crear solicitud
                </Link>
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

