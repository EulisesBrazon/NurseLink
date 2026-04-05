"use client";
import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { CalendarClock, Sun, Moon } from "lucide-react";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

// Current week days
function getWeekDays() {
  const today = new Date();
  const day = today.getDay(); // 0=Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((day + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export default function HorarioPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const week = getWeekDays();

  useEffect(() => {
    const start = week[0].toISOString();
    const end = week[6].toISOString();
    fetch(`/api/nurses/me/service-requests?from=${start}&to=${end}`, { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return { data: [] }; }
        return r.json();
      })
      .then((d) => setItems(d?.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const DAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const today = new Date().toDateString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mi horario</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Servicios de la semana actual</p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {week.map((day, i) => {
            const dayItems = items.filter((it) => new Date(it.scheduledDate).toDateString() === day.toDateString());
            const isToday = day.toDateString() === today;
            return (
              <Card key={i} className={isToday ? "border-primary/40 bg-primary/5" : ""}>
                <CardHeader className="pb-2 pt-3 px-3">
                  <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {DAY_NAMES[i]}
                  </CardTitle>
                  <p className={`text-lg font-bold leading-none ${isToday ? "text-primary" : ""}`}>
                    {day.getDate()}
                  </p>
                </CardHeader>
                <CardContent className="px-3 pb-3 space-y-1.5">
                  {dayItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">Libre</p>
                  ) : (
                    dayItems.map((it) => (
                      <div key={it._id ?? it.id} className="rounded-md bg-background border border-border px-2 py-1.5">
                        <p className="text-xs font-medium truncate">{it.patientName ?? "Paciente"}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          {it.shift === "nocturno"
                            ? <Moon className="h-3 w-3 text-indigo-500" />
                            : <Sun className="h-3 w-3 text-amber-500" />}
                          <span className="text-xs text-muted-foreground">
                            {new Date(it.scheduledDate).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && items.length === 0 && (
        <EmptyState icon={CalendarClock} title="Sin servicios esta semana" description="Tu horario está libre por el momento." />
      )}
    </div>
  );
}
