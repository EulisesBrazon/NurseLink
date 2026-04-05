"use client";
import React, { useEffect, useState } from "react";
import { ServiceCard } from "@/components/ui/service-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { ClipboardList, Search, ChevronLeft, ChevronRight, Filter, AlertCircle, Plus, CalendarDays, Mail, UserRound, Copy, Check, CalendarClock, List, ChevronDown } from "lucide-react";

type Nurse = { _id?: string; id?: string; userId?: string; name?: string; availability?: any };
type Patient = { _id?: string; id?: string; name?: string; phone?: string };
type Intervention = {
  _id?: string;
  id?: string;
  name?: string;
  upeCount?: number;
  quoteOnly?: boolean;
  priceFromUSD?: number;
};

type ChecklistItem = { _id?: string; id?: string; label?: string; completed?: boolean };

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

function startOfWeek(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(input: Date, days: number) {
  const d = new Date(input);
  d.setDate(d.getDate() + days);
  return d;
}

function getWeekBounds(weekStart: Date) {
  const from = new Date(weekStart);
  from.setHours(0, 0, 0, 0);

  const to = addDays(weekStart, 6);
  to.setHours(23, 59, 59, 999);

  return { from, to };
}

function toDayKey(input: Date) {
  const y = input.getFullYear();
  const m = String(input.getMonth() + 1).padStart(2, "0");
  const d = String(input.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatHour(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function parseDurationMinutes(item: any) {
  const fromLabel = String(item?.durationLabel ?? "");
  const match = fromLabel.match(/(\d+)/);
  if (match) {
    const mins = Number(match[1]);
    if (!Number.isNaN(mins) && mins > 0) return mins;
  }
  return 60;
}

function startOfMonth(input: Date) {
  const d = new Date(input);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildMonthCalendarGrid(monthDate: Date) {
  const monthStart = startOfMonth(monthDate);
  const gridStart = startOfWeek(monthStart);
  return Array.from({ length: 42 }).map((_, idx) => addDays(gridStart, idx));
}

export default function SolicitudesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "agenda">("list");
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [filterNurse, setFilterNurse] = useState("");
  const [query, setQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [selectedNurse, setSelectedNurse] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTargetId, setAssignTargetId] = useState("");
  const [assignSearch, setAssignSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<"existing" | "new">("existing");
  const [patientId, setPatientId] = useState("");
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [newPatientAddress, setNewPatientAddress] = useState("");
  const [newInterventionId, setNewInterventionId] = useState("");
  const [newShift, setNewShift] = useState<"diurno" | "nocturno">("diurno");
  const [newScheduledDate, setNewScheduledDate] = useState("");
  const [newAssignedNurseId, setNewAssignedNurseId] = useState("");
  const [creatingRequest, setCreatingRequest] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailItem, setDetailItem] = useState<any | null>(null);
  const [checklistSaving, setChecklistSaving] = useState(false);
  const [copiedReferenceCode, setCopiedReferenceCode] = useState("");
  const [agendaWeekStart, setAgendaWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [agendaNurseId, setAgendaNurseId] = useState("");
  const [agendaLoading, setAgendaLoading] = useState(false);
  const [agendaItems, setAgendaItems] = useState<any[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => startOfMonth(new Date()));
  const calendarRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (viewMode !== "list") return;

    let mounted = true;
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: "10" });
    if (statusFilter) qs.set("status", statusFilter);
    if (query) qs.set("q", query);
    if (fromDate) qs.set("fromDate", fromDate);
    if (toDate) qs.set("toDate", toDate);
    if (shiftFilter) qs.set("shift", shiftFilter);
    if (filterNurse) qs.set("nurseId", filterNurse);

    fetch(`/api/service-requests?${qs}`, { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return null; }
        return r.json();
      })
      .then((data) => {
        if (!mounted || !data) return;
        const p = data?.data ?? {};
        const list = Array.isArray(p) ? p : Array.isArray(p?.items) ? p.items : [];
        setItems(list);
        setTotalPages(p?.totalPages ?? 1);
      })
      .catch(() => {
        if (mounted) setError("No se pudieron cargar las solicitudes.");
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [viewMode, page, statusFilter, query, fromDate, toDate, shiftFilter, filterNurse, reloadKey]);

  useEffect(() => {
    Promise.all([
      fetch("/api/nurses", { headers: authHeaders() }).then((r) => r.json().catch(() => ({}))),
      fetch("/api/patients", { headers: authHeaders() }).then((r) => r.json().catch(() => ({}))),
      fetch("/api/interventions", { headers: authHeaders() }).then((r) => r.json().catch(() => ({}))),
    ])
      .then(([nursesData, patientsData, interventionsData]) => {
        setNurses(Array.isArray(nursesData?.data) ? nursesData.data : []);
        setPatients(Array.isArray(patientsData?.data) ? patientsData.data : []);
        setInterventions(Array.isArray(interventionsData?.data) ? interventionsData.data : []);
      })
      .catch(() => {
        setError("No se pudieron cargar datos auxiliares para crear solicitudes.");
      });
  }, []);

  useEffect(() => {
    if (agendaNurseId) return;
    const first = nurses.find((n) => String(n._id ?? n.id ?? ""));
    if (first) setAgendaNurseId(String(first._id ?? first.id ?? ""));
  }, [nurses, agendaNurseId]);

  useEffect(() => {
    if (viewMode !== "agenda" || !agendaNurseId) {
      setAgendaItems([]);
      return;
    }

    let mounted = true;
    const { from, to } = getWeekBounds(agendaWeekStart);
    const qs = new URLSearchParams({
      page: "1",
      limit: "200",
      nurseId: agendaNurseId,
      fromDate: from.toISOString(),
      toDate: to.toISOString(),
      sort_by: "scheduledDate",
      sort_dir: "asc",
    });

    if (shiftFilter) qs.set("shift", shiftFilter);
    if (statusFilter) qs.set("status", statusFilter);

    setAgendaLoading(true);
    fetch(`/api/service-requests?${qs.toString()}`, { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!mounted || !data) return;
        const p = data?.data ?? {};
        const list = Array.isArray(p) ? p : Array.isArray(p?.items) ? p.items : [];
        setAgendaItems(list);
      })
      .catch(() => {
        if (mounted) setError("No se pudo cargar la agenda semanal.");
      })
      .finally(() => {
        if (mounted) setAgendaLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [viewMode, agendaNurseId, agendaWeekStart, shiftFilter, statusFilter, reloadKey]);

  useEffect(() => {
    if (!calendarOpen) return;

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!calendarRef.current?.contains(target)) {
        setCalendarOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCalendarOpen(false);
    };

    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [calendarOpen]);

  async function handleCreateRequest() {
    setError(null);

    if (!newInterventionId) {
      setError("Selecciona un servicio para crear la solicitud.");
      return;
    }
    if (!newScheduledDate) {
      setError("Selecciona la fecha y hora de la solicitud.");
      return;
    }

    setCreatingRequest(true);
    try {
      let resolvedPatientId = patientId;

      if (createMode === "new") {
        if (!newPatientName.trim()) {
          throw new Error("Indica el nombre del paciente nuevo.");
        }
        const patientRes = await fetch("/api/patients", {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ name: newPatientName, phone: newPatientPhone, address: newPatientAddress }),
        });
        const patientData = await patientRes.json().catch(() => ({}));
        if (!patientRes.ok) throw new Error(patientData?.error ?? "No se pudo crear el paciente.");

        const createdPatient = patientData?.data ?? {};
        resolvedPatientId = String(createdPatient?._id ?? createdPatient?.id ?? "");
        if (!resolvedPatientId) throw new Error("No se pudo obtener el id del paciente creado.");

        setPatients((prev) => [createdPatient, ...prev]);
      } else if (!resolvedPatientId) {
        throw new Error("Selecciona un paciente existente o crea uno nuevo.");
      }

      const tenantId = typeof window !== "undefined" ? localStorage.getItem("tenantId") : null;
      if (!tenantId) throw new Error("No se encontró el tenant del usuario en sesión.");

      const createRes = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          patientId: resolvedPatientId,
          interventionId: newInterventionId,
          shift: newShift,
          scheduledDate: newScheduledDate,
        }),
      });

      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) throw new Error(createData?.error ?? "No se pudo crear la solicitud.");

      const requestId = String(createData?.data?.id ?? createData?.id ?? "");

      if (requestId && newAssignedNurseId) {
        const assignRes = await fetch(`/api/service-requests/${requestId}`, {
          method: "PUT",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ action: "assign", nurseId: newAssignedNurseId }),
        });
        const assignData = await assignRes.json().catch(() => ({}));
        if (!assignRes.ok) throw new Error(assignData?.error ?? "Solicitud creada, pero falló la asignación de enfermera.");
      }

      setCreateOpen(false);
      setPatientId("");
      setNewPatientName("");
      setNewPatientPhone("");
      setNewPatientAddress("");
      setNewInterventionId("");
      setNewShift("diurno");
      setNewScheduledDate("");
      setNewAssignedNurseId("");
      setPage(1);
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo crear la solicitud.");
    } finally {
      setCreatingRequest(false);
    }
  }

  async function handleAssign(serviceId: string) {
    if (!selectedNurse) {
      setError("Selecciona una enfermera antes de asignar.");
      return;
    }

    setAssigningId(serviceId);
    setError(null);
    try {
      const res = await fetch(`/api/service-requests/${serviceId}`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign", nurseId: selectedNurse }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo asignar la enfermera.");
      setItems((s) => s.map((x) => (String(x._id ?? x.id) === serviceId ? data?.data ?? x : x)));
      setDetailItem((prev: any) => {
        if (!prev) return prev;
        return String(prev._id ?? prev.id) === serviceId ? data?.data ?? prev : prev;
      });
    } catch (err: any) {
      setError(err?.message ?? "No se pudo asignar la enfermera.");
    } finally {
      setAssigningId(null);
    }
  }

  function openAssignDialog(serviceId: string) {
    setAssignTargetId(serviceId);
    setSelectedNurse("");
    setAssignSearch("");
    setAssignOpen(true);
  }

  async function submitAssignFromDialog() {
    if (!assignTargetId) return;
    await handleAssign(assignTargetId);
    if (selectedNurse) {
      setAssignOpen(false);
      setAssignTargetId("");
      setSelectedNurse("");
      setReloadKey((k) => k + 1);
    }
  }

  async function openDetails(serviceId: string) {
    setDetailOpen(true);
    setDetailLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/service-requests/${serviceId}`, { headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudieron cargar los detalles.");
      setDetailItem(data?.data ?? null);
    } catch (err: any) {
      setError(err?.message ?? "No se pudieron cargar los detalles de la solicitud.");
      setDetailItem(null);
    } finally {
      setDetailLoading(false);
    }
  }

  async function toggleChecklist(itemId: string, completed: boolean) {
    if (!detailItem?._id && !detailItem?.id) return;
    const serviceId = String(detailItem?._id ?? detailItem?.id);
    setChecklistSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/service-requests/${serviceId}`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "checklist",
          items: [{ itemId, completed }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar el checklist.");

      const updated = data?.data ?? null;
      setDetailItem(updated);
      setItems((prev) =>
        prev.map((x) => (String(x._id ?? x.id) === String(updated?._id ?? updated?.id) ? updated : x))
      );
    } catch (err: any) {
      setError(err?.message ?? "No se pudo actualizar el checklist.");
    } finally {
      setChecklistSaving(false);
    }
  }

  async function handleChangeStatus(serviceId: string, status: string) {
    setError(null);
    try {
      const res = await fetch(`/api/service-requests/${serviceId}`, {
        method: "PUT",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar el estado.");
      setItems((s) => s.map((x) => (String(x._id ?? x.id) === serviceId ? data?.data ?? x : x)));
      setDetailItem((prev: any) => {
        if (!prev) return prev;
        return String(prev._id ?? prev.id) === serviceId ? data?.data ?? prev : prev;
      });
    } catch (err: any) {
      setError(err?.message ?? "No se pudo actualizar el estado.");
    }
  }

  async function handleCopyReferenceCode(referenceCode: string) {
    if (!referenceCode) return;
    try {
      await navigator.clipboard.writeText(referenceCode);
      setCopiedReferenceCode(referenceCode);
      window.setTimeout(() => {
        setCopiedReferenceCode((prev) => (prev === referenceCode ? "" : prev));
      }, 1500);
    } catch {
      setError("No se pudo copiar el código de referencia.");
    }
  }

  const activeFilters = [statusFilter, shiftFilter, filterNurse, query, fromDate, toDate].filter(Boolean).length;
  const filteredNurses = nurses.filter((n) => {
    const text = `${n.name ?? ""} ${n.userId ?? ""}`.toLowerCase();
    return text.includes(assignSearch.toLowerCase());
  });
  const agendaWeekDays = React.useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => addDays(agendaWeekStart, idx));
  }, [agendaWeekStart]);

  const weekLabel = React.useMemo(() => {
    const start = agendaWeekDays[0];
    const end = agendaWeekDays[6];
    if (!start || !end) return "";
    return `${start.toLocaleDateString("es-VE", { day: "2-digit", month: "short" })} - ${end.toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric" })}`;
  }, [agendaWeekDays]);

  const agendaHours = React.useMemo(() => Array.from({ length: 16 }).map((_, i) => i + 6), []);
  const selectedWeekEnd = React.useMemo(() => addDays(agendaWeekStart, 6), [agendaWeekStart]);
  const monthGridDays = React.useMemo(() => buildMonthCalendarGrid(calendarMonth), [calendarMonth]);
  const calendarWeekDays = React.useMemo(() => ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"], []);

  const agendaSlots = React.useMemo(() => {
    const starts = new Map<string, any[]>();
    const busy = new Set<string>();
    const countByDay = new Map<string, number>();

    for (const item of agendaItems) {
      const rawDate = item?.scheduledDate;
      if (!rawDate) continue;
      const start = new Date(rawDate);
      if (Number.isNaN(start.getTime())) continue;

      const dayKey = toDayKey(start);
      countByDay.set(dayKey, (countByDay.get(dayKey) ?? 0) + 1);

      const startKey = `${dayKey}-${start.getHours()}`;
      const startList = starts.get(startKey) ?? [];
      startList.push(item);
      starts.set(startKey, startList);

      const duration = parseDurationMinutes(item);
      const end = new Date(start.getTime() + duration * 60 * 1000);
      const fromHour = Math.max(0, start.getHours());
      const toHour = Math.min(23, Math.max(fromHour, Math.ceil(end.getHours() + end.getMinutes() / 60)));

      for (let h = fromHour; h <= toHour; h += 1) {
        busy.add(`${dayKey}-${h}`);
      }
    }

    return { starts, busy, countByDay };
  }, [agendaItems]);

  const selectedAgendaNurse = nurses.find((n) => String(n._id ?? n.id ?? "") === agendaNurseId);

  function handlePickCalendarDay(day: Date) {
    setAgendaWeekStart(startOfWeek(day));
    setCalendarOpen(false);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Solicitudes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestión de servicios de enfermería</p>
        </div>
        <div className="flex items-center gap-2">
          {activeFilters > 0 && (
            <Badge variant="secondary" className="gap-1.5">
              <Filter className="h-3 w-3" />
              {activeFilters} filtro{activeFilters > 1 ? "s" : ""} activo{activeFilters > 1 ? "s" : ""}
            </Badge>
          )}

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" />
                Nueva solicitud
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Crear nueva solicitud</DialogTitle>
                <DialogDescription>
                  Puedes seleccionar un paciente existente o registrarlo en el momento.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={createMode === "existing" ? "default" : "outline"}
                    onClick={() => setCreateMode("existing")}
                  >
                    Paciente existente
                  </Button>
                  <Button
                    type="button"
                    variant={createMode === "new" ? "default" : "outline"}
                    onClick={() => setCreateMode("new")}
                  >
                    Registrar paciente nuevo
                  </Button>
                </div>

                {createMode === "existing" ? (
                  <div className="space-y-1.5">
                    <Label>Paciente</Label>
                    <Select value={patientId || "none"} onValueChange={(v) => setPatientId(v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un paciente" />
                      </SelectTrigger>
                      <SelectContent searchable searchPlaceholder="Buscar por nombre o teléfono">
                        <SelectItem value="none">Seleccionar...</SelectItem>
                        {patients.map((p) => (
                          <SelectItem
                            key={String(p._id ?? p.id)}
                            value={String(p._id ?? p.id)}
                            searchText={`${p.name ?? ""} ${p.phone ?? ""}`}
                          >
                            {p.name ?? "Paciente"} {p.phone ? `(${p.phone})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Nombre del paciente</Label>
                      <Input value={newPatientName} onChange={(e) => setNewPatientName(e.target.value)} placeholder="Nombre completo" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Teléfono</Label>
                      <Input value={newPatientPhone} onChange={(e) => setNewPatientPhone(e.target.value)} placeholder="+58 412 000 0000" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Dirección</Label>
                      <Input value={newPatientAddress} onChange={(e) => setNewPatientAddress(e.target.value)} placeholder="Urb./Sector" />
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Servicio</Label>
                    <Select value={newInterventionId || "none"} onValueChange={(v) => setNewInterventionId(v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un servicio" />
                      </SelectTrigger>
                      <SelectContent searchable searchPlaceholder="Buscar servicio">
                        <SelectItem value="none">Seleccionar...</SelectItem>
                        {interventions.map((i) => {
                          const id = String(i._id ?? i.id ?? "");
                          const label = i.quoteOnly
                            ? `${i.name ?? "Servicio"} · Solicitar cotización`
                            : `${i.name ?? "Servicio"} · $${Number(i.priceFromUSD ?? 0).toFixed(0)}`;
                          return (
                            <SelectItem key={id} value={id} searchText={`${i.name ?? ""} ${label}`}>
                              {label}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Turno</Label>
                    <Select value={newShift} onValueChange={(v) => setNewShift(v as "diurno" | "nocturno") }>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona turno" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="diurno">Diurno</SelectItem>
                        <SelectItem value="nocturno">Nocturno</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Fecha y hora</Label>
                    <Input
                      type="datetime-local"
                      value={newScheduledDate}
                      onChange={(e) => setNewScheduledDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Asignar enfermera (opcional)</Label>
                    <Select value={newAssignedNurseId || "none"} onValueChange={(v) => setNewAssignedNurseId(v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sin asignar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin asignar</SelectItem>
                        {nurses.map((n) => (
                          <SelectItem key={String(n._id ?? n.id)} value={String(n._id ?? n.userId ?? n.id)}>
                            {n.name ?? String(n.userId ?? n._id ?? n.id)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={creatingRequest}>
                    Cancelar
                  </Button>
                  <Button type="button" onClick={handleCreateRequest} disabled={creatingRequest}>
                    {creatingRequest ? "Creando..." : "Crear solicitud"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={viewMode === "list" ? "default" : "outline"}
          className="gap-1.5"
          onClick={() => setViewMode("list")}
        >
          <List className="h-4 w-4" />
          Lista
        </Button>
        <Button
          type="button"
          size="sm"
          variant={viewMode === "agenda" ? "default" : "outline"}
          className="gap-1.5"
          onClick={() => setViewMode("agenda")}
        >
          <CalendarClock className="h-4 w-4" />
          Agenda semanal
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Asignar enfermera</DialogTitle>
            <DialogDescription>Busca rápidamente y asigna la profesional para esta solicitud.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o usuario..."
                value={assignSearch}
                onChange={(e) => setAssignSearch(e.target.value)}
                className="pl-8"
              />
            </div>

            <div className="max-h-64 overflow-auto rounded-md border">
              <div className="p-1.5 space-y-1">
                {filteredNurses.map((n) => {
                  const value = String(n._id ?? n.userId ?? n.id ?? "");
                  const selected = selectedNurse === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setSelectedNurse(value)}
                      className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${selected ? "bg-primary/15 text-primary" : "hover:bg-muted"}`}
                    >
                      <p className="font-medium">{n.name ?? value}</p>
                      <p className="text-xs text-muted-foreground">{String(n.userId ?? n.id ?? "")}</p>
                    </button>
                  );
                })}

                {filteredNurses.length === 0 && (
                  <p className="px-2 py-3 text-sm text-muted-foreground">Sin coincidencias.</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={submitAssignFromDialog} disabled={!selectedNurse || assigningId === assignTargetId}>
                {assigningId === assignTargetId ? "Asignando..." : "Asignar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalle de solicitud</DialogTitle>
            <DialogDescription>Información completa, estado y checklist de tareas.</DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <LoadingSkeleton variant="list" rows={3} />
          ) : detailItem ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Paciente</p>
                  <p className="font-medium mt-0.5">{detailItem.patientName ?? detailItem.patientId ?? "Sin paciente"}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Estado actual</p>
                  <StatusBadge status={(detailItem.status ?? "pending") as any} className="mt-1" />
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Servicio</p>
                  <p className="font-medium mt-0.5">{detailItem.interventionName ?? detailItem.interventionId ?? "Sin servicio"}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Fecha y turno</p>
                  <p className="font-medium mt-0.5">
                    {detailItem.scheduledDate
                      ? new Date(detailItem.scheduledDate).toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" })
                      : "Sin fecha"}
                    {detailItem.shift ? ` · ${detailItem.shift}` : ""}
                  </p>
                </div>
                <div className="rounded-lg border p-3 sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Código de referencia</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {detailItem.referenceCode ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1.5 rounded-full px-2.5 font-mono text-xs tracking-wider"
                        onClick={() => handleCopyReferenceCode(String(detailItem.referenceCode))}
                        aria-label="Copiar código de referencia"
                      >
                        <span>{String(detailItem.referenceCode)}</span>
                        {copiedReferenceCode === String(detailItem.referenceCode) ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    ) : (
                      <Badge variant="outline" className="font-mono tracking-wider">Sin código</Badge>
                    )}
                  </div>
                </div>
                <div className="rounded-lg border p-3 sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Enfermera asignada</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                      <UserRound className="h-3.5 w-3.5 text-muted-foreground" />
                      {detailItem.nurseName || "Sin asignar"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      {detailItem.nurseEmail || "Sin correo"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Fees aplicados</h3>
                    <span className="text-xs text-muted-foreground">
                      {(detailItem.appliedFees ?? []).length} fee(s)
                    </span>
                  </div>
                  {(detailItem.appliedFees ?? []).length ? (
                    <div className="space-y-1.5 text-sm">
                      {(detailItem.appliedFees ?? []).map((fee: any, idx: number) => (
                        <div key={String(fee.feeId ?? idx)} className="flex items-center justify-between">
                          <span>{fee.name} {fee.type === "percent" ? `(${fee.value}%)` : "(fijo)"}</span>
                          <span className="font-medium">${Number(fee.amountUSD ?? 0).toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between border-t pt-2">
                        <span className="text-muted-foreground">Total fees</span>
                        <span className="font-semibold">${Number(detailItem.feesTotalUSD ?? 0).toFixed(2)}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No hay fees configurados para este tenant.</p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Checklist de tareas</h3>
                  <span className="text-xs text-muted-foreground">
                    {(detailItem.checklistItems ?? []).filter((c: ChecklistItem) => c.completed).length}/
                    {(detailItem.checklistItems ?? []).length}
                  </span>
                </div>

                {(detailItem.checklistItems ?? []).length ? (
                  <div className="rounded-lg border p-3 space-y-2">
                    {(detailItem.checklistItems as ChecklistItem[]).map((task) => {
                      const taskId = String(task._id ?? task.id ?? "");
                      return (
                        <label key={taskId} className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={Boolean(task.completed)}
                            disabled={checklistSaving}
                            onCheckedChange={(v) => toggleChecklist(taskId, v === true)}
                          />
                          <span className={task.completed ? "line-through text-muted-foreground" : ""}>{task.label ?? "Tarea"}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Esta solicitud no tiene tareas registradas.</p>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                {detailItem.status !== "in_progress" && detailItem.status !== "completed" && (
                  <Button variant="outline" size="sm" onClick={() => handleChangeStatus(String(detailItem._id ?? detailItem.id), "in_progress")}>
                    Marcar en progreso
                  </Button>
                )}
                {detailItem.status !== "completed" && (
                  <Button variant="outline" size="sm" onClick={() => handleChangeStatus(String(detailItem._id ?? detailItem.id), "completed")}>
                    Marcar completado
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No hay datos para mostrar.</p>
          )}
        </DialogContent>
      </Dialog>

      {viewMode === "list" ? (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-40">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar paciente..."
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                className="h-10 rounded-xl border-border/70 bg-background/90 pl-8 text-sm shadow-xs"
              />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-10 w-36 rounded-xl border-border/70 bg-background/90 text-sm shadow-xs">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="pending">Pendiente</SelectItem>
                <SelectItem value="assigned">Asignado</SelectItem>
                <SelectItem value="in_progress">En curso</SelectItem>
                <SelectItem value="completed">Completado</SelectItem>
                <SelectItem value="paid">Pagado</SelectItem>
                <SelectItem value="rejected">Rechazado</SelectItem>
              </SelectContent>
            </Select>
            <Select value={shiftFilter || "all"} onValueChange={(v) => { setShiftFilter(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-10 w-32 rounded-xl border-border/70 bg-background/90 text-sm shadow-xs">
                <SelectValue placeholder="Turno" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los turnos</SelectItem>
                <SelectItem value="diurno">Diurno</SelectItem>
                <SelectItem value="nocturno">Nocturno</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex min-w-0 flex-1 flex-wrap gap-2">
              <div className="relative min-w-42.5 flex-1">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <span className="pointer-events-none absolute left-8 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Desde</span>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
                  className="h-10 w-full rounded-xl border-border/70 bg-background/90 pl-20 text-sm shadow-xs"
                />
              </div>

              <div className="relative min-w-42.5 flex-1">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <span className="pointer-events-none absolute left-8 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Hasta</span>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => { setToDate(e.target.value); setPage(1); }}
                  className="h-10 w-full rounded-xl border-border/70 bg-background/90 pl-20 text-sm shadow-xs"
                />
              </div>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <LoadingSkeleton variant="list" rows={5} />
          ) : items.length ? (
            <div className="space-y-3">
              {items.map((it) => {
                const id = String(it._id ?? it.id);
                const referenceCode = String(it.referenceCode ?? "").trim();
                return (
                  <ServiceCard
                    key={id}
                    service={it}
                    onView={() => openDetails(id)}
                    onAssign={it.status === "pending" ? () => openAssignDialog(id) : undefined}
                    footer={
                      <div className="flex flex-wrap items-center gap-2">
                        {referenceCode ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">Código:</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1.5 rounded-full px-2.5 font-mono text-xs tracking-wider"
                              onClick={() => handleCopyReferenceCode(referenceCode)}
                              aria-label="Copiar código de referencia"
                            >
                              <span>{referenceCode}</span>
                              {copiedReferenceCode === referenceCode ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Sin código de referencia</span>
                        )}

                        <div className="ml-auto flex gap-1.5">
                          {it.status !== "in_progress" && it.status !== "completed" && (
                            <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => handleChangeStatus(id, "in_progress")}>
                              En progreso
                            </Button>
                          )}
                          {it.status !== "completed" && (
                            <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => handleChangeStatus(id, "completed")}>
                              Completado
                            </Button>
                          )}
                          {it.status !== "rejected" && (
                            <Button variant="ghost" size="sm" className="h-7 px-2.5 text-xs text-destructive hover:text-destructive" onClick={() => handleChangeStatus(id, "rejected")}>
                              Rechazar
                            </Button>
                          )}
                        </div>
                      </div>
                    }
                  />
                );
              })}

              {/* Pagination */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm text-muted-foreground">
                  Página {page} de {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="h-8 w-8 p-0">
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="h-8 w-8 p-0">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="Sin resultados"
              description="No se encontraron solicitudes con los filtros seleccionados."
              action={
                activeFilters > 0 ? (
                  <Button variant="outline" size="sm" onClick={() => { setStatusFilter(""); setShiftFilter(""); setFilterNurse(""); setQuery(""); setFromDate(""); setToDate(""); }}>
                    Limpiar filtros
                  </Button>
                ) : undefined
              }
            />
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-border/70 bg-background/50 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-56 flex-1">
                <Select value={agendaNurseId || "none"} onValueChange={(v) => setAgendaNurseId(v === "none" ? "" : v)}>
                  <SelectTrigger className="h-10 rounded-xl border-border/70 bg-background/90 text-sm shadow-xs">
                    <SelectValue placeholder="Selecciona enfermera" />
                  </SelectTrigger>
                  <SelectContent>
                    {nurses.length === 0 ? (
                      <SelectItem value="none" disabled>Sin enfermeras</SelectItem>
                    ) : null}
                    {nurses.map((n) => {
                      const id = String(n._id ?? n.id ?? "");
                      return (
                        <SelectItem key={id} value={id}>{n.name ?? id}</SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setAgendaWeekStart((prev) => addDays(prev, -7))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="relative" ref={calendarRef}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => {
                      setCalendarMonth(startOfMonth(agendaWeekStart));
                      setCalendarOpen((prev) => !prev);
                    }}
                  >
                    Esta semana
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>

                  {calendarOpen ? (
                    <div className="absolute right-0 top-11 z-40 w-72 rounded-xl border border-border/80 bg-popover p-3 shadow-lg">
                      <div className="mb-2 flex items-center justify-between">
                        <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setCalendarMonth((prev) => addDays(startOfMonth(prev), -1))}>
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <p className="text-sm font-semibold capitalize">
                          {calendarMonth.toLocaleDateString("es-VE", { month: "long", year: "numeric" })}
                        </p>
                        <Button type="button" size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setCalendarMonth((prev) => addDays(new Date(prev.getFullYear(), prev.getMonth() + 1, 1), 0))}>
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
                        {calendarWeekDays.map((day) => (
                          <span key={day} className="py-1">{day}</span>
                        ))}
                      </div>

                      <div className="mt-1 grid grid-cols-7 gap-1">
                        {monthGridDays.map((day) => {
                          const inMonth = day.getMonth() === calendarMonth.getMonth();
                          const inSelectedWeek = day >= agendaWeekStart && day <= selectedWeekEnd;
                          const today = isSameDay(day, new Date());
                          return (
                            <button
                              key={toDayKey(day)}
                              type="button"
                              onClick={() => handlePickCalendarDay(day)}
                              className={`h-8 rounded-md text-xs transition ${inSelectedWeek ? "bg-primary/15 text-primary" : "hover:bg-muted"} ${inMonth ? "text-foreground" : "text-muted-foreground/50"} ${today ? "ring-1 ring-primary/50" : ""}`}
                            >
                              {day.getDate()}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2 flex items-center justify-between border-t pt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs"
                          onClick={() => {
                            const now = new Date();
                            setCalendarMonth(startOfMonth(now));
                            setAgendaWeekStart(startOfWeek(now));
                            setCalendarOpen(false);
                          }}
                        >
                          Ir a hoy
                        </Button>
                        <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setCalendarOpen(false)}>
                          Cerrar
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => setAgendaWeekStart((prev) => addDays(prev, 7))}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <p className="mt-2 text-xs text-muted-foreground">
              Semana: <span className="font-medium text-foreground">{weekLabel}</span>
              {selectedAgendaNurse ? ` · Enfermera: ${selectedAgendaNurse.name ?? ""}` : ""}
            </p>
          </div>

          {!agendaNurseId ? (
            <EmptyState
              icon={CalendarClock}
              title="Selecciona una enfermera"
              description="Elige una enfermera para ver su agenda semanal y disponibilidad por hora."
            />
          ) : agendaLoading ? (
            <LoadingSkeleton variant="list" rows={6} />
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Disponibilidad estimada por hora: verde = libre, ámbar = ocupado.
              </p>

              <div className="overflow-x-auto rounded-xl border border-border/70 bg-background/50">
                <div className="min-w-245">
                  <div className="grid" style={{ gridTemplateColumns: "80px repeat(7, minmax(128px, 1fr))" }}>
                    <div className="sticky left-0 z-30 border-b border-r bg-background p-2 text-xs font-medium text-muted-foreground">Hora</div>
                    {agendaWeekDays.map((day) => {
                      const dayKey = toDayKey(day);
                      const dayCount = agendaSlots.countByDay.get(dayKey) ?? 0;
                      return (
                        <div key={dayKey} className="border-b border-l p-2">
                          <p className="text-xs text-muted-foreground">{day.toLocaleDateString("es-VE", { weekday: "short" })}</p>
                          <p className="text-sm font-semibold">{day.toLocaleDateString("es-VE", { day: "2-digit", month: "short" })}</p>
                          <p className="text-[11px] text-muted-foreground">{dayCount} solicitud(es)</p>
                        </div>
                      );
                    })}

                    {agendaHours.map((hour) => (
                      <React.Fragment key={hour}>
                        <div className="sticky left-0 z-20 border-b border-r bg-background p-2 text-xs text-muted-foreground">{formatHour(hour)}</div>
                        {agendaWeekDays.map((day) => {
                          const dayKey = toDayKey(day);
                          const slotKey = `${dayKey}-${hour}`;
                          const starts = agendaSlots.starts.get(slotKey) ?? [];
                          const busy = agendaSlots.busy.has(slotKey);

                          return (
                            <div
                              key={slotKey}
                              className={`min-h-16 border-b border-l p-1.5 ${busy ? "bg-amber-500/10" : "bg-emerald-500/5"}`}
                            >
                              {starts.map((event: any, idx: number) => {
                                const eventId = String(event?._id ?? event?.id ?? `${slotKey}-${idx}`);
                                const eventTime = event?.scheduledDate
                                  ? new Date(event.scheduledDate).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" })
                                  : "";
                                return (
                                  <button
                                    key={eventId}
                                    type="button"
                                    onClick={() => openDetails(String(event?._id ?? event?.id ?? ""))}
                                    className="mb-1 block w-full rounded-md border border-primary/25 bg-primary/10 px-2 py-1 text-left hover:bg-primary/15"
                                  >
                                    <p className="truncate text-[11px] font-semibold">{eventTime} · {event.patientName ?? "Paciente"}</p>
                                    <p className="truncate text-[11px] text-muted-foreground">{event.interventionName ?? "Servicio"}</p>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
