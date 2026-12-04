"use client";

import { CheckCircle2, Circle, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { dismissOnboardingAction } from "@/features/settings/actions";
import { cn } from "@/lib/utils";

export type OnboardingStep = {
  id: string;
  label: string;
  hint: string;
  href: string;
  done: boolean;
};

export function OnboardingChecklist({
  steps,
}: {
  steps: ReadonlyArray<OnboardingStep>;
}) {
  const [hidden, setHidden] = useState(false);
  const [pending, startTransition] = useTransition();

  if (hidden || steps.every((step) => step.done)) {
    return null;
  }

  const completed = steps.filter((step) => step.done).length;

  function dismiss() {
    setHidden(true);

    startTransition(async () => {
      try {
        await dismissOnboardingAction();
      } catch {
        setHidden(false);
        toast.error("Gagal menyembunyikan panduan.");
      }
    });
  }

  return (
    <Panel
      title="Mulai cepat di Tarékah"
      hint={
        <>
          <span className="font-figure">{completed}</span>/{steps.length}{" "}
          selesai
        </>
      }
      action={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={dismiss}
          aria-label="Sembunyikan panduan mulai cepat"
        >
          <X />
          Sembunyikan
        </Button>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {steps.map((step) => (
          <li key={step.id}>
            <Link
              href={step.href}
              className={cn(
                "flex items-start gap-3 rounded-md border p-3 text-sm transition-colors hover:bg-muted/50",
                step.done && "opacity-70",
              )}
            >
              {step.done ? (
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden
                />
              ) : (
                <Circle
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              )}
              <span className="flex flex-col gap-0.5">
                <span
                  className={cn(
                    "font-medium",
                    step.done && "line-through decoration-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
                <span className="text-xs text-muted-foreground">
                  {step.hint}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
