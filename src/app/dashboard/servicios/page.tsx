"use client";

import Image from "next/image";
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
import { AlertCircle, BriefcaseMedical, DollarSign, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";

type Intervention = {
  _id?: string;
  id?: string;
  slug?: string;
  name?: string;
  description?: string;
  imageUrl?: string;
  imagePublicId?: string;
  durationLabel?: string;
  upeCount?: number;
  priceFromUSD?: number;
  quoteOnly?: boolean;
  visibleInHome?: boolean;
  active?: boolean;
  sortOrder?: number;
};

type FormState = {
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  imagePublicId: string;
  durationLabel: string;
  upeCount: string;
  priceFromUSD: string;
  quoteOnly: boolean;
  visibleInHome: boolean;
  sortOrder: string;
};

const emptyForm: FormState = {
  slug: "",
  name: "",
  description: "",
  imageUrl: "",
  imagePublicId: "",
  durationLabel: "",
  upeCount: "1",
  priceFromUSD: "",
  quoteOnly: false,
  visibleInHome: true,
  sortOrder: "0",
};

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function normalizeFormFromItem(item: Intervention): FormState {
  return {
    slug: item.slug ?? "",
    name: item.name ?? "",
    description: item.description ?? "",
    imageUrl: item.imageUrl ?? "",
    imagePublicId: item.imagePublicId ?? "",
    durationLabel: item.durationLabel ?? "",
    upeCount: String(item.upeCount ?? 1),
    priceFromUSD: item.priceFromUSD != null ? String(item.priceFromUSD) : "",
    quoteOnly: Boolean(item.quoteOnly),
    visibleInHome: item.visibleInHome !== false,
    sortOrder: String(item.sortOrder ?? 0),
  };
}

function buildPayload(form: FormState) {
  const upe = Number(form.upeCount || 0);
  const order = Number(form.sortOrder || 0);
  const price = Number(form.priceFromUSD || 0);

  return {
    slug: (form.slug || slugify(form.name)).trim(),
    name: form.name.trim(),
    description: form.description.trim(),
    imageUrl: form.imageUrl.trim(),
    imagePublicId: form.imagePublicId.trim(),
    durationLabel: form.durationLabel.trim(),
    upeCount: Number.isNaN(upe) ? 0 : upe,
    priceFromUSD: form.quoteOnly ? null : Number.isNaN(price) ? 0 : price,
    quoteOnly: form.quoteOnly,
    visibleInHome: form.visibleInHome,
    sortOrder: Number.isNaN(order) ? 0 : order,
  };
}

export default function ServiciosPage() {
  const [items, setItems] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createForm, setCreateForm] = useState<FormState>(emptyForm);
  const [creating, setCreating] = useState(false);
  const [creatingImage, setCreatingImage] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState("");
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [editingImage, setEditingImage] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    fetch("/api/interventions", { headers: authHeaders() })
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
        if (mounted) setError("No se pudo cargar el catálogo de servicios.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  const activeItems = useMemo(() => items.filter((item) => item.active !== false), [items]);

  async function uploadServiceImage(file: File, oldPublicId?: string) {
    const body = new FormData();
    body.append("file", file);
    if (oldPublicId) body.append("oldPublicId", oldPublicId);

    const res = await fetch("/api/interventions/upload-image", {
      method: "POST",
      headers: authHeaders(),
      body,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.data?.url) {
      throw new Error(data?.error ?? "No se pudo subir la imagen.");
    }

    return {
      url: String(data.data.url),
      publicId: String(data.data.publicId ?? ""),
    };
  }

  async function deleteServiceImage(publicId: string) {
    const res = await fetch("/api/interventions/upload-image", {
      method: "DELETE",
      headers: authHeaders(true),
      body: JSON.stringify({ publicId }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error ?? "No se pudo eliminar la imagen.");
    }
  }

  async function handleCreateImageUpload(file: File | null) {
    if (!file) return;
    setError(null);
    setCreatingImage(true);
    try {
      const uploaded = await uploadServiceImage(file, createForm.imagePublicId || undefined);
      setCreateForm((s) => ({
        ...s,
        imageUrl: uploaded.url,
        imagePublicId: uploaded.publicId,
      }));
    } catch (err: any) {
      setError(err?.message ?? "No se pudo subir la imagen.");
    } finally {
      setCreatingImage(false);
    }
  }

  async function handleEditImageUpload(file: File | null) {
    if (!file) return;
    setError(null);
    setEditingImage(true);
    try {
      const uploaded = await uploadServiceImage(file, editForm.imagePublicId || undefined);
      setEditForm((s) => ({
        ...s,
        imageUrl: uploaded.url,
        imagePublicId: uploaded.publicId,
      }));
    } catch (err: any) {
      setError(err?.message ?? "No se pudo subir la imagen.");
    } finally {
      setEditingImage(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!createForm.name.trim()) {
      setError("El nombre del servicio es obligatorio.");
      return;
    }

    setCreating(true);
    try {
      const payload = buildPayload(createForm);
      const res = await fetch("/api/interventions", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo crear el servicio.");

      setCreateForm(emptyForm);
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo crear el servicio.");
    } finally {
      setCreating(false);
    }
  }

  function openEdit(item: Intervention) {
    const id = String(item._id ?? item.id ?? "");
    if (!id) return;
    setEditId(id);
    setEditForm(normalizeFormFromItem(item));
    setEditOpen(true);
  }

  async function handleSaveEdit() {
    setError(null);

    if (!editForm.name.trim()) {
      setError("El nombre del servicio es obligatorio.");
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(editForm);
      const res = await fetch(`/api/interventions/${editId}`, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar el servicio.");

      setEditOpen(false);
      setEditId("");
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo actualizar el servicio.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable(id: string) {
    setError(null);
    setRemovingId(id);
    try {
      const res = await fetch(`/api/interventions/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo desactivar el servicio.");
      setReloadKey((k) => k + 1);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo desactivar el servicio.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Servicios y precios</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configura el catálogo visible en home y permite modalidad de cotización sin precio fijo.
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
          <CardTitle className="text-base">Crear nuevo servicio</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5 lg:col-span-2">
              <Label>Nombre</Label>
              <Input
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm((s) => ({
                    ...s,
                    name: e.target.value,
                    slug: s.slug || slugify(e.target.value),
                  }))
                }
                placeholder="Ej: Curación de úlceras"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input
                value={createForm.slug}
                onChange={(e) => setCreateForm((s) => ({ ...s, slug: slugify(e.target.value) }))}
                placeholder="curacion-ulceras"
              />
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <Label>Descripción</Label>
              <Input
                value={createForm.description}
                onChange={(e) => setCreateForm((s) => ({ ...s, description: e.target.value }))}
                placeholder="Descripción corta del procedimiento"
              />
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <Label>Imagen referencial</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  disabled={creatingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handleCreateImageUpload(file);
                    e.currentTarget.value = "";
                  }}
                  className="max-w-sm"
                />
                {creatingImage && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Subiendo...
                  </span>
                )}
                {createForm.imageUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={async () => {
                      try {
                        if (createForm.imagePublicId) {
                          await deleteServiceImage(createForm.imagePublicId);
                        }
                        setCreateForm((s) => ({ ...s, imageUrl: "", imagePublicId: "" }));
                      } catch (err: any) {
                        setError(err?.message ?? "No se pudo eliminar la imagen.");
                      }
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                    Quitar
                  </Button>
                )}
              </div>
              {createForm.imageUrl ? (
                <div className="overflow-hidden rounded-md border bg-background w-32 h-24">
                  <Image
                    src={createForm.imageUrl}
                    alt="Vista previa del servicio"
                    width={128}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Opcional. Formatos recomendados: JPG o PNG, max 5MB.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Duración</Label>
              <Input
                value={createForm.durationLabel}
                onChange={(e) => setCreateForm((s) => ({ ...s, durationLabel: e.target.value }))}
                placeholder="45 min"
              />
            </div>

            <div className="space-y-1.5">
              <Label>UPE</Label>
              <Input
                type="number"
                min={0}
                step={1}
                value={createForm.upeCount}
                onChange={(e) => setCreateForm((s) => ({ ...s, upeCount: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Precio desde (USD)</Label>
              <Input
                type="number"
                min={0}
                step={1}
                disabled={createForm.quoteOnly}
                value={createForm.priceFromUSD}
                onChange={(e) => setCreateForm((s) => ({ ...s, priceFromUSD: e.target.value }))}
                placeholder="60"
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

            <div className="flex items-center gap-2">
              <Checkbox
                id="create-quote-only"
                checked={createForm.quoteOnly}
                onCheckedChange={(value) =>
                  setCreateForm((s) => ({
                    ...s,
                    quoteOnly: value === true,
                    priceFromUSD: value === true ? "" : s.priceFromUSD,
                  }))
                }
              />
              <Label htmlFor="create-quote-only">Solicitar cotización (sin precio fijo)</Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="create-visible-home"
                checked={createForm.visibleInHome}
                onCheckedChange={(value) => setCreateForm((s) => ({ ...s, visibleInHome: value === true }))}
              />
              <Label htmlFor="create-visible-home">Visible en home</Label>
            </div>

            <div className="lg:col-span-3">
              <Button type="submit" disabled={creating} className="gap-1.5">
                <Plus className="h-4 w-4" />
                {creating ? "Creando..." : "Añadir servicio"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton variant="list" rows={5} />
      ) : activeItems.length ? (
        <div className="space-y-3">
          {activeItems.map((item) => {
            const id = String(item._id ?? item.id ?? "");
            return (
              <Card key={id}>
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-muted">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name || "Imagen del servicio"}
                          width={64}
                          height={64}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                          Sin imagen
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{item.name ?? "Servicio"}</p>
                        <Badge variant="secondary">{item.slug ?? "sin-slug"}</Badge>
                        {item.quoteOnly ? (
                          <Badge className="bg-amber-500/15 text-amber-700 border-amber-500/30" variant="outline">
                            Solicitar cotización
                          </Badge>
                        ) : (
                          <Badge className="gap-1" variant="outline">
                            <DollarSign className="h-3 w-3" />
                            {Number(item.priceFromUSD ?? 0).toFixed(0)} USD
                          </Badge>
                        )}
                        {item.visibleInHome ? (
                          <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30" variant="outline">
                            Publicado en home
                          </Badge>
                        ) : (
                          <Badge variant="outline">Oculto en home</Badge>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground">{item.description || "Sin descripción"}</p>
                      <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                        <span>Duración: {item.durationLabel || "N/A"}</span>
                        <span>UPE: {item.upeCount ?? 0}</span>
                        <span>Orden: {item.sortOrder ?? 0}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Button>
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
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={BriefcaseMedical}
          title="Sin servicios activos"
          description="Crea el primer servicio para empezar a cotizar y gestionar solicitudes."
        />
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar servicio</DialogTitle>
            <DialogDescription>Actualiza precio, visibilidad y modo de cotización.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Nombre</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm((s) => ({ ...s, name: e.target.value }))} />
            </div>

            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input
                value={editForm.slug}
                onChange={(e) => setEditForm((s) => ({ ...s, slug: slugify(e.target.value) }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Duración</Label>
              <Input value={editForm.durationLabel} onChange={(e) => setEditForm((s) => ({ ...s, durationLabel: e.target.value }))} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Descripción</Label>
              <Input value={editForm.description} onChange={(e) => setEditForm((s) => ({ ...s, description: e.target.value }))} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Imagen referencial</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  disabled={editingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handleEditImageUpload(file);
                    e.currentTarget.value = "";
                  }}
                  className="max-w-sm"
                />
                {editingImage && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Subiendo...
                  </span>
                )}
                {editForm.imageUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={async () => {
                      try {
                        if (editForm.imagePublicId) {
                          await deleteServiceImage(editForm.imagePublicId);
                        }
                        setEditForm((s) => ({ ...s, imageUrl: "", imagePublicId: "" }));
                      } catch (err: any) {
                        setError(err?.message ?? "No se pudo eliminar la imagen.");
                      }
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                    Quitar
                  </Button>
                )}
              </div>
              {editForm.imageUrl ? (
                <div className="overflow-hidden rounded-md border bg-background w-32 h-24">
                  <Image
                    src={editForm.imageUrl}
                    alt="Vista previa del servicio"
                    width={128}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Opcional. Formatos recomendados: JPG o PNG, max 5MB.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>UPE</Label>
              <Input
                type="number"
                min={0}
                step={1}
                value={editForm.upeCount}
                onChange={(e) => setEditForm((s) => ({ ...s, upeCount: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Precio desde (USD)</Label>
              <Input
                type="number"
                min={0}
                step={1}
                disabled={editForm.quoteOnly}
                value={editForm.priceFromUSD}
                onChange={(e) => setEditForm((s) => ({ ...s, priceFromUSD: e.target.value }))}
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
                id="edit-quote-only"
                checked={editForm.quoteOnly}
                onCheckedChange={(value) =>
                  setEditForm((s) => ({
                    ...s,
                    quoteOnly: value === true,
                    priceFromUSD: value === true ? "" : s.priceFromUSD,
                  }))
                }
              />
              <Label htmlFor="edit-quote-only">Solicitar cotización (sin precio fijo)</Label>
            </div>

            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox
                id="edit-visible-home"
                checked={editForm.visibleInHome}
                onCheckedChange={(value) => setEditForm((s) => ({ ...s, visibleInHome: value === true }))}
              />
              <Label htmlFor="edit-visible-home">Visible en home</Label>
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
