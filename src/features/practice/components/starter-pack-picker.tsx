"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { importStarterPackAction } from "../actions";
import { STARTER_PACKS, type StarterPackId } from "../starter-packs";

export function StarterPackPicker() {
  const [activePack, setActivePack] = useState<StarterPackId | null>(null);
  const [pending, startTransition] = useTransition();

  function handleImport(packId: StarterPackId) {
    setActivePack(packId);

    startTransition(async () => {
      try {
        const result = await importStarterPackAction(packId);

        if (!result.ok) {
          toast.error(result.message);
          return;
        }

        const { created, skipped } = result.data;

        if (created > 0) {
          toast.success(`${created} pertanyaan pemula ditambahkan`, {
            description:
              skipped > 0 ? `${skipped} sudah ada, jadi dilewati.` : undefined,
          });
        } else {
          toast.info("Semua pertanyaan dari paket ini sudah ada di bankmu.");
        }
      } catch {
        toast.error("Paket pertanyaan gagal dimuat. Coba lagi.");
      } finally {
        setActivePack(null);
      }
    });
  }

  return (
    <div className="grid gap-3 text-left sm:grid-cols-2">
      {STARTER_PACKS.map((pack) => {
        const loading = pending && activePack === pack.id;

        return (
          <div
            key={pack.id}
            className="flex flex-col justify-between gap-3 rounded-lg border bg-card p-4"
          >
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">{pack.title}</p>
              <p className="text-xs text-muted-foreground">
                {pack.description}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="font-figure text-xs text-muted-foreground">
                {pack.items.length} pertanyaan
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => handleImport(pack.id)}
              >
                <Plus />
                {loading ? "Memuat…" : "Muat paket"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
