"use client";
import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText } from "lucide-react";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/audit-logs", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return { data: [] }; }
        return r.json();
      })
      .then((d) => setLogs(d?.data?.items ?? d?.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit logs</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Registro de actividad del sistema</p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : logs.length === 0 ? (
        <EmptyState icon={FileText} title="Sin registros" description="No hay actividad registrada todavía." />
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log._id ?? log.id} className="border-border/50">
              <CardContent className="p-3 flex items-start gap-3 justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{log.action ?? "Acción"}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {log.actorEmail ?? log.userId} · {log.tenantName ?? "global"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Badge variant="outline" className="text-xs">{log.resource ?? "–"}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" }) : ""}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
