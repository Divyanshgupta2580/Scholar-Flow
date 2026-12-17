"use client";

import type { ReactNode } from "react";

interface ShinyTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * React Bits-style ShinyText with a subtle moving light sweep across dark-mode copy.
 */
export function ShinyText({ children, className = "" }: ShinyTextProps) {
  return <span className={`sf-shiny-text inline-block ${className}`}>{children}</span>;
}
