"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  ClipboardList,
  CalendarClock,
  LogOut,
  Stethoscope,
} from "lucide-react";

const navigation = [
  { href: "/enfermera", label: "Mi resumen", icon: LayoutDashboard, exact: true },
  { href: "/enfermera/mis-servicios", label: "Mis servicios", icon: ClipboardList },
  { href: "/enfermera/horario", label: "Mi horario", icon: CalendarClock },
];

export default function NurseSidebar() {
  const pathname = usePathname();

  async function handleLogout() {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch (_) {}
    localStorage.removeItem("access");
    localStorage.removeItem("role");
    localStorage.removeItem("tenantId");
    localStorage.removeItem("userName");
    window.location.href = "/login";
  }

  return (
    <div className="flex h-full flex-col gap-1 py-4">
      <div className="mb-4 flex items-center gap-2.5 px-3">
        <div className="rounded-lg bg-primary p-1.5">
          <Stethoscope className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="font-bold text-primary">SGE</span>
      </div>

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
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-sidebar-primary" : "text-muted-foreground")} />
              {label}
            </Link>
          );
        })}
      </nav>

      <Separator className="my-2" />

      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        Cerrar sesión
      </button>
    </div>
  );
}
