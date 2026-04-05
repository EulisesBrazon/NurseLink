"use client";
import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { Building2, Users, ClipboardList, CreditCard, AlertTriangle } from "lucide-react";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

export default function MetricasPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/metrics", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return { data: null }; }
        return r.json();
      })
      .then((d) => setData(d?.data ?? null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Métricas globales</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Estadísticas de toda la plataforma</p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : !data ? (
        <Card>
          <CardContent className="flex items-center gap-3 py-8 justify-center text-muted-foreground">
            <AlertTriangle className="h-5 w-5" />
            <span>No se pudieron cargar las métricas.</span>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard title="Tenants" value={data.totalTenants ?? "–"} icon={Building2} variant="primary" />
            <StatCard title="Usuarios" value={data.totalUsers ?? "–"} icon={Users} />
            <StatCard title="Solicitudes" value={data.totalRequests ?? "–"} icon={ClipboardList} variant="warning" />
            <StatCard title="Pagos aprobados" value={data.totalPaymentsApproved ?? "–"} icon={CreditCard} variant="success" />
          </div>

          {/* By-tenant breakdown */}
          {data.byTenant?.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Actividad por tenant</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {data.byTenant.map((t: any) => (
                    <li key={t.tenantId} className="flex items-center justify-between gap-4 py-3">
                      <p className="text-sm font-medium">{t.tenantName ?? t.tenantId}</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{t.requestCount ?? 0} solicitudes</span>
                        <span>{t.nurseCount ?? 0} enfermeras</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
