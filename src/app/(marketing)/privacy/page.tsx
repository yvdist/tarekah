import type { Metadata } from "next";
import Link from "next/link";
import { Logo, Wordmark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { SessionLink } from "@/features/auth/components/session-link";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Kebijakan privasi — Tarékah",
  description:
    "Bagaimana Tarékah menyimpan data lamaran, teks CV, dan kunci API milikmu secara aman.",
};

const CONTAINER = "mx-auto w-full max-w-3xl px-5 sm:px-8";

export default function PrivacyPage() {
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
          Kebijakan privasi
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Terakhir diperbarui: 4 Desember 2026
        </p>

        <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed text-muted-foreground">
          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              1. Data akun yang kami simpan
            </h2>
            <p>
              Saat kamu masuk dengan akun GitHub atau Google, Tarékah hanya
              menerima dan menyimpan nama, alamat email, serta foto profil untuk
              mengidentifikasi akunmu. Setiap catatan lamaran, perusahaan,
              kontak, versi dokumen, pertanyaan, cerita, dan riwayat latihan
              terikat ke akunmu dan tidak pernah dibagikan ke pengguna lain.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              2. Keamanan kunci AI (BYOK)
            </h2>
            <p>
              Tarékah memakai model Bring Your Own Key (BYOK). Kunci API yang
              kamu simpan di Pengaturan dienkripsi di server menggunakan
              AES-256-GCM dan terikat pada ID akun serta provider terkait. Kunci
              asli tidak pernah dikirim kembali ke browser dan hanya dibuka di
              server saat kamu memicu fitur AI.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              3. Aliran data ke provider AI &amp; suara
            </h2>
            <p>
              Saat kamu meminta masukan latihan, simulasi interview, atau
              ekstraksi teks, hanya data yang relevan untuk permintaan itu
              (seperti jawaban, pertanyaan, atau deskripsi lowongan terkait)
              yang dikirim ke provider AI yang kamu pilih. Fitur pengenalan
              ucapan browser berjalan di browser-mu; bila menggunakan fallback
              rekaman suara, audio tidak pernah disimpan di server Tarékah.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              4. Dokumen &amp; ekstraksi PDF
            </h2>
            <p>
              Tarékah tidak menyimpan berkas PDF atau dokumen biner di server.
              Jika kamu memakai fitur ekstrak PDF, berkas dibaca sementara di
              memori untuk mengambil teksnya saja, lalu kamu yang memutuskan
              untuk menyimpannya ke catatan versi dokumen.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              5. Ekspor &amp; penghapusan akun
            </h2>
            <p>
              Kamu dapat mengunduh semua data lamaranmu dalam format CSV kapan
              saja. Kamu juga dapat menghapus akunmu secara permanen melalui
              halaman Pengaturan; tindakan ini langsung menghapus profil,
              session, kunci AI terenkripsi, dan seluruh data lamaranmu.
            </p>
          </section>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t py-8 text-xs text-muted-foreground">
          <Wordmark className="text-lg" />
          <div className="flex items-center gap-4">
            <Link href="/terms" className="underline-offset-4 hover:underline">
              Ketentuan layanan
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
