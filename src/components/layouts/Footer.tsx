import Link from "next/link";
import { Stethoscope, Phone, MapPin, AtSign, MessageCircle } from "lucide-react";

const services = [
  { label: "Acompañante del paciente", href: "/solicitar" },
  { label: "Cura de pie diabético", href: "/solicitar" },
  { label: "Medicamento IV", href: "/solicitar" },
  { label: "Baño total en cama", href: "/solicitar" },
  { label: "Nebulizaciones", href: "/solicitar" },
];

const zones = ["Barcelona", "Lechería", "Puerto La Cruz", "Guanta", "Cantaura"];

const WHATSAPP_URL = "https://wa.me/584120000000";
const INSTAGRAM_URL = "https://instagram.com/sge.enfermeria";

export default function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      {/* Main grid */}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-primary p-1.5">
                <Stethoscope className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold text-primary">SGE</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Sistema de Gestión de Enfermería. Profesionales certificados a domicilio en el norte de Anzoátegui.
            </p>
            {/* Social links */}
            <div className="flex gap-3">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#25D366]/10 text-[#25D366] transition-colors hover:bg-[#25D366]/20"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E1306C]/10 text-[#E1306C] transition-colors hover:bg-[#E1306C]/20"
              >
                <AtSign className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">Servicios</h3>
            <ul className="space-y-2.5">
              {services.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Zones */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Zonas de cobertura
            </h3>
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              Norte de Anzoátegui, Venezuela
            </p>
            <ul className="space-y-1.5">
              {zones.map((z) => (
                <li key={z} className="text-sm text-muted-foreground">
                  {z}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact / WhatsApp CTA */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">Contacto</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Atención disponible todos los días. Coordinación directa por WhatsApp.
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#22c55e] hover:shadow-md active:scale-95"
            >
              <Phone className="h-4 w-4" />
              Escribir por WhatsApp
            </a>
            <div className="text-xs text-muted-foreground">
              Respuesta en menos de 30 minutos en horario laboral.
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground sm:flex-row sm:justify-between">
            <span>
              &copy; {new Date().getFullYear()} SGE — Sistema de Gestión de Enfermería. Todos los derechos reservados.
            </span>
            <div className="flex gap-4">
              <Link href="/login" className="hover:text-primary transition-colors">
                Portal profesionales
              </Link>
              <Link href="/solicitar" className="hover:text-primary transition-colors">
                Solicitar servicio
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
