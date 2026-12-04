"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Globe } from "lucide-react";
import { useId, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { OptionSelect } from "@/components/option-select";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { describedBy, setFieldErrors } from "@/lib/form-errors";
import { COMMON_TIME_ZONES, isValidTimeZone } from "@/lib/timezone";
import { updateTimeZoneSettings } from "../actions";
import {
  timeZoneSettingsSchema,
  type TimeZoneSettingsInput,
  type TimeZoneSettingsValues,
} from "../schemas";

export function TimeZoneSettingsForm({
  defaultTimeZone,
}: {
  defaultTimeZone: string;
}) {
  const id = useId();
  const [pending, startTransition] = useTransition();
  const form = useForm<TimeZoneSettingsInput, unknown, TimeZoneSettingsValues>({
    resolver: zodResolver(timeZoneSettingsSchema),
    defaultValues: { timeZone: defaultTimeZone },
  });
  const { errors } = form.formState;
  const selectedTimeZone = useWatch({
    control: form.control,
    name: "timeZone",
  });

  const options = COMMON_TIME_ZONES.some(
    (item) => item.value === selectedTimeZone,
  )
    ? COMMON_TIME_ZONES
    : [
        { value: selectedTimeZone, label: selectedTimeZone },
        ...COMMON_TIME_ZONES,
      ];

  function detectBrowserTimeZone() {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (!detected || !isValidTimeZone(detected)) {
      toast.error("Zona waktu browser tidak terbaca.");
      return;
    }

    form.setValue("timeZone", detected, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function submit() {
    const input = form.getValues();

    startTransition(async () => {
      try {
        const result = await updateTimeZoneSettings(input);

        if (!result.ok) {
          setFieldErrors(form.setError, result.fieldErrors, ["timeZone"]);
          toast.error(result.message);
          return;
        }

        toast.success("Zona waktu disimpan");
      } catch {
        toast.error("Zona waktu gagal disimpan. Coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.timeZone}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel htmlFor={`${id}-timeZone`}>Zona waktu</FieldLabel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={detectBrowserTimeZone}
            >
              <Globe />
              Deteksi otomatis
            </Button>
          </div>
          <Controller
            control={form.control}
            name="timeZone"
            render={({ field }) => (
              <OptionSelect
                id={`${id}-timeZone`}
                value={field.value}
                onValueChange={field.onChange}
                options={options}
                invalid={!!errors.timeZone}
                aria-describedby={describedBy(
                  `${id}-timeZone-description`,
                  !!errors.timeZone && `${id}-timeZone-error`,
                )}
                className="w-full"
              />
            )}
          />
          <FieldDescription id={`${id}-timeZone-description`}>
            Dipakai untuk jadwal interview, stempel waktu, ekspor CSV, dan
            sapaan di dashboard.
          </FieldDescription>
          <FieldError id={`${id}-timeZone-error`} errors={[errors.timeZone]} />
        </Field>

        <div className="flex justify-end border-t pt-5">
          <Button type="submit" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan zona waktu"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
