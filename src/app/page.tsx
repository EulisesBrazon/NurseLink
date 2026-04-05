"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import {
  Stethoscope,
  ShieldCheck,
  Clock,
  Star,
  ArrowRight,
  Phone,
} from "lucide-react";

const FALLBACK_SERVICES = [
  { name: "Acompañante del paciente", upe: 20, usd: 60, time: "60 min" },
  { name: "Cura de pie diabético", upe: 10, usd: 30, time: "45 min" },
  { name: "Medicamento IV", upe: 10, usd: 30, time: "45 min" },
  { name: "Baño total en cama", upe: 10, usd: 30, time: "30 min" },
  { name: "Nutrición enteral", upe: 15, usd: 45, time: "45 min" },
  { name: "Nebulizaciones", upe: 4, usd: 12, time: "12 min" },
];

const FALLBACK_TESTIMONIALS = [
  {
    authorName: "Maria R.",
    roleLabel: "Familiar de paciente",
    quote: "El equipo fue puntual, profesional y muy humano. Nos dieron mucha tranquilidad.",
    rating: 5,
  },
  {
    authorName: "Carlos P.",
    roleLabel: "Paciente",
    quote: "El proceso de solicitud fue rapido y la atencion durante el servicio excelente.",
    rating: 5,
  },
  {
    authorName: "Ana M.",
    roleLabel: "Hija de paciente",
    quote: "Nos ayudaron en un momento dificil. Muy recomendados por su calidad humana.",
    rating: 5,
  },
];

const features = [
  {
    icon: ShieldCheck,
    title: "Profesionales verificados",
    description: "Cada enfermera es validada manualmente, con credenciales verificadas y experiencia comprobada.",
  },
  {
    icon: Clock,
    title: "Turnos diurnos y nocturnos",
    description: "Servicio disponible las 24 horas. Coordinamos el turno que mejor se adapta a tus necesidades.",
  },
  {
    icon: Star,
    title: "Sistema de calificación",
    description: "Evalúa cada servicio al finalizar. La calidad es nuestra prioridad.",
  },
];

type HomeService = {
  name: string;
  upe: number;
  usd: number | null;
  time: string;
  imageUrl?: string;
};

type HomeTestimonial = {
  authorName: string;
  roleLabel: string;
  quote: string;
  rating: number;
};

export default function HomePage() {
  const [services, setServices] = useState<HomeService[]>(FALLBACK_SERVICES);
  const [testimonials, setTestimonials] = useState<HomeTestimonial[]>(FALLBACK_TESTIMONIALS);
  const useCenteredTestimonialsLayout = testimonials.length < 3;

  useEffect(() => {
    let mounted = true;
    const domain = typeof window !== "undefined" ? window.location.hostname : "";

    fetch(`/api/interventions/public${domain ? `?domain=${encodeURIComponent(domain)}` : ""}`)
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        if (!mounted) return;

        const list = Array.isArray(data?.data) ? data.data : [];
        if (!list.length) {
          setServices(FALLBACK_SERVICES);
          return;
        }

        const mapped: HomeService[] = list.map((item: any) => {
          const upe = Number(item?.upeCount ?? 0);
          const price = item?.quoteOnly ? null : Number(item?.priceFromUSD ?? upe * 3);
          return {
            name: String(item?.name ?? "Servicio"),
            upe,
            usd: Number.isNaN(price) ? null : price,
            time: String(item?.durationLabel ?? "--"),
            imageUrl: typeof item?.imageUrl === "string" ? item.imageUrl : "",
          };
        });

        setServices(mapped);
      })
      .catch(() => {
        if (mounted) setServices(FALLBACK_SERVICES);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const domain = typeof window !== "undefined" ? window.location.hostname : "";

    fetch(`/api/testimonials/public${domain ? `?domain=${encodeURIComponent(domain)}` : ""}`)
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        if (!mounted) return;

        const list = Array.isArray(data?.data) ? data.data : [];
        if (!list.length) {
          setTestimonials(FALLBACK_TESTIMONIALS);
          return;
        }

        const mapped: HomeTestimonial[] = list.map((item: any) => {
          const rating = Number(item?.rating ?? 5);
          return {
            authorName: String(item?.authorName ?? "Cliente"),
            roleLabel: String(item?.roleLabel ?? ""),
            quote: String(item?.quote ?? ""),
            rating: Number.isNaN(rating) ? 5 : Math.max(1, Math.min(5, Math.round(rating))),
          };
        });

        setTestimonials(mapped);
      })
      .catch(() => {
        if (mounted) setTestimonials(FALLBACK_TESTIMONIALS);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="animate-fade-in">
        {/* Hero */}
        <section className="relative overflow-hidden bg-linear-to-br from-primary/5 via-background to-accent/5 py-20 sm:py-28">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <Badge variant="outline" className="mb-6 rounded-full border-primary/30 bg-primary/5 text-primary">
              Zona Norte de Anzoátegui · Barcelona · Lechería · Pto. La Cruz
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Enfermería profesional{" "}
              <span className="text-primary">a domicilio</span>{" "}
              cuando la necesites
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Conectamos pacientes con enfermeras calificadas de forma rápida y
              segura. Agenda tu servicio en minutos, sin complicaciones.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Button asChild size="lg" className="rounded-full px-8 shadow-lg shadow-primary/25">
                <Link href="/solicitar">
                  Solicitar servicio
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full px-8">
                <Link href="/login">Soy profesional</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <ScrollReveal>
              <h2 className="text-center text-2xl font-bold sm:text-3xl">
                ¿Por qué elegir SGE?
              </h2>
            </ScrollReveal>
            <div className="mt-10 grid gap-6 sm:grid-cols-3 reveal-stagger">
              {features.map((f, i) => (
                <ScrollReveal key={f.title} delay={i * 80} variant="scale">
                  <Card className="border-border/60 text-center transition-shadow hover:shadow-md h-full">
                    <CardContent className="pt-8 pb-7 px-6">
                      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                        <f.icon className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="font-semibold">{f.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{f.description}</p>
                    </CardContent>
                  </Card>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold sm:text-3xl">Lo que dicen nuestros clientes</h2>
                <p className="mt-2 text-muted-foreground text-sm">
                  Opiniones verificadas de pacientes y familiares atendidos por el equipo SGE.
                </p>
              </div>
            </ScrollReveal>

            <div
              className={
                useCenteredTestimonialsLayout
                  ? "mx-auto flex max-w-3xl flex-wrap justify-center gap-4 reveal-stagger"
                  : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 reveal-stagger"
              }
            >
              {testimonials.map((t, i) => (
                <ScrollReveal key={`${t.authorName}-${i}`} delay={i * 80}>
                  <Card
                    className={`h-full border-border/70 bg-background/80 backdrop-blur-sm ${
                      useCenteredTestimonialsLayout ? "w-full max-w-md" : ""
                    }`}
                  >
                    <CardContent className="pt-6 pb-6 px-5 space-y-3">
                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${idx < t.rating ? "fill-amber-500" : "fill-transparent text-muted-foreground"}`}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">"{t.quote}"</p>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{t.authorName}</p>
                        {t.roleLabel ? <p className="text-xs text-muted-foreground">{t.roleLabel}</p> : null}
                      </div>
                    </CardContent>
                  </Card>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Services table */}
        <section className="bg-muted/40 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold sm:text-3xl">Tabulador de servicios</h2>
                <p className="mt-2 text-muted-foreground text-sm">
                  Precios basados en U.P.E. · Turno diurno · 3 USD por U.P.E.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={100}>
              <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-semibold">Servicio</th>
                    <th className="px-4 py-3 text-center font-semibold">Duración</th>
                    <th className="px-4 py-3 text-center font-semibold">U.P.E.</th>
                    <th className="px-4 py-3 text-right font-semibold text-primary">Desde (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {services.map((s) => (
                    <tr key={s.name} className="transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3.5 font-medium">
                        <div className="flex items-center gap-2">
                          {s.imageUrl ? (
                            <span className="relative h-9 w-12 overflow-hidden rounded border bg-muted">
                              <Image src={s.imageUrl} alt={s.name} fill className="object-cover" />
                            </span>
                          ) : null}
                          <span>{s.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center text-muted-foreground">{s.time}</td>
                      <td className="px-4 py-3.5 text-center text-accent font-medium">{s.upe}</td>
                      <td className="px-4 py-3.5 text-right font-bold text-primary">
                        {s.usd != null ? `$${s.usd}` : "Cotizar"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </ScrollReveal>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              * Turno nocturno tiene recargo. Precio final confirmado al asignar enfermera.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
            <ScrollReveal variant="scale">
              <div className="rounded-2xl bg-primary/5 border border-primary/20 p-8 sm:p-12">
              <Stethoscope className="mx-auto mb-4 h-10 w-10 text-primary" />
              <h2 className="text-2xl font-bold">¿Necesitas un servicio ahora?</h2>
              <p className="mt-3 text-muted-foreground">
                Completa el formulario en menos de 2 minutos. Nuestro equipo confirma disponibilidad y te contacta por WhatsApp.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                <Button asChild size="lg" className="rounded-full">
                  <Link href="/solicitar">Solicitar ahora</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-full gap-2">
                  <a href="https://wa.me/" target="_blank" rel="noopener noreferrer">
                    <Phone className="h-4 w-4" />
                    Contactar por WhatsApp
                  </a>
                </Button>
              </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>
  );
}

