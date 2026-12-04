"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FileUp } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { OptionSelect } from "@/components/option-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useOpenKey } from "@/hooks/use-open-key";
import { describedBy, setFieldErrors } from "@/lib/form-errors";
import { createDocument, parseDocumentPdf, updateDocument } from "../actions";
import { DOCUMENT_TYPE_OPTIONS } from "../labels";
import { DOCUMENT_CONTENT_MAX_LENGTH, PDF_MAX_BYTES } from "../pdf";
import {
  documentFormSchema,
  type DocumentFormInput,
  type DocumentFormValues,
} from "../schemas";

const EMPTY_VALUES: DocumentFormInput = {
  type: "cv",
  label: "",
  url: "",
  notes: "",
  content: "",
};

const FIELD_NAMES = ["type", "label", "url", "notes", "content"] as const;

export function DocumentFormDialog({
  documentId,
  defaultValues = EMPTY_VALUES,
  open,
  onOpenChange,
}: {
  // Present when editing; absent when creating.
  documentId?: string;
  defaultValues?: DocumentFormInput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenKey(open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {documentId ? "Edit versi dokumen" : "Tambah versi dokumen"}
          </DialogTitle>
        </DialogHeader>
        <DocumentForm
          key={formKey}
          documentId={documentId}
          defaultValues={defaultValues}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function DocumentForm({
  documentId,
  defaultValues,
  onDone,
}: {
  documentId?: string;
  defaultValues: DocumentFormInput;
  onDone: () => void;
}) {
  const id = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [extracting, setExtracting] = useState(false);
  const form = useForm<DocumentFormInput, unknown, DocumentFormValues>({
    resolver: zodResolver(documentFormSchema),
    defaultValues,
  });
  const { errors } = form.formState;
  const contentLength = (
    useWatch({ control: form.control, name: "content" }) ?? ""
  ).length;

  async function handlePdfUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (file.size > PDF_MAX_BYTES) {
      toast.error("Ukuran PDF maksimal 3 MB.");
      return;
    }

    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await parseDocumentPdf(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      form.setValue("content", result.data.text, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success(
        result.data.truncated
          ? "Teks PDF diekstrak dan dipotong ke batas karakter."
          : "Teks PDF berhasil diekstrak. Silakan periksa sebelum menyimpan.",
      );
    } catch {
      toast.error("PDF gagal diproses. Coba lagi.");
    } finally {
      setExtracting(false);
    }
  }

  // The server parses the same raw strings again with the same schema, so the
  // untransformed form values are what gets sent.
  function submit() {
    const input = form.getValues();

    startTransition(async () => {
      try {
        const result = documentId
          ? await updateDocument(documentId, input)
          : await createDocument(input);

        if (!result.ok) {
          setFieldErrors(form.setError, result.fieldErrors, FIELD_NAMES);
          toast.error(result.message);
          return;
        }

        toast.success(documentId ? "Perubahan disimpan" : "Versi ditambahkan");
        onDone();
      } catch {
        toast.error("Dokumen gagal disimpan. Coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.type}>
          <FieldLabel htmlFor={`${id}-type`}>Jenis</FieldLabel>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <OptionSelect
                id={`${id}-type`}
                aria-describedby={describedBy(
                  !!documentId && `${id}-type-description`,
                  !!errors.type && `${id}-type-error`,
                )}
                value={field.value}
                onValueChange={field.onChange}
                options={DOCUMENT_TYPE_OPTIONS}
                invalid={!!errors.type}
                disabled={!!documentId}
                className="w-full"
              />
            )}
          />
          {documentId ? (
            <FieldDescription id={`${id}-type-description`}>
              Jenis tidak bisa diubah setelah versi dibuat.
            </FieldDescription>
          ) : null}
          <FieldError id={`${id}-type-error`} errors={[errors.type]} />
        </Field>

        <Field data-invalid={!!errors.label}>
          <FieldLabel htmlFor={`${id}-label`}>Nama versi</FieldLabel>
          <Input
            id={`${id}-label`}
            aria-describedby={describedBy(
              !!errors.label && `${id}-label-error`,
            )}
            aria-required
            placeholder="CV Backend v3"
            aria-invalid={!!errors.label}
            {...form.register("label")}
          />
          <FieldError id={`${id}-label-error`} errors={[errors.label]} />
        </Field>

        <Field data-invalid={!!errors.url}>
          <FieldLabel htmlFor={`${id}-url`}>Link file</FieldLabel>
          <Input
            id={`${id}-url`}
            aria-describedby={describedBy(
              `${id}-url-description`,
              !!errors.url && `${id}-url-error`,
            )}
            type="url"
            placeholder="https://"
            aria-invalid={!!errors.url}
            {...form.register("url")}
          />
          <FieldDescription id={`${id}-url-description`}>
            Misalnya link Google Drive. File tidak diunggah ke sini.
          </FieldDescription>
          <FieldError id={`${id}-url-error`} errors={[errors.url]} />
        </Field>

        <Field data-invalid={!!errors.notes}>
          <FieldLabel htmlFor={`${id}-notes`}>Deskripsi</FieldLabel>
          <Textarea
            id={`${id}-notes`}
            aria-describedby={describedBy(
              !!errors.notes && `${id}-notes-error`,
            )}
            rows={3}
            placeholder="Apa yang berubah di versi ini"
            aria-invalid={!!errors.notes}
            {...form.register("notes")}
          />
          <FieldError id={`${id}-notes-error`} errors={[errors.notes]} />
        </Field>

        <Field data-invalid={!!errors.content}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel htmlFor={`${id}-content`}>
              Isi teks CV / dokumen
            </FieldLabel>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              aria-label="Pilih file PDF untuk diekstrak teksnya"
              onChange={handlePdfUpload}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={extracting || pending}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp />
              {extracting ? "Membaca PDF…" : "Ekstrak dari PDF"}
            </Button>
          </div>
          <Textarea
            id={`${id}-content`}
            aria-describedby={describedBy(
              `${id}-content-description`,
              !!errors.content && `${id}-content-error`,
            )}
            rows={5}
            className="max-h-56"
            placeholder="Tempel teks CV atau ekstrak dari file PDF agar AI Interviewer bisa menggali pengalamanmu."
            aria-invalid={!!errors.content}
            {...form.register("content")}
          />
          <FieldDescription
            id={`${id}-content-description`}
            className="flex justify-between gap-4"
          >
            <span>
              Hanya teksnya yang disimpan, file PDF tidak diunggah ke
              penyimpanan.
            </span>
            <span className="shrink-0 font-figure">
              {contentLength}/{DOCUMENT_CONTENT_MAX_LENGTH}
            </span>
          </FieldDescription>
          <FieldError id={`${id}-content-error`} errors={[errors.content]} />
        </Field>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={onDone}>
            Batal
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
