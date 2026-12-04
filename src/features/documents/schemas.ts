import { z } from "zod";
import { DOCUMENT_TYPES } from "@/db/schema/enum-values";
import {
  optionalHttpUrl,
  optionalText,
  requiredText,
} from "@/lib/form-schemas";
import { DOCUMENT_CONTENT_MAX_LENGTH, PDF_MAX_BYTES } from "./pdf";

export const documentFormSchema = z.object({
  type: z.enum(DOCUMENT_TYPES, "Pilih jenis dokumen"),
  label: requiredText(100, "Nama versi wajib diisi"),
  url: optionalHttpUrl("https://drive.google.com/file/d/…"),
  notes: optionalText(2000),
  content: optionalText(DOCUMENT_CONTENT_MAX_LENGTH),
});

export type DocumentFormInput = z.input<typeof documentFormSchema>;
export type DocumentFormValues = z.output<typeof documentFormSchema>;

export const documentIdSchema = z.uuid();

export const pdfUploadSchema = z
  .instanceof(Blob, { message: "Pilih file PDF terlebih dahulu" })
  .refine((file) => file.size > 0, "File PDF kosong")
  .refine((file) => file.size <= PDF_MAX_BYTES, "Ukuran PDF maksimal 3 MB");
