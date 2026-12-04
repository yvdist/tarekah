"use client";

import { Trash2 } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { deleteAccountAction } from "../actions";

export function DeleteAccountPanel() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [pending, startTransition] = useTransition();

  function confirmDelete() {
    startTransition(async () => {
      try {
        const result = await deleteAccountAction({ confirmation });

        if (!result.ok) {
          toast.error(result.message);
        }
      } catch (error) {
        // Re-throw Next.js redirect errors triggered by signOut().
        if (
          error instanceof Error &&
          "digest" in error &&
          typeof error.digest === "string" &&
          error.digest.startsWith("NEXT_REDIRECT")
        ) {
          throw error;
        }

        toast.error("Akun gagal dihapus. Coba lagi.");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-muted-foreground">
        Menghapus akun akan menghapus permanen seluruh lamaran, perusahaan,
        kontak, dokumen, catatan interview, cerita, dan key AI yang tersimpan.
        Tindakan ini tidak bisa dibatalkan.
      </p>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => {
          setConfirmation("");
          setOpen(true);
        }}
      >
        <Trash2 />
        Hapus akun permanen
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus akun secara permanen?</AlertDialogTitle>
            <AlertDialogDescription>
              Semua datamu akan langsung dihapus dan tidak dapat dipulihkan.
              Ekspor CSV dulu jika masih membutuhkan salinan catatanmu.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <Field>
            <FieldLabel htmlFor={`${id}-confirm`}>
              Ketik <span className="font-mono font-semibold">HAPUS</span> untuk
              melanjutkan
            </FieldLabel>
            <Input
              id={`${id}-confirm`}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="HAPUS"
              autoComplete="off"
              disabled={pending}
            />
            <FieldDescription>Huruf kapital semua: HAPUS</FieldDescription>
          </Field>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={pending || confirmation !== "HAPUS"}
              onClick={confirmDelete}
            >
              {pending ? "Menghapus…" : "Hapus akun"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
