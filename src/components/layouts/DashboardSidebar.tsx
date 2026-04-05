"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import ThemeToggle from "@/components/layouts/ThemeToggle";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  UserRound,
  CreditCard,
  BriefcaseMedical,
  HandCoins,
  FileText,
  MessageSquare,
  LogOut,
  Stethoscope,
} from "lucide-react";

const navigation = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/solicitudes", label: "Solicitudes", icon: ClipboardList },
  { href: "/dashboard/servicios", label: "Servicios", icon: BriefcaseMedical },
  { href: "/dashboard/fees", label: "Fees", icon: HandCoins },
  { href: "/dashboard/legal", label: "Legal", icon: FileText },
  { href: "/dashboard/testimonios", label: "Testimonios", icon: MessageSquare },
  { href: "/dashboard/pacientes", label: "Pacientes", icon: UserRound },
  { href: "/dashboard/enfermeras", label: "Enfermeras", icon: Users },
  { href: "/dashboard/pagos", label: "Pagos", icon: CreditCard },
];

export default function DashboardSidebar() {
  const pathname = usePathname();

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (_) {}
    localStorage.removeItem("access");
    localStorage.removeItem("role");
    localStorage.removeItem("tenantId");
    localStorage.removeItem("userName");
    window.location.href = "/login";
  }

  return (
    <div className="flex h-full flex-col gap-1 py-4">
      {/* Brand */}
      <div className="mb-4 flex items-center gap-2.5 px-3">
        <div className="rounded-lg bg-primary p-1.5">
          <Stethoscope className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="font-bold text-primary">SGE</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5">
        {navigation.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-primary"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-sidebar-primary" : "text-muted-foreground"
                )}
              />
              {label}
            </Link>
          );
        })}
      </nav>

      <Separator className="my-2 md:hidden" />

      {/* Mobile quick actions */}
      <div className="px-3 md:hidden">
        <div className="mb-2 flex items-center justify-between rounded-lg border border-border/70 bg-background/30 px-3 py-2">
          <span className="text-sm text-muted-foreground">Tema</span>
          <ThemeToggle className="h-8 w-8" />
        </div>
      </div>

      {/* Mobile logout at the bottom */}
      <button
        type="button"
        onClick={handleLogout}
        className="mt-auto mx-3 flex h-10 items-center justify-center gap-2 rounded-lg border border-border/70 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive md:hidden"
        aria-label="Cerrar sesión"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        Cerrar sesión
      </button>
    </div>
  );
}

