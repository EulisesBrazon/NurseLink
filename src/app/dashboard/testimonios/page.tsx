"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, Copy, Link2, MessageSquare, Pencil, Plus, Star, Trash2 } from "lucide-react";

type Testimonial = {
  _id?: string;
  id?: string;
  authorName?: string;
  roleLabel?: string;
  quote?: string;
  rating?: number;
  sortOrder?: number;
  active?: boolean;
};

type FormState = {
  authorName: string;
  roleLabel: string;
  quote: string;
  rating: string;
  sortOrder: string;
  active: boolean;
};

const emptyForm: FormState = {
  authorName: "",
  roleLabel: "",
  quote: "",
  rating: "5",
  sortOrder: "0",
  active: true,
};

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

function normalizeFormFromItem(item: Testimonial): FormState {
  return {
    authorName: item.authorName ?? "",
    roleLabel: item.roleLabel ?? "",
    quote: item.quote ?? "",
    rating: String(item.rating ?? 5),
    sortOrder: String(item.sortOrder ?? 0),
    active: item.active !== false,
  };
}

function buildPayload(form: FormState) {
  const rating = Number(form.rating || 5);
  const sortOrder = Number(form.sortOrder || 0);

  return {
    authorName: form.authorName.trim(),
    roleLabel: form.roleLabel.trim(),
    quote: form.quote.trim(),
    rating: Number.isNaN(rating) ? 5 : rating,
    sortOrder: Number.isNaN(sortOrder) ? 0 : sortOrder,
    active: form.active,
  };
}

function getInviteFriendlyError(message: string) {
  const clean = String(message || "").trim();
  if (clean === "service request not found") {
    return "No encontramos una solicitud con ese código de referencia. Verifica el código y vuelve a intentar.";
  }
  if (clean === "service request not completed") {
    return "Solo puedes generar el enlace cuando la solicitud esté en estado Completado.";
  }
  return clean || "No se pudo generar el enlace único.";
}

function RatingStars({ rating }: { rating: number }) {
  const safeRating = Math.max(1, Math.min(5, Math.round(rating || 5)));
  return (
    <div className="flex items-center gap-0.5 text-amber-500" aria-label={`Calificacion ${safeRating} de 5`}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          className={`h-3.5 w-3.5 ${idx < safeRating ? "fill-amber-500" : "fill-transparent text-muted-foreground"}`}
        />
      ))}
    </div>
  );
}

export default function TestimoniosPage() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createForm, setCreateForm] = useState<FormState>(emptyForm);
  const [creating, setCreating] = useState(false);

  const [inviteReferenceCode, setInviteReferenceCode] = useState("");
  const [inviteExpiresDays, setInviteExpiresDays] = useState("30");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState("");
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    fetch("/api/testimonials", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!mounted || !data) return;
        const list = Array.isArray(data?.data) ? data.data : [];
        setItems(list);
      })
      .catch(() => {
        if (mounted) setError("No se pudo cargar la lista de testimonios.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)),
    [items]
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!createForm.authorName.trim() || !createForm.quote.trim()) {
      setError("Nombre del autor y testimonio son obligatorios.");
      return;
    }

    setCreating(true);
    try {
      const payload = buildPayload(createForm);
      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo crear el testimonio.");

      setCreateForm(emptyForm);
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo crear el testimonio.");
    } finally {
      setCreating(false);
    }
  }

  async function handleGenerateInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInviteMessage("");

    if (!inviteReferenceCode.trim()) {
      setError("Indica el código de referencia de la solicitud para generar el enlace.");
      return;
    }

    setInviteLoading(true);
    try {
      const res = await fetch("/api/testimonials/invites", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          referenceCode: inviteReferenceCode.trim(),
          expiresInDays: Number(inviteExpiresDays || 30),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(getInviteFriendlyError(data?.error ?? ""));

      const generatedUrl = String(data?.data?.url ?? "");
      setInviteUrl(generatedUrl);
      setInviteMessage("Enlace generado correctamente. Puedes compartirlo con el cliente.");
    } catch (err: any) {
      setError(err?.message ?? "No se pudo generar el enlace único.");
    } finally {
      setInviteLoading(false);
    }
  }

  async function copyInviteUrl() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setInviteMessage("Enlace copiado al portapapeles.");
    } catch {
      setError("No se pudo copiar el enlace al portapapeles.");
    }
  }

  function openEdit(item: Testimonial) {
    const id = String(item._id ?? item.id ?? "");
    if (!id) return;
    setEditId(id);
    setEditForm(normalizeFormFromItem(item));
    setEditOpen(true);
  }

  async function handleSaveEdit() {
    setError(null);

    if (!editForm.authorName.trim() || !editForm.quote.trim()) {
      setError("Nombre del autor y testimonio son obligatorios.");
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(editForm);
      const res = await fetch(`/api/testimonials/${editId}`, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar el testimonio.");

      setEditOpen(false);
      setEditId("");
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo actualizar el testimonio.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable(id: string) {
    setError(null);
    setRemovingId(id);
    try {
      const res = await fetch(`/api/testimonials/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo desactivar el testimonio.");
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo desactivar el testimonio.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Testimonios</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Gestiona las opiniones que se muestran en la landing pública.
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
          <CardTitle className="text-base">Generar enlace único de opinión</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerateInvite} className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5 md:col-span-2">
              <Label>Código de referencia de solicitud</Label>
              <Input
                value={inviteReferenceCode}
                onChange={(e) => setInviteReferenceCode(e.target.value.toUpperCase())}
                placeholder="Ej: A1B2C3D4"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Vence en (días)</Label>
              <Input
                type="number"
                min={1}
                max={90}
                value={inviteExpiresDays}
                onChange={(e) => setInviteExpiresDays(e.target.value)}
              />
            </div>

            <div className="md:col-span-3 flex flex-wrap gap-2">
              <Button type="submit" disabled={inviteLoading} className="gap-1.5">
                <Link2 className="h-4 w-4" />
                {inviteLoading ? "Generando..." : "Generar enlace"}
              </Button>

              {inviteUrl ? (
                <Button type="button" variant="outline" onClick={copyInviteUrl} className="gap-1.5">
                  <Copy className="h-4 w-4" />
                  Copiar enlace
                </Button>
              ) : null}
            </div>

            {inviteUrl ? (
              <div className="md:col-span-3 space-y-1.5">
                <Label>Enlace generado</Label>
                <Input value={inviteUrl} readOnly />
              </div>
            ) : null}

            {inviteMessage ? (
              <Alert className="md:col-span-3 py-2.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-800">
                <AlertDescription>{inviteMessage}</AlertDescription>
              </Alert>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Nuevo testimonio</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Autor</Label>
              <Input
                value={createForm.authorName}
                onChange={(e) => setCreateForm((s) => ({ ...s, authorName: e.target.value }))}
                placeholder="Ej: Ana Perez"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Rol / Relacion (opcional)</Label>
              <Input
                value={createForm.roleLabel}
                onChange={(e) => setCreateForm((s) => ({ ...s, roleLabel: e.target.value }))}
                placeholder="Ej: Hija de paciente"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label>Testimonio</Label>
              <textarea
                value={createForm.quote}
                onChange={(e) => setCreateForm((s) => ({ ...s, quote: e.target.value }))}
                rows={4}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Comparte la experiencia del cliente"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Calificacion (1-5)</Label>
              <Input
                type="number"
                min={1}
                max={5}
                step={1}
                value={createForm.rating}
                onChange={(e) => setCreateForm((s) => ({ ...s, rating: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Orden</Label>
              <Input
                type="number"
                step={1}
                value={createForm.sortOrder}
                onChange={(e) => setCreateForm((s) => ({ ...s, sortOrder: e.target.value }))}
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <Checkbox
                id="create-testimonial-active"
                checked={createForm.active}
                onCheckedChange={(value) => setCreateForm((s) => ({ ...s, active: value === true }))}
              />
              <Label htmlFor="create-testimonial-active">Activo (visible en landing)</Label>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" disabled={creating} className="gap-1.5">
                <Plus className="h-4 w-4" />
                {creating ? "Creando..." : "Añadir testimonio"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton variant="list" rows={4} />
      ) : sortedItems.length ? (
        <div className="space-y-3">
          {sortedItems.map((item) => {
            const id = String(item._id ?? item.id ?? "");
            return (
              <Card key={id}>
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{item.authorName ?? "Autor"}</p>
                        {item.roleLabel ? <Badge variant="secondary">{item.roleLabel}</Badge> : null}
                        {item.active !== false ? (
                          <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30" variant="outline">
                            Activo
                          </Badge>
                        ) : (
                          <Badge variant="outline">Inactivo</Badge>
                        )}
                        <Badge variant="outline">Orden {Number(item.sortOrder ?? 0)}</Badge>
                      </div>

                      <RatingStars rating={Number(item.rating ?? 5)} />
                      <p className="text-sm text-muted-foreground">"{item.quote || "Sin contenido"}"</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Button>
                      {item.active !== false ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-1.5 text-destructive hover:text-destructive"
                          disabled={removingId === id}
                          onClick={() => handleDisable(id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {removingId === id ? "Desactivando..." : "Desactivar"}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={MessageSquare}
          title="Sin testimonios"
          description="Crea el primer testimonio para mostrarlo en la landing."
        />
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar testimonio</DialogTitle>
            <DialogDescription>Actualiza texto, calificacion, orden y visibilidad.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Autor</Label>
              <Input value={editForm.authorName} onChange={(e) => setEditForm((s) => ({ ...s, authorName: e.target.value }))} />
            </div>

            <div className="space-y-1.5">
              <Label>Rol / Relacion</Label>
              <Input value={editForm.roleLabel} onChange={(e) => setEditForm((s) => ({ ...s, roleLabel: e.target.value }))} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Testimonio</Label>
              <textarea
                value={editForm.quote}
                onChange={(e) => setEditForm((s) => ({ ...s, quote: e.target.value }))}
                rows={4}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Calificacion (1-5)</Label>
              <Input
                type="number"
                min={1}
                max={5}
                step={1}
                value={editForm.rating}
                onChange={(e) => setEditForm((s) => ({ ...s, rating: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Orden</Label>
              <Input
                type="number"
                step={1}
                value={editForm.sortOrder}
                onChange={(e) => setEditForm((s) => ({ ...s, sortOrder: e.target.value }))}
              />
            </div>

            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox
                id="edit-testimonial-active"
                checked={editForm.active}
                onCheckedChange={(value) => setEditForm((s) => ({ ...s, active: value === true }))}
              />
              <Label htmlFor="edit-testimonial-active">Activo (visible en landing)</Label>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>
                Cancelar
              </Button>
              <Button onClick={handleSaveEdit} disabled={saving}>
                {saving ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
