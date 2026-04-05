import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ServiceStatus =
  | "pending"
  | "assigned"
  | "in_progress"
  | "completed"
  | "paid"
  | "rejected";

/** @deprecated Use ServiceStatus instead */
export type Status = ServiceStatus;

const statusConfig: Record<ServiceStatus, { label: string; variant: string; dot: string }> = {
  pending: {
    label: "Pendiente",
    variant: "bg-warning/15 text-warning border-warning/30",
    dot: "bg-warning",
  },
  assigned: {
    label: "Asignado",
    variant: "bg-info/15 text-info border-info/30",
    dot: "bg-info",
  },
  in_progress: {
    label: "En curso",
    variant: "bg-primary/15 text-primary border-primary/30",
    dot: "bg-primary",
  },
  completed: {
    label: "Completado",
    variant: "bg-success/15 text-success border-success/30",
    dot: "bg-success",
  },
  paid: {
    label: "Pagado",
    variant: "bg-success/20 text-success border-success/40",
    dot: "bg-success",
  },
  rejected: {
    label: "Rechazado",
    variant: "bg-destructive/15 text-destructive border-destructive/30",
    dot: "bg-destructive",
  },
};

interface StatusBadgeProps {
  status: ServiceStatus;
  withDot?: boolean;
  className?: string;
}

export function StatusBadge({ status, withDot = true, className }: StatusBadgeProps) {
  const config = statusConfig[status] ?? statusConfig.pending;
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 rounded-full font-medium border", config.variant, className)}
    >
      {withDot && (
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", config.dot)} />
      )}
      {config.label}
    </Badge>
  );
}

export default StatusBadge;
