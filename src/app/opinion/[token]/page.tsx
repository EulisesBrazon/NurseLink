"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, Loader2, Star } from "lucide-react";

type InviteData = {
  token: string;
  status: string;
  patientName?: string;
  referenceCode?: string;
  expiresAt?: string;
  canSubmit: boolean;
};

export default function OpinionPage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");

  const [invite, setInvite] = useState<InviteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [authorName, setAuthorName] = useState("");
  const [roleLabel, setRoleLabel] = useState("");
  const [quote, setQuote] = useState("");
  const [rating, setRating] = useState("5");

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    fetch(`/api/testimonials/invites/${encodeURIComponent(token)}`)
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        if (!mounted) return;
        if (!data?.success || !data?.data) {
          setError(data?.error ?? "No se encontró el enlace de opinión.");
          return;
        }

        const inviteData: InviteData = data.data;
        setInvite(inviteData);
        if (inviteData?.patientName) {
          setAuthorName(inviteData.patientName);
        }
      })
      .catch(() => {
        if (mounted) setError("No se pudo validar el enlace de opinión.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!authorName.trim() || !quote.trim()) {
      setError("Nombre y opinión son obligatorios.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/testimonials/invites/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, roleLabel, quote, rating }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        throw new Error(data?.error ?? "No se pudo enviar la opinión.");
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err?.message ?? "No se pudo enviar la opinión.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Tu opinión sobre el servicio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando enlace...
            </div>
          ) : null}

          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {!loading && invite && !success && !invite.canSubmit ? (
            <Alert>
              <AlertDescription>
                Este enlace ya no está disponible para responder. Estado: <strong>{invite.status}</strong>
              </AlertDescription>
            </Alert>
          ) : null}

          {!loading && success ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
                <p className="font-medium">Gracias por compartir tu experiencia.</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Tu opinión fue enviada correctamente y será revisada por el equipo antes de publicarse.
              </p>
              <Button asChild>
                <Link href="/">Volver al inicio</Link>
              </Button>
            </div>
          ) : null}

          {!loading && invite && invite.canSubmit && !success ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
                {invite.referenceCode ? <p>Referencia del servicio: <strong>{invite.referenceCode}</strong></p> : null}
                {invite.expiresAt ? (
                  <p>Vence: {new Date(invite.expiresAt).toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" })}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Nombre</Label>
                <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} required />
              </div>

              <div className="space-y-1.5">
                <Label>Relación (opcional)</Label>
                <Input
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  placeholder="Ej: Paciente / Familiar"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Calificación (1-5)</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    step={1}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="max-w-24"
                  />
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${idx < Number(rating || 0) ? "fill-amber-500" : "fill-transparent text-muted-foreground"}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Opinión</Label>
                <textarea
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  rows={5}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Cuéntanos cómo fue tu experiencia"
                  required
                />
              </div>

              <Button type="submit" disabled={submitting}>
                {submitting ? "Enviando..." : "Enviar opinión"}
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
