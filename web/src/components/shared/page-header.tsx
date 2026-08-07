"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { motion } from "framer-motion";

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}) {
  const pathname = usePathname();
  const crumbs = breadcrumbs ?? defaultCrumbs(pathname);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-xs text-muted-foreground">
          <Link href="/dashboard" className="flex items-center gap-1 transition-colors hover:text-foreground">
            <Home className="h-3 w-3" />
          </Link>
          {crumbs.map((c, i) => (
            <React.Fragment key={c.label}>
              <ChevronRight className="h-3 w-3 opacity-50" />
              {c.href && i < crumbs.length - 1 ? (
                <Link href={c.href} className="transition-colors hover:text-foreground">
                  {c.label}
                </Link>
              ) : (
                <span className="font-medium text-foreground">{c.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
        <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </motion.div>
  );
}

function defaultCrumbs(pathname: string): { label: string; href?: string }[] {
  const parts = pathname.split("/").filter(Boolean).slice(1);
  const crumbs: { label: string; href?: string }[] = [{ label: "Workspace", href: "/dashboard" }];
  parts.forEach((p, i) => {
    crumbs.push({
      label: p
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      href: i < parts.length - 1 ? `/${parts.slice(0, i + 2).join("/")}` : undefined,
    });
  });
  return crumbs;
}
