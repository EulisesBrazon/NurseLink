"use client";
import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Building2, Plus, Loader2 } from "lucide-react";

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", domain: "", adminEmail: "", adminPassword: "", adminName: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/admin/tenants", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return { data: [] }; }
        return r.json();
      })
      .then((d) => setTenants(d?.data?.items ?? d?.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data?.error ?? "Error al crear"); return; }
      setOpen(false);
      setForm({ name: "", domain: "", adminEmail: "", adminPassword: "", adminName: "" });
      load();
    } catch { setError("Error de conexión"); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tenants</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Agencias y clínicas registradas en la plataforma</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" />
          Nuevo tenant
        </Button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : tenants.length === 0 ? (
        <EmptyState icon={Building2} title="Sin tenants" description="Crea el primer tenant con el botón de arriba." action={
          <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1.5" />Crear tenant</Button>
        } />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tenants.map((t) => (
            <Card key={t._id ?? t.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm truncate">{t.name}</p>
                    <Badge variant="outline" className="bg-success/10 text-success border-success/30 text-xs shrink-0">
                      {t.status ?? "activo"}
                    </Badge>
                  </div>
                  {t.domain && <p className="text-xs text-muted-foreground mt-0.5">{t.domain}</p>}
                  <p className="text-xs text-muted-foreground mt-0.5">
                    ID: <span className="font-mono">{String(t._id ?? t.id).slice(-8)}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nuevo tenant</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nombre de la agencia *</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Enfermería Anzoátegui" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="domain">Dominio (opcional)</Label>
              <Input id="domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="agencia.sge.com" />
            </div>
            <div className="border-t border-border pt-3 space-y-3">
              <p className="text-xs text-muted-foreground font-medium">Administrador del tenant</p>
              <div className="space-y-1.5">
                <Label htmlFor="adminName">Nombre *</Label>
                <Input id="adminName" value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} required placeholder="María González" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adminEmail">Email *</Label>
                <Input id="adminEmail" type="email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} required placeholder="admin@agencia.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adminPassword">Contraseña *</Label>
                <Input id="adminPassword" type="password" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} required placeholder="••••••••" />
              </div>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                Crear tenant
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
