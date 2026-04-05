"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { PriceDisplay } from "@/components/ui/price-display";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Stethoscope,
  Clock,
  Sun,
  Moon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PublicIntervention = {
  id: string;
  slug?: string;
  name: string;
  upe: number;
  time: string;
  priceFromUSD?: number;
  quoteOnly?: boolean;
};

const DEFAULT_INTERVENTIONS: PublicIntervention[] = [
  { id: "acompanante", name: "Acompañante del paciente", upe: 20, time: "60 min" },
  { id: "nutricion", name: "Nutrición enteral", upe: 15, time: "45 min" },
  { id: "pie-diabetico", name: "Cura de pie diabético", upe: 10, time: "45 min" },
  { id: "medicamento-iv", name: "Medicamento IV", upe: 10, time: "45 min" },
  { id: "bano-cama", name: "Baño total en cama", upe: 10, time: "30 min" },
  { id: "nebulizacion", name: "Nebulizaciones", upe: 4, time: "12 min" },
];

const STEPS = ["Servicio", "Detalles", "Confirmación"];

interface FormData {
  interventionId: string;
  shift: "diurno" | "nocturno";
  scheduledDate: string;
  patientName: string;
  phone: string;
  notes: string;
}

const INITIAL_FORM: FormData = {
  interventionId: "",
  shift: "diurno",
  scheduledDate: "",
  patientName: "",
  phone: "",
  notes: "",
};

export default function SolicitarPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [interventions, setInterventions] = useState<PublicIntervention[]>(DEFAULT_INTERVENTIONS);
  const [loadingInterventions, setLoadingInterventions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsOfUse, setTermsOfUse] = useState("");
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [hasReadLegalToEnd, setHasReadLegalToEnd] = useState(false);
  const legalScrollRef = React.useRef<HTMLDivElement | null>(null);

  const selectedIntervention = interventions.find((i) => i.id === form.interventionId);
  const upeRate = form.shift === "nocturno" ? 5 : 3;
  const totalUSD = selectedIntervention
    ? selectedIntervention.quoteOnly
      ? null
      : Number(selectedIntervention.priceFromUSD ?? selectedIntervention.upe * upeRate)
    : null;
  const requestReference = result?.reference ?? result?.referenceCode ?? result?.id ?? null;

  function update(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleLegalScroll() {
    const node = legalScrollRef.current;
    if (!node) return;
    const reachedBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 8;
    if (reachedBottom) setHasReadLegalToEnd(true);
  }

  function openLegalModal() {
    setHasReadLegalToEnd(false);
    setLegalModalOpen(true);
  }

  function acceptLegalTerms() {
    setAcceptedTerms(true);
    setError(null);
    setLegalModalOpen(false);
  }

  React.useEffect(() => {
    if (!legalModalOpen) return;

    const frameId = window.requestAnimationFrame(() => {
      const node = legalScrollRef.current;
      if (!node) return;

      const canScroll = node.scrollHeight > node.clientHeight + 2;
      if (!canScroll) {
        setHasReadLegalToEnd(true);
        return;
      }

      const reachedBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 8;
      setHasReadLegalToEnd(reachedBottom);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [legalModalOpen, termsOfUse]);

  React.useEffect(() => {
    let mounted = true;
    const domain = typeof window !== "undefined" ? window.location.hostname : "";

    setLoadingInterventions(true);
    fetch(`/api/interventions/public${domain ? `?domain=${encodeURIComponent(domain)}` : ""}`)
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        if (!mounted) return;

        const raw = Array.isArray(data?.data) ? data.data : [];
        const mapped: PublicIntervention[] = raw
          .map((it: any) => {
            const id = String(it?._id ?? it?.id ?? it?.slug ?? "").trim();
            if (!id) return null;
            const upe = Number(it?.upeCount ?? 1);
            const priceRaw = it?.priceFromUSD;
            const priceFromUSD = priceRaw === undefined || priceRaw === null || priceRaw === ""
              ? undefined
              : Number(priceRaw);

            return {
              id,
              slug: typeof it?.slug === "string" ? it.slug : undefined,
              name: String(it?.name ?? "Servicio"),
              upe: Number.isFinite(upe) ? upe : 1,
              time: String(it?.durationLabel ?? ""),
              priceFromUSD: Number.isFinite(priceFromUSD as number) ? priceFromUSD : undefined,
              quoteOnly: Boolean(it?.quoteOnly),
            };
          })
          .filter(Boolean) as PublicIntervention[];

        const next = mapped.length ? mapped : DEFAULT_INTERVENTIONS;
        setInterventions(next);
        setForm((prev) => {
          if (!prev.interventionId) return prev;
          const stillExists = next.some((it) => it.id === prev.interventionId);
          return stillExists ? prev : { ...prev, interventionId: "" };
        });
      })
      .catch(() => {
        if (!mounted) return;
        setInterventions(DEFAULT_INTERVENTIONS);
      })
      .finally(() => {
        if (mounted) setLoadingInterventions(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    let mounted = true;
    const domain = typeof window !== "undefined" ? window.location.hostname : "";
    fetch(`/api/legal/public${domain ? `?domain=${encodeURIComponent(domain)}` : ""}`)
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        if (!mounted) return;
        const legal = data?.data ?? {};
        setTermsOfUse(String(legal?.termsOfUse ?? ""));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit() {
    if (!form.interventionId) {
      setError("Selecciona un servicio válido antes de continuar.");
      return;
    }

    if (!acceptedTerms) {
      setError("Debes aceptar términos y condiciones para continuar.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const domain = typeof window !== "undefined" ? window.location.hostname : undefined;
      const res = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interventionId: form.interventionId,
          scheduledDate: form.scheduledDate,
          shift: form.shift,
          patientName: form.patientName,
          phone: form.phone,
          notes: form.notes,
          domain,
          acceptedTerms: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Error al enviar la solicitud");
      } else {
        setResult(data?.data ?? data);
        setStep(3);
      }
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }

  // Step 0: Seleccionar servicio
  function renderStepService() {
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {interventions.map((intervention) => (
            <button
              key={intervention.id}
              type="button"
              onClick={() => update("interventionId", intervention.id)}
              className={cn(
                "flex flex-col gap-2 rounded-xl border p-4 text-left transition-all hover:border-primary/50 hover:bg-primary/5",
                form.interventionId === intervention.id
                  ? "border-primary bg-primary/10 ring-1 ring-primary"
                  : "border-border bg-background"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{intervention.name}</span>
                {form.interventionId === intervention.id && (
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {intervention.time || "Duración no especificada"}
                </span>
                <span className="text-accent font-medium">{intervention.upe} U.P.E.</span>
              </div>
            </button>
          ))}
        </div>

        {/* Turno */}
        <div className="space-y-2">
          <Label>Turno</Label>
          <div className="grid grid-cols-2 gap-3">
            {(["diurno", "nocturno"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => update("shift", t)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-all",
                  form.shift === t
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:bg-muted"
                )}
              >
                {t === "diurno" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {t.charAt(0).toUpperCase() + t.slice(1)}
                <span className="ml-auto text-xs opacity-70">
                  {t === "diurno" ? "3$/UPE" : "5$/UPE"}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Preview precio */}
        {selectedIntervention && totalUSD != null && (
          <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Precio estimado</p>
                <PriceDisplay usd={totalUSD} upe={selectedIntervention.upe} size="md" className="mt-1" />
              </div>
              <Badge variant="outline" className="text-xs">Turno {form.shift}</Badge>
            </div>
          </div>
        )}

        <Button
          onClick={() => setStep(1)}
          disabled={!form.interventionId || loadingInterventions}
          className="w-full"
        >
          {loadingInterventions ? "Cargando servicios..." : "Continuar"}
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    );
  }

  // Step 1: Datos del paciente
  function renderStepDetails() {
    return (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="patientName">Nombre del paciente *</Label>
          <Input
            id="patientName"
            placeholder="Nombre completo"
            value={form.patientName}
            onChange={(e) => update("patientName", e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Teléfono / WhatsApp *</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+58 412 000 0000"
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="scheduledDate">Fecha y hora deseada *</Label>
          <Input
            id="scheduledDate"
            type="datetime-local"
            value={form.scheduledDate}
            onChange={(e) => update("scheduledDate", e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="notes">Observaciones (opcional)</Label>
          <Input
            id="notes"
            placeholder="Alergias, dirección aproximada, etc."
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={() => setStep(0)} className="flex-1">
            Atrás
          </Button>
          <Button
            onClick={() => setStep(2)}
            disabled={!form.patientName || !form.phone || !form.scheduledDate}
            className="flex-1"
          >
            Revisar solicitud
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  // Step 2: Confirmación
  function renderStepConfirm() {
    return (
      <div className="space-y-5">
        <div className="rounded-xl border bg-muted/30 p-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Servicio</span>
            <span className="font-medium">{selectedIntervention?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Turno</span>
            <span className="capitalize font-medium">{form.shift}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Paciente</span>
            <span className="font-medium">{form.patientName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Teléfono</span>
            <span className="font-medium">{form.phone}</span>
          </div>
          {form.scheduledDate && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fecha</span>
              <span className="font-medium">
                {new Date(form.scheduledDate).toLocaleString("es-VE", {
                  day: "2-digit", month: "short", year: "numeric",
                  hour: "2-digit", minute: "2-digit",
                })}
              </span>
            </div>
          )}
          {totalUSD != null && (
            <div className="flex justify-between border-t pt-3">
              <span className="text-muted-foreground">Total estimado</span>
              <PriceDisplay usd={totalUSD} size="sm" />
            </div>
          )}
        </div>

        {error && (
          <Alert variant="destructive" className="py-2.5">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setStep(1)} className="flex-1" disabled={loading}>
            Atrás
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !acceptedTerms} className="flex-1">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Enviando...
              </>
            ) : (
              "Confirmar solicitud"
            )}
          </Button>
        </div>

        <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
          <div className="flex items-start gap-2">
            <Checkbox
              id="accept-terms"
              checked={acceptedTerms}
              onCheckedChange={(value) => {
                if (value !== true) {
                  setAcceptedTerms(false);
                  return;
                }
                openLegalModal();
              }}
            />
            <Label htmlFor="accept-terms" className="text-sm leading-5">
              Acepto los{" "}
              <button
                type="button"
                onClick={openLegalModal}
                className="font-semibold text-primary underline underline-offset-2"
              >
                Términos y condiciones
              </button>
              .
            </Label>
          </div>

        </div>

        <Dialog open={legalModalOpen} onOpenChange={setLegalModalOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Términos y condiciones</DialogTitle>
              <DialogDescription>
                Desliza hasta el final del documento para habilitar el botón de aceptación.
              </DialogDescription>
            </DialogHeader>

            <div
              ref={legalScrollRef}
              onScroll={handleLegalScroll}
              className="max-h-[55vh] overflow-y-auto rounded-md border bg-muted/20 p-4 text-sm"
            >
              <div className="space-y-4">
                <section>
                  <h4 className="font-semibold text-foreground/90">Términos y condiciones</h4>
                  <p className="mt-2 whitespace-pre-wrap text-muted-foreground">
                    {termsOfUse || "No configurado por el tenant."}
                  </p>
                </section>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              {hasReadLegalToEnd
                ? "Ya puedes aceptar los términos."
                : "El botón de aceptación se habilita al llegar al final del documento."}
            </p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLegalModalOpen(false)}>
                Cerrar
              </Button>
              <Button type="button" onClick={acceptLegalTerms} disabled={!hasReadLegalToEnd}>
                Aceptar términos
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Step 3: Éxito
  function renderStepSuccess() {
    return (
      <div className="text-center space-y-5 py-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/15">
          <CheckCircle2 className="h-8 w-8 text-success" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold">¡Solicitud enviada!</h3>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Revisaremos tu solicitud y te contactaremos por WhatsApp para confirmar disponibilidad.
          </p>
        </div>
        <StatusBadge status="pending" className="mx-auto" />
        {requestReference && (
          <p className="text-xs text-muted-foreground">
            Referencia: <span className="font-mono font-semibold tracking-wide">{requestReference}</span>
          </p>
        )}
        <Button asChild variant="outline" className="mt-2">
          <Link href="/">Volver al inicio</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <main className="bg-linear-to-br from-primary/5 via-background to-accent/5 flex items-start justify-center p-4 pt-10 sm:pt-16">
        <div className="w-full max-w-lg space-y-6">
          {/* Brand */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 text-primary font-bold">
              <Stethoscope className="h-5 w-5" />
              <span>SGE — Solicitar servicio</span>
            </div>
          </div>

          {/* Stepper */}
          {step < 3 && (
            <div className="flex items-center gap-2">
              {STEPS.map((s, i) => (
                <React.Fragment key={s}>
                  <div
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                      i < step
                        ? "bg-primary text-primary-foreground"
                        : i === step
                        ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                  </div>
                  <div className="flex-1 flex flex-col min-w-0">
                    <span
                      className={cn(
                        "text-xs font-medium truncate",
                        i === step ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {s}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={cn("h-px flex-1 mx-1", i < step ? "bg-primary" : "bg-border")} />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Card */}
          <Card className="shadow-lg border-border/60">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">
                {step === 0 && "¿Qué servicio necesitas?"}
                {step === 1 && "Datos de contacto"}
                {step === 2 && "Confirma tu solicitud"}
                {step === 3 && "Solicitud enviada"}
              </CardTitle>
              {step === 0 && (
                <CardDescription>
                  Selecciona el servicio y el turno deseado
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              {step === 0 && renderStepService()}
              {step === 1 && renderStepDetails()}
              {step === 2 && renderStepConfirm()}
              {step === 3 && renderStepSuccess()}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}

