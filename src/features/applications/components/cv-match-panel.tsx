"use client";

import { MessagesSquare, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { analyzeApplicationCvAction } from "../actions";
import type { StoredCvAnalysis } from "../cv-match";

export function CvMatchPanel({
  applicationId,
  hasJobDescription,
  cvDocumentId,
  cvHasContent,
  initialAnalysis,
}: {
  applicationId: string;
  hasJobDescription: boolean;
  cvDocumentId: string | null;
  cvHasContent: boolean;
  initialAnalysis: StoredCvAnalysis | null;
}) {
  const [analysis, setAnalysis] = useState<StoredCvAnalysis | null>(
    initialAnalysis,
  );
  const [notConfigured, setNotConfigured] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!hasJobDescription) {
    return (
      <p className="text-sm text-muted-foreground">
        Tambahkan deskripsi pekerjaan lewat tombol Edit untuk melihat kecocokan
        CV dengan lowongan ini.
      </p>
    );
  }

  if (!cvDocumentId || !cvHasContent) {
    return (
      <div className="flex flex-col items-start gap-2.5 text-sm text-muted-foreground">
        <p>
          {!cvDocumentId
            ? "Tautkan versi CV di lamaran ini lewat tombol Edit untuk membandingkannya dengan deskripsi pekerjaan."
            : "CV yang tertaut belum punya teks. Ekstrak dari PDF atau tempel teksnya agar AI bisa menganalisis kecocokan."}
        </p>
        <Link
          href={
            !cvDocumentId ? `/applications/${applicationId}/edit` : "/documents"
          }
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {!cvDocumentId ? "Pilih CV di Edit" : "Isi teks CV di Dokumen"}
        </Link>
      </div>
    );
  }

  function runAnalysis() {
    setNotConfigured(false);

    startTransition(async () => {
      try {
        const result = await analyzeApplicationCvAction(applicationId);

        if (!result.ok) {
          toast.error(result.message);
          return;
        }

        if (result.data.status === "not_configured") {
          setNotConfigured(true);
          return;
        }

        setAnalysis(result.data.analysis);
        toast.success("Analisis kecocokan selesai");
      } catch {
        toast.error("Analisis gagal dijalankan. Coba lagi.");
      }
    });
  }

  const cvChanged = analysis !== null && analysis.documentId !== cvDocumentId;

  return (
    <div className="flex flex-col gap-4 text-sm">
      {notConfigured ? (
        <p className="text-muted-foreground">
          Belum ada key AI yang aktif. Atur dulu di{" "}
          <Link
            href="/settings#ai"
            className="text-foreground underline underline-offset-4"
          >
            Pengaturan
          </Link>{" "}
          untuk menganalisis kecocokan CV.
        </p>
      ) : null}

      {analysis ? (
        <>
          {cvChanged ? (
            <p className="text-xs text-kunyit-tua">
              CV yang tertaut berubah sejak analisis terakhir. Kamu bisa
              menganalisis ulang.
            </p>
          ) : null}

          {analysis.result.alignedPoints.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xs text-muted-foreground">
                Yang sudah selaras
              </h3>
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {analysis.result.alignedPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {analysis.result.gaps.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xs text-muted-foreground">
                Area gap untuk disiapkan
              </h3>
              <ul className="flex flex-col gap-2">
                {analysis.result.gaps.map((gap) => (
                  <li
                    key={gap.topic}
                    className="rounded-md border bg-muted/40 px-3 py-2"
                  >
                    <p className="font-medium">{gap.topic}</p>
                    <p className="text-xs text-muted-foreground">
                      {gap.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {analysis.result.cvRefinements.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xs text-muted-foreground">
                Saran penajaman CV
              </h3>
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {analysis.result.cvRefinements.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Link
              href={`/practice/simulation/new?application=${applicationId}&type=cv_deep_dive&topics=${encodeURIComponent(analysis.result.recommendedInterviewTopics)}`}
              className={buttonVariants({ size: "sm" })}
            >
              <MessagesSquare />
              Latih area gap ini di AI Interviewer
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={runAnalysis}
            >
              <Sparkles />
              {pending ? "Menganalisis…" : "Analisis ulang"}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-muted-foreground">
            Bandingkan isi CV yang tertaut dengan deskripsi pekerjaan untuk
            melihat poin kuat, area gap, dan fokus latihan interview.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={runAnalysis}
          >
            <Sparkles />
            {pending ? "Menganalisis…" : "Analisis kecocokan"}
          </Button>
        </div>
      )}
    </div>
  );
}
