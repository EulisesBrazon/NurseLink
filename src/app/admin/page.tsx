"use client";
import React, { useEffect, useState } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, Users, ClipboardList, TrendingUp, ArrowRight } from "lucide-react";
import Link from "next/link";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

export default function AdminPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/metrics", { headers: authHeaders() }).then((r) => r.json()),
      fetch("/api/admin/tenants?limit=5", { headers: authHeaders() }).then((r) => r.json()),
    ])
      .then(([m, t]) => {
        setMetrics(m?.data ?? null);
        setTenants(t?.data?.items ?? t?.data ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Panel SuperAdmin</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Vista global de la plataforma SGE</p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <>
          {/* Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 stagger">
            <StatCard title="Tenants activos" value={metrics?.totalTenants ?? tenants.length} icon={Building2} variant="primary" />
            <StatCard title="Usuarios totales" value={metrics?.totalUsers ?? "–"} icon={Users} variant="default" />
            <StatCard title="Solicitudes hoy" value={metrics?.requestsToday ?? "–"} icon={ClipboardList} variant="warning" />
            <StatCard title="Ingresos (mes)" value={metrics?.monthlyRevenue ? `$${metrics.monthlyRevenue}` : "–"} icon={TrendingUp} variant="success" />
          </div>

          {/* Tenants recientes */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Tenants recientes</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/admin/tenants" className="gap-1">
                  Ver todos <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {tenants.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No hay tenants registrados.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {tenants.slice(0, 5).map((t) => (
                    <li key={t._id ?? t.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{t.name}</p>
                          {t.domain && <p className="text-xs text-muted-foreground">{t.domain}</p>}
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0">{t.status ?? "activo"}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
