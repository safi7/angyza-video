"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button, LinkButton } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold">{t("pageError")}</h1>
      <p className="mt-2 max-w-md text-muted">{t("pageErrorBody")}</p>
      <div className="mt-6 flex gap-3">
        <Button icon={<RotateCcw className="size-4" />} onClick={reset}>
          {t("tryAgain")}
        </Button>
        <LinkButton href="/" variant="secondary">
          {t("goHome")}
        </LinkButton>
      </div>
      {error.digest && <p className="mt-6 text-xs text-muted">{t("reference", { digest: error.digest })}</p>}
    </div>
  );
}
