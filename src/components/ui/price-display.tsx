import { cn } from "@/lib/utils";

interface PriceDisplayProps {
  usd?: number | null;
  ves?: number | null;
  upe?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: { price: "text-sm font-semibold", label: "text-xs", upe: "text-xs" },
  md: { price: "text-base font-bold", label: "text-xs", upe: "text-sm" },
  lg: { price: "text-2xl font-bold", label: "text-sm", upe: "text-base" },
};

export function PriceDisplay({ usd, ves, upe, size = "md", className }: PriceDisplayProps) {
  const s = sizeMap[size];
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-1", className)}>
      {usd != null && (
        <span className={cn(s.price, "text-primary")}>
          ${usd.toFixed(2)}
          <span className={cn(s.label, "ml-0.5 text-muted-foreground font-normal")}>USD</span>
        </span>
      )}
      {ves != null && (
        <span className={cn(s.price, "text-muted-foreground")}>
          Bs.{ves.toLocaleString("es-VE", { maximumFractionDigits: 2 })}
          <span className={cn(s.label, "ml-0.5 font-normal")}>VES</span>
        </span>
      )}
      {upe != null && (
        <span className={cn(s.upe, "text-accent font-medium")}>
          {upe} U.P.E.
        </span>
      )}
    </div>
  );
}

export default PriceDisplay;
