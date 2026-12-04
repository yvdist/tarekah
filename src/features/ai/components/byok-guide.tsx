import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { AI_PROVIDER_GUIDE, AI_PROVIDER_LABELS } from "../providers";

const FREE_PROVIDERS = (["google", "groq", "openrouter"] as const).map(
  (provider) => ({
    provider,
    label: AI_PROVIDER_LABELS[provider],
    ...AI_PROVIDER_GUIDE[provider],
  }),
);

// Calm, collapsible setup guide for first-time BYOK users.
export function ByokGuide() {
  return (
    <details className="rounded-md border bg-muted/40 px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium select-none">
        Baru pertama kali? Cara dapat API key gratis dalam 2 menit
      </summary>
      <div className="mt-3 flex flex-col gap-3 text-muted-foreground">
        <p>
          Tarékah tidak menyediakan kuota AI bersama agar tidak ada biaya
          langganan. Kamu bisa pakai salah satu provider berikut yang
          menyediakan akses gratis tanpa kartu kredit:
        </p>
        <ul className="flex flex-col gap-2">
          {FREE_PROVIDERS.map((item) => (
            <li key={item.provider} className="flex flex-col gap-0.5">
              <a
                href={item.keyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1 font-medium text-foreground underline underline-offset-4"
              >
                {item.label}
                <ExternalLink className="size-3 shrink-0" />
              </a>
              <span className="text-xs">{item.note}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs">
          Key-mu dienkripsi dengan AES-256-GCM di server dan tidak pernah
          ditampilkan kembali. Baca detail lengkapnya di{" "}
          <Link
            href="/privacy"
            className="text-foreground underline underline-offset-4"
          >
            Kebijakan privasi
          </Link>
          .
        </p>
      </div>
    </details>
  );
}
