"use client";

import { Cookie } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { hubOrigin } from "@/lib/hub-auth";
import { cn } from "@/lib/utils";
import { OPEN_CONSENT_EVENT, REGION_READY_EVENT, consentState, ensureRegion, setConsent } from "./consent-state";

/**
 * Same consent UX as the hub. Choice is stored on .angyza.com so it applies to every Angyza site.
 */
export function ConsentBanner() {
  const t = useTranslations("consent");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let settled = document.cookie.includes("az_region=");
    const show = () => {
      const s = consentState();
      const known = settled || document.cookie.includes("az_region=");
      setOpen(known && s.mustAsk && !s.choice);
    };
    show();
    void ensureRegion().finally(() => {
      settled = true;
      show();
    });
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    window.addEventListener(REGION_READY_EVENT, show);
    return () => {
      window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
      window.removeEventListener(REGION_READY_EVENT, show);
    };
  }, []);

  if (!open) return null;
  const choose = (c: "granted" | "denied") => {
    setConsent(c);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="consent-title"
      aria-describedby="consent-body"
      className={cn(
        "fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl animate-fade-up rounded-card border border-border bg-surface p-5 shadow-float sm:inset-x-6 sm:bottom-6",
      )}
    >
      <div className="flex gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-card bg-brand-soft text-brand">
          <Cookie className="size-5" />
        </span>
        <div className="min-w-0">
          <p id="consent-title" className="font-semibold text-ink">
            {t("title")}
          </p>
          <p id="consent-body" className="mt-1 text-sm leading-relaxed text-muted">
            {t("body")}{" "}
            <a href={`${hubOrigin()}/cookies`} className="font-medium text-brand underline underline-offset-2">
              {t("policy")}
            </a>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => choose("granted")}>
              {t("accept")}
            </button>
            <button type="button" className={buttonClass("secondary", "sm")} onClick={() => choose("denied")}>
              {t("reject")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
