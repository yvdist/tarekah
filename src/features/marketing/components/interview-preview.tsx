"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "room", label: "Ruang simulasi" },
  { id: "rubric", label: "Rubrik evaluasi" },
] as const;

export function InterviewPreview() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("room");

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className="inline-block size-2 rounded-full bg-primary"
            aria-hidden
          />
          <span>Segmen 2/4 · Pendalaman Proyek CV</span>
        </div>
        <div
          role="tablist"
          aria-label="Pratinjau AI Interviewer"
          className="inline-flex gap-1 rounded-md bg-muted p-0.5"
        >
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                tab === item.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "room" ? (
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Interviewer</span>
            <p className="leading-relaxed">
              Di CV kamu tertulis memimpin migrasi API ke skema baru tanpa
              downtime. Bagaimana cara kamu memastikan data tetap konsisten saat
              dua versi berjalan bersamaan?
            </p>
          </div>
          <div className="rounded-md border bg-muted/40 p-3">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Scratchpad / Kode
            </p>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground">
              {`1. Dual-write ke tabel baru\n2. Backfill batch per 5.000 baris\n3. Shadow read sebelum switch`}
            </pre>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between gap-2 rounded-md border p-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-medium">Relevansi CV &amp; posisi</span>
              <span className="text-xs text-muted-foreground">
                Menjelaskan strategi dual-write dan shadow read dari pengalaman
                nyata.
              </span>
            </div>
            <Badge>Kuat</Badge>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-md border p-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-medium">Struktur &amp; STAR</span>
              <span className="text-xs text-muted-foreground">
                Tambahkan metrik waktu atau error rate setelah migrasi selesai.
              </span>
            </div>
            <Badge variant="secondary">Cukup</Badge>
          </div>
        </div>
      )}
    </div>
  );
}
