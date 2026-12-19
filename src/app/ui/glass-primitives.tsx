import type { HTMLAttributes } from "react";

// Presentation only: callers retain their own data, forms and event handlers.
export function GlassPanel({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`glass-panel ${className}`} {...props} />;
}

export function GlassWell({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`glass-well ${className}`} {...props} />;
}

export function GlassStatus({
  tone = "info",
  className = "",
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, "role"> & {
  tone?: "info" | "success" | "warning" | "error";
}) {
  return <div className={`glass-status ${className}`} data-tone={tone} role={tone === "error" ? "alert" : "status"} {...props} />;
}
