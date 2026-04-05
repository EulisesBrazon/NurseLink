"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserRound, Plus, Pencil, X, Check, Loader2, Phone, MapPin, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export default function PacientesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/patients", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return null; }
        return r.json();
      })
      .then((data) => {
        if (!mounted || !data) return;
        const payload = data?.data;
        const list = Array.isArray(payload) ? payload : [];
        setItems(list);
      })
      .catch(() => {
        if (mounted) setError("No se pudo cargar la lista de pacientes.");
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("El nombre del paciente es obligatorio.");
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ name, phone, address }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo crear el paciente.");
      setItems((s) => [data?.data, ...s]);
      setName(""); setPhone(""); setAddress("");
    } catch (err: any) {
      setError(err?.message ?? "No se pudo crear el paciente.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pacientes</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Registro de pacientes atendidos</p>
      </div>

      {error && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-5">
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre completo" className="h-9 text-sm" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Teléfono</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+58 412 000 0000" className="h-9 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Dirección</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Urb. / Sector / Piso" className="h-9 text-sm" />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={creating} size="sm" className="gap-1.5">
                {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                {creating ? "Creando..." : "Añadir paciente"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton variant="list" rows={4} />
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((p) => {
            const id = String(p._id ?? p.id);
            const isEditing = editingId === id;
            const initials = (p.name ?? "?").slice(0, 2).toUpperCase();
            return (
              <Card key={id} className={cn("transition-shadow", isEditing && "ring-1 ring-primary")}>
                <CardContent className="p-4">
                  {isEditing ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!editName.trim()) {
                          setError("El nombre del paciente no puede estar vacío.");
                          return;
                        }

                        setSaving(true);
                        setError(null);
                        try {
                          const res = await fetch(`/api/patients/${id}`, {
                            method: "PUT",
                            headers: authHeaders(true),
                            body: JSON.stringify({ name: editName, phone: editPhone, address: editAddress }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar el paciente.");
                          setItems((s) => s.map((x) => (String(x._id ?? x.id) === id ? data?.data ?? data : x)));
                          setEditingId(null);
                        } catch (err: any) {
                          setError(err?.message ?? "No se pudo actualizar el paciente.");
                        } finally { setSaving(false); }
                      }}
                      className="grid gap-3 sm:grid-cols-3"
                    >
                      <div className="space-y-1">
                        <Label className="text-xs">Nombre</Label>
                        <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Teléfono</Label>
                        <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Dirección</Label>
                        <Input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="sm:col-span-3 flex gap-2">
                        <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
                          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          Guardar
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                          <X className="h-3.5 w-3.5 mr-1" /> Cancelar
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarFallback className="bg-muted text-muted-foreground text-xs font-bold">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{p.name}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-0.5">
                          {p.phone && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Phone className="h-3 w-3" />{p.phone}
                            </span>
                          )}
                          {p.address && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3" />{p.address}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost" size="sm" className="shrink-0 h-8 w-8 p-0"
                        onClick={() => { setEditingId(id); setEditName(p.name ?? ""); setEditPhone(p.phone ?? ""); setEditAddress(p.address ?? ""); }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={UserRound} title="Sin pacientes registrados" description="Añade el primer paciente usando el formulario de arriba." />
      )}
    </div>
  );
}
