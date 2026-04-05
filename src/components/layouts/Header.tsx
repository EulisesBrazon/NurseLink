"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Stethoscope, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/layouts/ThemeToggle";
import { usePathname } from "next/navigation";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import AdminSidebar from "@/components/layouts/AdminSidebar";
import NurseSidebar from "@/components/layouts/NurseSidebar";

const navLinks = [
  { href: "/", label: "Inicio" },
  { href: "/solicitar", label: "Solicitar servicio" },
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [initials, setInitials] = useState("U");

  const isDashboardRoute = pathname?.startsWith("/dashboard");
  const isAdminRoute = pathname?.startsWith("/admin");
  const isNurseRoute = pathname?.startsWith("/enfermera");
  const isBackofficeRoute = Boolean(isDashboardRoute || isAdminRoute || isNurseRoute);

  useEffect(() => {
    const access = localStorage.getItem("access");
    setIsAuthenticated(Boolean(access));

    const name = localStorage.getItem("userName") || "";
    if (!name.trim()) {
      setInitials("U");
      return;
    }

    const parts = name.trim().split(" ").filter(Boolean);
    setInitials(
      parts.length >= 2
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : parts[0].slice(0, 2).toUpperCase()
    );
  }, [pathname]);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (_) {}

    localStorage.removeItem("access");
    localStorage.removeItem("role");
    localStorage.removeItem("tenantId");
    localStorage.removeItem("userName");
    setOpen(false);
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 font-bold text-primary">
            <div className="rounded-lg bg-primary p-1.5">
              <Stethoscope className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg tracking-tight">SGE</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden sm:flex items-center gap-1">
            <Link
              href="/"
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/10 hover:text-foreground"
            >
              Inicio
            </Link>
            <Link
              href="/solicitar"
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/10 hover:text-foreground"
            >
              Solicitar servicio
            </Link>
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <Avatar className="h-8 w-8 cursor-pointer">
                  <AvatarFallback className="bg-primary/15 text-primary text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <Button size="sm" variant="outline" className="ml-2" onClick={handleLogout}>
                  Cerrar sesión
                </Button>
              </>
            ) : (
              <Button asChild size="sm" className="ml-2">
                <Link href="/login">Acceder</Link>
              </Button>
            )}
          </nav>

          {/* Mobile menu toggle */}
          {isBackofficeRoute ? (
            <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
              <SheetTrigger asChild>
                <button
                  className="sm:hidden rounded-md p-2 text-muted-foreground hover:bg-muted"
                  aria-label="Abrir menú"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 bg-sidebar p-0" aria-label="Menú de navegación">
                {isAdminRoute ? <AdminSidebar /> : isNurseRoute ? <NurseSidebar /> : <DashboardSidebar />}
              </SheetContent>
            </Sheet>
          ) : (
            <button
              className="sm:hidden rounded-md p-2 text-muted-foreground hover:bg-muted"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>

        {/* Mobile nav */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-200 sm:hidden",
            !isBackofficeRoute && open ? "max-h-48 pb-4" : "max-h-0"
          )}
        >
          <nav className="flex flex-col gap-1 pt-2">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
              >
                {l.label}
              </Link>
            ))}
            <div className="px-3 py-1">
              <ThemeToggle />
            </div>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted"
              >
                Cerrar sesión
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
              >
                Acceder
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}

