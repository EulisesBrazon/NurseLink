"use client";
import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PriceDisplay } from "@/components/ui/price-display";
import { CreditCard, CheckCircle2, Clock, XCircle } from "lucide-react";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h["authorization"] = `Bearer ${token}`;
  return h;
}

const statusMap: Record<string, { label: string; icon: React.ElementType; class: string }> = {
  pending: { label: "Pendiente", icon: Clock, class: "bg-warning/15 text-warning border-warning/30" },
  approved: { label: "Aprobado", icon: CheckCircle2, class: "bg-success/15 text-success border-success/30" },
  rejected: { label: "Rechazado", icon: XCircle, class: "bg-destructive/15 text-destructive border-destructive/30" },
};

export default function PagosPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetch("/api/payments", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) { window.location.href = "/login"; return null; }
        return r.json();
      })
      .then((data) => { if (mounted && data) setItems(data?.data ?? []); })
      .catch(() => {})
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pagos</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Historial y aprobación de pagos</p>
      </div>

      {loading ? (
        <LoadingSkeleton variant="list" rows={4} />
      ) : items.length ? (
        <div className="space-y-3">
          {items.map((p) => {
            const id = String(p._id ?? p.id);
            const config = statusMap[p.status ?? "pending"] ?? statusMap.pending;
            const Icon = config.icon;
            return (
              <Card key={id} className="transition-shadow hover:shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <CreditCard className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground font-mono truncate">{id}</p>
                      <PriceDisplay usd={p.amount} size="sm" className="mt-0.5" />
                    </div>
                    <Badge
                      variant="outline"
                      className={`gap-1 rounded-full border text-xs shrink-0 ${config.class}`}
                    >
                      <Icon className="h-3 w-3" />
                      {config.label}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={CreditCard}
          title="Sin pagos registrados"
          description="Los comprobantes de pago enviados por pacientes aparecerán aquí para aprobación."
        />
      )}
    </div>
  );
}
