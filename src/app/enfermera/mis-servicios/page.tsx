"use client";
import React, { useEffect, useState, useCallback } from "react";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ClipboardList, Loader2, CheckSquare2, Filter } from "lucide-react";

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Todos" },
  { value: "assigned", label: "Asignado" },
  { value: "in_progress", label: "En curso" },
  { value: "completed", label: "Completado" },
];

export default function MisServiciosPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    fetch(`/api/nurses/me/service-requests${params}`, { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return { data: [] }; }
        return r.json();
      })
      .then((d) => setItems(d?.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function markInProgress(id: string) {
    setSaving(true);
    await fetch(`/api/nurses/me/service-requests/${id}/status`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ status: "in_progress" }),
    }).catch(() => {});
    setSaving(false);
    load();
  }

  async function toggleChecklist(serviceId: string, itemId: string, checked: boolean) {
    setSaving(true);
    await fetch(`/api/nurses/me/service-requests/${serviceId}/checklist`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ itemId, completed: checked }),
    }).catch(() => {});
    setSaving(false);
    // Optimistically update
    setSelected((prev: any) => prev ? {
      ...prev,
      checklistItems: prev.checklistItems?.map((c: any) => c._id === itemId || c.id === itemId ? { ...c, completed: checked } : c),
    } : null);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mis servicios</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Servicios que tienes asignados</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTER_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Sin servicios" description="No hay servicios con este filtro." />
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <Card key={item._id ?? item.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-start gap-4 justify-between">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{item.patientName ?? "Paciente"}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {new Date(item.scheduledDate).toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" })}
                    {" · "}
                    {item.shift === "nocturno" ? "🌙 Nocturno" : "☀️ Diurno"}
                  </p>
                  {item.checklistItems?.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {item.checklistItems.filter((c: any) => c.completed).length}/{item.checklistItems.length} tareas completadas
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <StatusBadge status={item.status} />
                  <div className="flex gap-1.5">
                    {item.status === "assigned" && (
                      <Button size="sm" variant="outline" disabled={saving} onClick={() => markInProgress(item._id ?? item.id)}>
                        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Iniciar"}
                      </Button>
                    )}
                    {(item.checklistItems?.length > 0 || item.status === "in_progress") && (
                      <Button size="sm" variant="ghost" onClick={() => setSelected(item)}>
                        <CheckSquare2 className="h-3.5 w-3.5 mr-1" />
                        Checklist
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Checklist Dialog */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Checklist — {selected?.patientName ?? "Servicio"}</DialogTitle>
          </DialogHeader>
          {selected?.checklistItems?.length > 0 ? (
            <ul className="space-y-3 py-2">
              {selected.checklistItems.map((c: any) => (
                <li key={c._id ?? c.id} className="flex items-center gap-3">
                  <Checkbox
                    id={c._id ?? c.id}
                    checked={!!c.completed}
                    disabled={saving}
                    onCheckedChange={(v) => toggleChecklist(selected._id ?? selected.id, c._id ?? c.id, !!v)}
                  />
                  <Label htmlFor={c._id ?? c.id} className="text-sm cursor-pointer">{c.title ?? c.name ?? "Tarea"}</Label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">Este servicio no tiene checklist.</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
