"use client";
import { useInView } from "@/hooks/useInView";
import { cn } from "@/lib/utils";
import type { ElementType, ReactNode } from "react";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "left" | "scale";
  delay?: number;
  as?: ElementType;
}

export function ScrollReveal({
  children,
  className,
  variant = "default",
  delay = 0,
  as: Tag = "div",
}: ScrollRevealProps) {
  const { ref, inView } = useInView<HTMLDivElement>();

  const variantClass = {
    default: "reveal",
    left: "reveal-left",
    scale: "reveal-scale",
  }[variant];

  return (
    <Tag
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(variantClass, inView && "in-view", className)}
    >
      {children}
    </Tag>
  );
}
