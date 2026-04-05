"use client";
import React, { useEffect, useState } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ClipboardList, Clock, CheckCircle2, CalendarClock, ArrowRight } from "lucide-react";
import Link from "next/link";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

export default function EnfermераPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("Enfermera");

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("userName") : null;
    if (stored) setName(stored);

    fetch("/api/nurses/me/service-requests", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return { data: [] }; }
        return r.json();
      })
      .then((d) => setItems(d?.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toDateString();
  const todayItems = items.filter((i) => new Date(i.scheduledDate).toDateString() === today);
  const pending = items.filter((i) => i.status === "assigned" || i.status === "pending");
  const done = items.filter((i) => i.status === "completed" || i.status === "paid");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Hola, {name} 👋</h1>
        <p className="text-muted-foreground text-sm mt-1">Aquí está el resumen de tus servicios asignados.</p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 stagger">
            <StatCard title="Servicios hoy" value={todayItems.length} icon={CalendarClock} variant="primary" />
            <StatCard title="Pendientes" value={pending.length} icon={Clock} variant="warning" />
            <StatCard title="Completados" value={done.length} icon={CheckCircle2} variant="success" className="col-span-2 sm:col-span-1" />
          </div>

          {/* Próximos servicios */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base">Próximos servicios</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/enfermera/mis-servicios" className="gap-1">
                  Ver todos <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {pending.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No hay servicios pendientes"
                  description="Cuando te asignen un servicio, aparecerá aquí."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {pending.slice(0, 5).map((item) => (
                    <li key={item._id ?? item.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.patientName ?? "Paciente"}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(item.scheduledDate).toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" })}
                          {" · "}
                          {item.shift === "nocturno" ? "🌙 Nocturno" : "☀️ Diurno"}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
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
