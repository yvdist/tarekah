import type { Metadata } from "next";
import Link from "next/link";
import { Logo, Wordmark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { SessionLink } from "@/features/auth/components/session-link";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ketentuan layanan — Tarékah",
  description: "Ketentuan penggunaan aplikasi pelacak lamaran kerja Tarékah.",
};

const CONTAINER = "mx-auto w-full max-w-3xl px-5 sm:px-8";

export default function TermsPage() {
  return (
    <>
      <header className="sticky top-0 z-20 header-rule bg-background">
        <div
          className={cn(
            "mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 sm:px-8",
          )}
        >
          <Link href="/" aria-label="Beranda Tarékah">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SessionLink
              guestLabel="Masuk"
              userLabel="Buka dashboard"
              className={buttonVariants({ variant: "outline" })}
            />
          </div>
        </div>
      </header>

      <main className={cn(CONTAINER, "flex-1 py-12 sm:py-16")}>
        <h1 className="font-heading text-4xl font-medium tracking-tight">
          Ketentuan layanan
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Terakhir diperbarui: 4 Desember 2026
        </p>

        <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed text-muted-foreground">
          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              1. Penggunaan layanan
            </h2>
            <p>
              Tarékah disediakan gratis sebagai alat bantu mencatat lamaran
              kerja dan berlatih wawancara. Kamu bertanggung jawab penuh atas
              isi data yang kamu simpan dan penggunaan akunmu sendiri.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              2. Kunci API milik sendiri (BYOK)
            </h2>
            <p>
              Penggunaan fitur AI memakai kunci API dari provider pihak ketiga
              yang kamu masukkan sendiri. Segala biaya token, batas kuota, dan
              ketentuan pemakaian dari provider tersebut berada di bawah kendali
              dan tanggung jawabmu masing-masing.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              3. Batasan simulasi AI
            </h2>
            <p>
              Masukan dan simulasi wawancara dihasilkan oleh model bahasa AI
              sebagai bahan latihan, bukan jaminan hasil rekrutmen atau nasihat
              karier profesional yang mengikat.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              4. Ketersediaan &amp; perubahan
            </h2>
            <p>
              Tarékah adalah proyek sumber terbuka yang terus dikembangkan. Kami
              berhak memperbarui fitur maupun ketentuan ini sewaktu-waktu dengan
              pemberitahuan yang wajar di halaman ini.
            </p>
          </section>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t py-8 text-xs text-muted-foreground">
          <Wordmark className="text-lg" />
          <div className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="underline-offset-4 hover:underline"
            >
              Kebijakan privasi
            </Link>
            <Link href="/" className="underline-offset-4 hover:underline">
              Beranda
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
