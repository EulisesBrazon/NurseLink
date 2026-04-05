"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AlertCircle, HandCoins, Plus, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Fee = {
  _id?: string;
  id?: string;
  name?: string;
  type?: "fixed" | "percent";
  value?: number;
  description?: string;
  active?: boolean;
  sortOrder?: number;
};

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h.authorization = `Bearer ${token}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export default function FeesPage() {
  const [items, setItems] = useState<Fee[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<"fixed" | "percent">("fixed");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/fees", { headers: authHeaders() });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudieron cargar los fees.");
      setItems(Array.isArray(data?.data) ? data.data : []);
    } catch (err: any) {
      setError(err?.message ?? "No se pudieron cargar los fees.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !value) {
      setError("Indica nombre y valor del fee.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/fees", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          name,
          type,
          value: Number(value),
          description,
          sortOrder: Number(sortOrder || 0),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo crear el fee.");

      setName("");
      setType("fixed");
      setValue("");
      setDescription("");
      setSortOrder("0");
      await load();
    } catch (err: any) {
      setError(err?.message ?? "No se pudo crear el fee.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDisable(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/fees/${id}`, { method: "DELETE", headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo desactivar el fee.");
      await load();
    } catch (err: any) {
      setError(err?.message ?? "No se pudo desactivar el fee.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configuración de fees</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Define cargos por servicio (monto fijo o porcentaje) por tenant.
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Nuevo fee</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5 lg:col-span-2">
              <Label>Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Fee de uso de plataforma" required />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as "fixed" | "percent") }>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">Fijo (USD)</SelectItem>
                  <SelectItem value="percent">Porcentaje (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Valor</Label>
              <Input type="number" min={0} step={0.01} value={value} onChange={(e) => setValue(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Orden</Label>
              <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
            <div className="space-y-1.5 lg:col-span-5">
              <Label>Descripción</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Opcional" />
            </div>
            <div className="lg:col-span-5">
              <Button type="submit" disabled={creating} className="gap-1.5">
                <Plus className="h-4 w-4" />
                {creating ? "Creando..." : "Crear fee"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton variant="list" rows={4} />
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((fee) => {
            const id = String(fee._id ?? fee.id ?? "");
            return (
              <Card key={id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold">{fee.name ?? "Fee"}</p>
                        <Badge variant="outline">{fee.type === "percent" ? `${Number(fee.value ?? 0)}%` : `$${Number(fee.value ?? 0).toFixed(2)}`}</Badge>
                        {fee.active !== false ? (
                          <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30" variant="outline">Activo</Badge>
                        ) : (
                          <Badge variant="outline">Inactivo</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{fee.description || "Sin descripción"}</p>
                      <p className="text-xs text-muted-foreground">Orden: {fee.sortOrder ?? 0}</p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive gap-1.5"
                      disabled={deletingId === id}
                      onClick={() => handleDisable(id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingId === id ? "Desactivando..." : "Desactivar"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={HandCoins}
          title="Sin fees configurados"
          description="Crea el primer fee para aplicarlo automáticamente a cada servicio creado."
        />
      )}
    </div>
  );
}
