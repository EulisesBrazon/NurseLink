"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { PriceDisplay } from "@/components/ui/price-display";
import { cn } from "@/lib/utils";
import { Calendar, User, Clock, Mail } from "lucide-react";
import type { ServiceStatus } from "@/components/ui/status-badge";

interface Service {
  _id?: string;
  id?: string;
  patientName?: string;
  patientId?: string;
  nurseName?: string;
  nurseEmail?: string;
  scheduledDate?: string | Date;
  shift?: "diurno" | "nocturno";
  status?: ServiceStatus;
  totalUSD?: number;
  totalVES?: number;
  totalUpe?: number;
}

interface ServiceCardProps {
  service: Service;
  onView?: (id: string) => void;
  onAssign?: (id: string) => void;
  footer?: React.ReactNode;
  className?: string;
}

export function ServiceCard({ service, onView, onAssign, footer, className }: ServiceCardProps) {
  const { _id, id, patientName, patientId, nurseName, nurseEmail, scheduledDate, shift, status } = service;
  const serviceId = _id ?? id ?? "";

  const dateStr = scheduledDate
    ? new Date(scheduledDate).toLocaleDateString("es-VE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Sin fecha";

  const timeStr = scheduledDate
    ? new Date(scheduledDate).toLocaleTimeString("es-VE", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <Card className={cn("transition-shadow hover:shadow-md", className)}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-sm font-semibold truncate">
                {patientName ?? String(patientId ?? "Paciente")}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {nurseEmail
                  ? `Enfermera: ${nurseName ? `${nurseName} - ` : ""}${nurseEmail}`
                  : "Enfermera: sin asignar"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {dateStr}
              </span>
              {timeStr && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeStr}
                </span>
              )}
              {shift && (
                <span className="capitalize rounded-full bg-muted px-2 py-0.5 text-xs">
                  {shift}
                </span>
              )}
            </div>
            {(service.totalUSD != null || service.totalUpe != null) && (
              <PriceDisplay
                usd={service.totalUSD}
                ves={service.totalVES}
                upe={service.totalUpe}
                size="sm"
              />
            )}
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <StatusBadge status={status ?? "pending"} />
            <div className="flex gap-1.5">
              {onView && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => onView(serviceId)}
                >
                  Ver
                </Button>
              )}
              {onAssign && status === "pending" && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => onAssign(serviceId)}
                >
                  Asignar
                </Button>
              )}
            </div>
          </div>
        </div>

        {footer ? <div className="mt-3 border-t pt-3">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}

export default ServiceCard;
