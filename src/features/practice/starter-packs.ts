import { eq } from "drizzle-orm";
import { z } from "zod";
import { questions } from "@/db/schema";
import type { QuestionCategory } from "@/db/schema/enum-values";
import type { Database } from "@/features/questions/data";
import { normalizeQuestionText } from "./same-question";

export type StarterPack = {
  id: "general_hr" | "software_eng" | "product_design" | "data_business";
  title: string;
  description: string;
  items: ReadonlyArray<{ text: string; category: QuestionCategory }>;
};

export const STARTER_PACKS: ReadonlyArray<StarterPack> = [
  {
    id: "general_hr",
    title: "HR & Behavioral (Semua profesi)",
    description:
      "Pertanyaan pembuka, motivasi, konflik tim, kegagalan, dan kepemilikan kerja.",
    items: [
      {
        text: "Ceritakan tentang dirimu dan mengapa kamu tertarik melamar posisi ini.",
        category: "hr_general",
      },
      {
        text: "Ceritakan satu proyek atau pencapaian yang paling kamu banggakan dan bagaimana kamu mengukurnya.",
        category: "behavioral",
      },
      {
        text: "Pernahkah kamu berbeda pendapat dengan rekan kerja atau atasan? Bagaimana kamu menyelesaikannya?",
        category: "behavioral",
      },
      {
        text: "Ceritakan saat kamu melakukan kesalahan di pekerjaan dan apa yang berubah setelahnya.",
        category: "behavioral",
      },
      {
        text: "Bagaimana caramu memprioritaskan tugas saat semua deadline datang bersamaan?",
        category: "behavioral",
      },
      {
        text: "Ceritakan pengalaman bekerja dalam situasi yang belum jelas kebutuhannya.",
        category: "behavioral",
      },
      {
        text: "Apa yang kamu cari dari lingkungan kerja dan tim di tempat barumu nanti?",
        category: "hr_general",
      },
      {
        text: "Mengapa kamu berencana meninggalkan pekerjaanmu saat ini (atau terakhir)?",
        category: "hr_general",
      },
    ],
  },
  {
    id: "software_eng",
    title: "Software Engineering & System Design",
    description:
      "Debugging produksi, trade-off arsitektur, API, database, dan kolaborasi teknis.",
    items: [
      {
        text: "Ceritakan bug atau insiden produksi tersulit yang pernah kamu tangani dan bagaimana proses debugging-nya.",
        category: "general_technical",
      },
      {
        text: "Bagaimana caramu menimbang trade-off antara kecepatan rilis dan utang teknis (technical debt)?",
        category: "general_technical",
      },
      {
        text: "Ceritakan keputusan arsitektur atau refactoring besar yang pernah kamu pimpin.",
        category: "system_design",
      },
      {
        text: "Bagaimana pendekatanmu dalam merancang API atau skema database agar tetap mudah berevolusi?",
        category: "technical_backend",
      },
      {
        text: "Bagaimana kamu memastikan performa dan aksesibilitas aplikasi di sisi pengguna tetap terjaga?",
        category: "technical_frontend",
      },
      {
        text: "Bagaimana caramu merancang sistem notifikasi atau antrean yang tahan lonjakan trafik?",
        category: "system_design",
      },
      {
        text: "Bagaimana kamu melakukan code review agar konstruktif dan menjaga kualitas tim?",
        category: "behavioral",
      },
      {
        text: "Jika kamu mengintegrasikan LLM ke fitur produk, bagaimana kamu mengevaluasi kualitas dan biayanya?",
        category: "ai_llm",
      },
    ],
  },
  {
    id: "product_design",
    title: "Product Management & UI/UX Design",
    description:
      "Discovery pengguna, prioritas roadmap, metrik produk, dan trade-off desain.",
    items: [
      {
        text: "Ceritakan fitur yang pernah kamu rancang dari riset awal hingga rilis, beserta dampaknya.",
        category: "product_design",
      },
      {
        text: "Bagaimana caramu menentukan prioritas saat engineering terbatas sementara permintaan stakeholder banyak?",
        category: "product_design",
      },
      {
        text: "Ceritakan saat data atau riset pengguna mematahkan asumsi awalmu tentang suatu produk.",
        category: "behavioral",
      },
      {
        text: "Bagaimana kamu mendefinisikan metrik keberhasilan untuk fitur yang baru diluncurkan?",
        category: "product_design",
      },
      {
        text: "Jika retensi pengguna baru turun di minggu pertama, langkah investigasi apa yang kamu lakukan?",
        category: "product_design",
      },
      {
        text: "Bagaimana kamu menjaga keselarasan antara kebutuhan bisnis, pengalaman pengguna, dan batasan teknis?",
        category: "behavioral",
      },
      {
        text: "Ceritakan pengalaman melakukan usability testing dan perubahan desain paling berarti dari sesi tersebut.",
        category: "product_design",
      },
      {
        text: "Produk digital apa yang menurutmu paling baik pengalamannya akhir-akhir ini, dan apa yang akan kamu perbaiki?",
        category: "product_design",
      },
    ],
  },
  {
    id: "data_business",
    title: "Data, Analytics & Business Ops",
    description:
      "Pemecahan masalah berbasis data, desain eksperimen, dan komunikasi ke stakeholder.",
    items: [
      {
        text: "Ceritakan analisis data yang menghasilkan keputusan bisnis atau perubahan proses nyata.",
        category: "data_analytics",
      },
      {
        text: "Bagaimana caramu memastikan kualitas dan keakuratan data sebelum dipakai mengambil keputusan?",
        category: "data_analytics",
      },
      {
        text: "Bagaimana kamu menjelaskan temuan teknis atau statistik yang kompleks kepada stakeholder non-teknis?",
        category: "behavioral",
      },
      {
        text: "Ceritakan saat kamu harus membuat rekomendasi dengan data yang belum lengkap atau berantakan.",
        category: "data_analytics",
      },
      {
        text: "Bagaimana cara kamu merancang eksperimen atau A/B test agar hasilnya bisa dipercaya?",
        category: "data_analytics",
      },
      {
        text: "Metrik apa yang paling penting untuk memantau kesehatan bisnis SaaS atau marketplace?",
        category: "data_analytics",
      },
      {
        text: "Ceritakan proses operasional manual yang pernah kamu otomasi atau sederhanakan.",
        category: "behavioral",
      },
      {
        text: "Bagaimana kamu menangani permintaan laporan mendadak saat sedang mengerjakan proyek analisis utama?",
        category: "behavioral",
      },
    ],
  },
];

export const starterPackIdSchema = z.enum([
  "general_hr",
  "software_eng",
  "product_design",
  "data_business",
]);

export type StarterPackId = z.infer<typeof starterPackIdSchema>;

// Inserts starter questions for the user, skipping duplicates already in bank.
export async function importStarterPack(
  db: Database,
  userId: string,
  packId: StarterPackId,
): Promise<{ created: number; skipped: number }> {
  const pack = STARTER_PACKS.find((item) => item.id === packId);

  if (!pack) {
    return { created: 0, skipped: 0 };
  }

  return db.transaction(async (tx) => {
    const existing = await tx
      .select({ text: questions.text })
      .from(questions)
      .where(eq(questions.userId, userId));
    const known = new Set(
      existing.map((row) => normalizeQuestionText(row.text)),
    );

    const fresh: Array<{
      userId: string;
      text: string;
      category: QuestionCategory;
      source: "manual";
      readiness: "not_ready";
    }> = [];

    for (const item of pack.items) {
      const key = normalizeQuestionText(item.text);

      if (!known.has(key)) {
        known.add(key);
        fresh.push({
          userId,
          text: item.text,
          category: item.category,
          source: "manual",
          readiness: "not_ready",
        });
      }
    }

    if (fresh.length > 0) {
      await tx.insert(questions).values(fresh);
    }

    return {
      created: fresh.length,
      skipped: pack.items.length - fresh.length,
    };
  });
}
