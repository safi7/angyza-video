"use client";

import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/** Button or link that opens the editor (optionally in a task mode) and sends `video_page_cta`. */
export function OpenEditor({
  tool,
  page,
  placement,
  children,
  variant = "primary",
  size = "lg",
  className,
  plain = false,
}: {
  tool?: string;
  page: string;
  placement: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  className?: string;
  plain?: boolean;
}) {
  const href = tool && tool !== "edit" ? { pathname: "/editor", query: { tool } } : "/editor";
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={() => trackVideo("video_page_cta", { page, placement, tool: tool ?? "edit" })}
      className={plain ? className : cn(buttonClass(variant, size), className)}
    >
      {children}
    </Link>
  );
}
