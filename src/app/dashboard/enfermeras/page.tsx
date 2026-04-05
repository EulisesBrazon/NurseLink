"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users, Plus, Pencil, X, Check, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export default function EnfermerasPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [specialties, setSpecialties] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUserId, setEditUserId] = useState("");
  const [editSpecialties, setEditSpecialties] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/nurses", { headers: authHeaders() })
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
        if (mounted) setError("No se pudo cargar la lista de enfermeras.");
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Completa nombre, correo y contraseña para crear la enfermera.");
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/nurses/register", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ name, email, password, specialties: specialties.split(",").map((s) => s.trim()).filter(Boolean) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo crear la enfermera.");
      const created = data?.data?.nurse ?? data?.data ?? data;
      setItems((s) => [created, ...s]);
      setName(""); setEmail(""); setPassword(""); setSpecialties("");
    } catch (err: any) {
      setError(err?.message ?? "No se pudo crear la enfermera.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Enfermeras</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Gestión del equipo de profesionales</p>
      </div>

      {error && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Create form */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-5">
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre completo" className="h-9 text-sm" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@ejemplo.com" className="h-9 text-sm" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Contraseña</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" className="h-9 text-sm" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Especialidades (separadas por coma)</Label>
              <Input value={specialties} onChange={(e) => setSpecialties(e.target.value)} placeholder="IV, Venopunción, ..." className="h-9 text-sm" />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button type="submit" disabled={creating} size="sm" className="gap-1.5">
                {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                {creating ? "Creando..." : "Añadir enfermera"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <LoadingSkeleton variant="list" rows={4} />
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((p) => {
            const id = String(p._id ?? p.id);
            const isEditing = editingId === id;
            const initials = (p.name ?? p.userId ?? "?").slice(0, 2).toUpperCase();
            return (
              <Card key={id} className={cn("transition-shadow", isEditing && "ring-1 ring-primary")}>
                <CardContent className="p-4">
                  {isEditing ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!editUserId.trim()) {
                          setError("El campo User ID no puede estar vacío.");
                          return;
                        }

                        setSaving(true);
                        setError(null);
                        try {
                          const res = await fetch(`/api/nurses/${id}`, {
                            method: "PUT",
                            headers: authHeaders(true),
                            body: JSON.stringify({ userId: editUserId, specialties: editSpecialties.split(",").map((s) => s.trim()).filter(Boolean) }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar la enfermera.");
                          setItems((s) => s.map((x) => (String(x._id ?? x.id) === id ? data?.data ?? data : x)));
                          setEditingId(null);
                        } catch (err: any) {
                          setError(err?.message ?? "No se pudo actualizar la enfermera.");
                        } finally { setSaving(false); }
                      }}
                      className="grid gap-3 sm:grid-cols-2"
                    >
                      <div className="space-y-1">
                        <Label className="text-xs">User ID</Label>
                        <Input value={editUserId} onChange={(e) => setEditUserId(e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Especialidades</Label>
                        <Input value={editSpecialties} onChange={(e) => setEditSpecialties(e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="sm:col-span-2 flex gap-2">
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
                        <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{p.name ?? p.userId}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {(p.specialties ?? []).map((s: string) => (
                            <Badge key={s} variant="secondary" className="text-xs rounded-full">{s}</Badge>
                          ))}
                          {(p.specialties ?? []).length === 0 && (
                            <span className="text-xs text-muted-foreground">Sin especialidades registradas</span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost" size="sm" className="shrink-0 h-8 w-8 p-0"
                        onClick={() => { setEditingId(id); setEditUserId(p.userId ?? ""); setEditSpecialties((p.specialties ?? []).join(", ")); }}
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
        <EmptyState icon={Users} title="Sin enfermeras registradas" description="Añade la primera profesional del equipo usando el formulario de arriba." />
      )}
    </div>
  );
}
