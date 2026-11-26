"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/form-modal";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useTranslate } from "@/i18n/use-translate";
import { companyInitials, normalizeCompanyVat, vatNumberError } from "@/lib/company";
import { useAppStore } from "@/store/app-store";

const schema = z
  .object({
    name: z.string().trim().min(1, "Company name is required"),
    legalName: z.string(),
    brn: z.string(),
    vatRegistered: z.boolean(),
    vatPricing: z.enum(["inclusive", "exclusive"]),
    vatNumber: z.string(),
    tan: z.string(),
    address: z.string(),
    phone: z.string(),
    email: z.string().trim().refine((value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
      message: "Enter a valid email address",
    }),
    logo: z.string().nullable(),
  })
  .superRefine((values, ctx) => {
    if (!values.vatRegistered) return;
    const error = vatNumberError(values.vatNumber);
    if (!error) return;
    ctx.addIssue({ code: "custom", path: ["vatNumber"], message: error });
  });

type Values = z.infer<typeof schema>;

export default function SettingsPage() {
  const company = useAppStore((state) => state.company);
  const updateCompany = useAppStore((state) => state.updateCompany);
  const { t } = useTranslate();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { ...company, ...normalizeCompanyVat(company) },
  });

  const logo = form.watch("logo");
  const vatRegistered = form.watch("vatRegistered");
  const vatPricing = form.watch("vatPricing");

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file");
      return;
    }
    if (file.size > 2_000_000) {
      toast.error("Use an image under 2 MB");
      return;
    }
    try {
      form.setValue("logo", await shrinkLogo(file), { shouldDirty: true });
    } catch {
      toast.error("That image could not be read");
    }
  };

  const onSubmit = (values: Values) => {
    const result = updateCompany({ ...values, website: company.website, city: company.city });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Company details saved");
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Settings"
        description="Company details used on the sidebar and on reports."
      />

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>{t("Company")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex size-16 items-center justify-center overflow-hidden rounded-xl bg-[#0f172a] text-sm font-semibold text-white">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" className="size-full object-cover" />
                ) : (
                  companyInitials(form.watch("name") || "B42")
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  {t("Upload logo")}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      void onLogo(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
                {logo ? (
                  <Button type="button" variant="outline" onClick={() => form.setValue("logo", null, { shouldDirty: true })}>
                    {t("Remove logo")}
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Trading name" error={form.formState.errors.name?.message}>
                <Input {...form.register("name")} placeholder="B42 Bistro" />
              </Field>
              <Field label="Legal name" error={form.formState.errors.legalName?.message}>
                <Input {...form.register("legalName")} placeholder="B42 Bistro Ltd" />
              </Field>
              <Field label="BRN" error={form.formState.errors.brn?.message}>
                <Input {...form.register("brn")} placeholder="C18123456" />
              </Field>
              <Field label="TAN" error={form.formState.errors.tan?.message}>
                <Input {...form.register("tan")} placeholder="Tax account number" />
              </Field>
              <Field label="Phone" error={form.formState.errors.phone?.message}>
                <Input {...form.register("phone")} placeholder="+230 263 4200" />
              </Field>
              <Field label="Email" error={form.formState.errors.email?.message}>
                <Input type="email" {...form.register("email")} placeholder="hello@b42bistro.mu" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address" error={form.formState.errors.address?.message}>
                  <Textarea {...form.register("address")} placeholder="Royal Road" rows={2} />
                </Field>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900">{t("VAT registered")}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {t("Turn this on when the business is registered for VAT with the MRA.")}
                  </p>
                </div>
                <Controller
                  control={form.control}
                  name="vatRegistered"
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      aria-label={t("VAT registered")}
                    />
                  )}
                />
              </div>
              {vatRegistered ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">{t("VAT on prices")}</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-label={t("VAT on prices")}>
                      {(
                        [
                          ["inclusive", "VAT inclusive"],
                          ["exclusive", "VAT exclusive"],
                        ] as const
                      ).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={vatPricing === value}
                          onClick={() => form.setValue("vatPricing", value, { shouldDirty: true })}
                          className={`rounded-lg border px-3 py-2 text-sm ${
                            vatPricing === value
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          {t(label)}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {vatPricing === "inclusive"
                        ? t("The selling price is what the customer pays. VAT is taken out of that price.")
                        : t("VAT at 15% is added on top of the selling price.")}
                    </p>
                  </div>
                  <Field label="VAT number" error={form.formState.errors.vatNumber?.message}>
                    <Input {...form.register("vatNumber")} placeholder="VAT20345678" />
                  </Field>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">{t("VAT is not added to sales or invoices.")}</p>
              )}
            </div>

            <Button type="submit">{t("Save company")}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function shrinkLogo(file: File) {
  return new Promise<string>((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const max = 256;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("canvas"));
        return;
      }
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    image.src = url;
  });
}
