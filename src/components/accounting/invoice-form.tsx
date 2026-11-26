"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/form-modal";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslate } from "@/i18n/use-translate";
import { inclusiveUnitPrice, pricedLineTotals } from "@/lib/accounting";
import { normalizeCompanyVat } from "@/lib/company";
import { formatMUR } from "@/lib/format";
import { billingQuantity, typedQuantity } from "@/lib/products";
import { useAppStore } from "@/store/app-store";
import type { Invoice } from "@/types";

const schema = z.object({
  customerName: z.string().min(1, "Customer name is required"),
  customerPhone: z.string(),
  billTo: z.string(),
  date: z.string().min(1, "Invoice date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  notes: z.string(),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1, "Choose a product"),
        quantity: z.number().positive("Quantity must be greater than zero"),
        unitPrice: z.number().min(0),
        vatRate: z.union([z.literal(0), z.literal(15)]),
      })
    )
    .min(1, "Add at least one line"),
});

type Values = z.infer<typeof schema>;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function dueFrom(date: string) {
  const next = new Date(`${date || today()}T12:00:00`);
  next.setDate(next.getDate() + 14);
  return next.toISOString().slice(0, 10);
}

const emptyLine = {
  productId: "",
  quantity: 1,
  unitPrice: 0,
  vatRate: 15 as 0 | 15,
};

function valuesFrom(invoice: Invoice | null): Values {
  const date = invoice?.date || today();
  return {
    customerName: invoice?.customerName ?? "",
    customerPhone: invoice?.customerPhone ?? "",
    billTo: invoice?.billTo ?? "",
    date,
    dueDate: invoice?.dueDate || dueFrom(date),
    notes: invoice?.notes ?? "",
    lines: invoice?.lines.length
      ? invoice.lines.map((line) => ({
          productId:
            line.productId ||
            useAppStore.getState().products.find((product) => product.name === line.description)?.id ||
            "",
          quantity: (() => {
            const product =
              useAppStore.getState().products.find((row) => row.id === line.productId) ??
              useAppStore.getState().products.find((row) => row.name === line.description);
            return typedQuantity(product?.soldBy === "weight" ? "weight" : "piece", line.quantity);
          })(),
          unitPrice: inclusiveUnitPrice(
            line.unitPrice,
            line.vatRate,
            normalizeCompanyVat(useAppStore.getState().company).vatRegistered &&
              normalizeCompanyVat(useAppStore.getState().company).vatPricing === "inclusive"
              ? "inclusive"
              : "exclusive"
          ),
          vatRate: normalizeCompanyVat(useAppStore.getState().company).vatRegistered
            ? line.vatRate === 0
              ? 0
              : 15
            : 0,
        }))
      : [emptyLine],
  };
}

const LIST_PATH = "/dashboard/invoices";

export function InvoiceForm({ invoice }: { invoice?: Invoice | null }) {
  const { t } = useTranslate();
  const router = useRouter();
  const products = useAppStore((state) => state.products);
  const company = useAppStore((state) => state.company);
  const vatMode = normalizeCompanyVat(company);
  const priceMode = vatMode.vatRegistered ? vatMode.vatPricing : "none";
  const saveInvoice = useAppStore((state) => state.saveInvoice);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: valuesFrom(invoice ?? null),
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });
  const lines = useWatch({ control: form.control, name: "lines" }) ?? [];
  const billedLines = lines.map((line) => {
    const product = (products ?? []).find((row) => row.id === line?.productId);
    const soldBy = product?.soldBy === "weight" ? "weight" : "piece";
    return { ...line, quantity: billingQuantity(soldBy, Number(line?.quantity) || 0) };
  });
  const totals = pricedLineTotals(billedLines, priceMode);

  useEffect(() => {
    form.reset(valuesFrom(invoice ?? null));
  }, [invoice, form]);

  const submit = (issue: boolean) =>
    form.handleSubmit(async (values) => {
      const result = await saveInvoice(
        {
          customerName: values.customerName,
          customerPhone: values.customerPhone,
          billTo: values.billTo,
          date: values.date,
          dueDate: values.dueDate,
          notes: values.notes,
          issue,
          lines: values.lines,
        },
        invoice?.id
      );
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(issue ? t("Issue invoice") : t("Save draft"));
      router.push(LIST_PATH);
    })();

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={invoice ? "Edit invoice" : "Create invoice"}
        description={
          priceMode === "none"
            ? "VAT is not added. This business is not registered for VAT."
            : priceMode === "inclusive"
              ? "Prices include VAT. Issuing posts the sale, the VAT inside the price, and the amount the customer owes."
              : "Prices are before VAT. Issuing posts the sale, the VAT, and the amount the customer owes."
        }
      />
      <form
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(false);
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer name" error={form.formState.errors.customerName?.message}>
            <Input {...form.register("customerName")} placeholder="Harbour Events Ltd" />
          </Field>
          <Field label="Phone">
            <Input {...form.register("customerPhone")} placeholder="+230 5..." />
          </Field>
          <Field label="Bill to">
            <Input {...form.register("billTo")} placeholder="Royal Road, Grand Baie" />
          </Field>
          <Field label="Invoice date" error={form.formState.errors.date?.message}>
            <Input type="date" {...form.register("date")} />
          </Field>
          <Field label="Due date" error={form.formState.errors.dueDate?.message}>
            <Input type="date" {...form.register("dueDate")} />
          </Field>
        </div>

        <div className="space-y-3">
          {fields.map((field, index) => {
            const line = lines[index];
            const product = (products ?? []).find((row) => row.id === line?.productId);
            const byWeight = product?.soldBy === "weight";
            const billed = billedLines[index] ?? emptyLine;
            return (
              <div key={field.id} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <Field label="Product" error={form.formState.errors.lines?.[index]?.productId?.message}>
                    <Controller
                      control={form.control}
                      name={`lines.${index}.productId`}
                      render={({ field: productField }) => (
                        <Select
                          value={productField.value || undefined}
                          onValueChange={(value) => {
                            productField.onChange(value);
                            const chosen = (products ?? []).find((row) => row.id === value);
                            if (!chosen) return;
                            form.setValue(`lines.${index}.unitPrice`, chosen.sellingPrice);
                            form.setValue(`lines.${index}.quantity`, chosen.soldBy === "weight" ? 1000 : 1);
                          }}
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue placeholder={t("Choose a product")} />
                          </SelectTrigger>
                          <SelectContent>
                            {(products ?? []).map((product) => (
                              <SelectItem key={product.id} value={product.id}>
                                {product.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label={byWeight ? "Grams" : "Qty"}>
                    <Input
                      type="number"
                      min={0}
                      step="1"
                      {...form.register(`lines.${index}.quantity`, { valueAsNumber: true })}
                    />
                  </Field>
                </div>
                <div className={priceMode === "none" ? "sm:col-span-4" : "sm:col-span-2"}>
                  <Field label={byWeight ? "Price per kg" : "Price"}>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      {...form.register(`lines.${index}.unitPrice`, { valueAsNumber: true })}
                    />
                  </Field>
                </div>
                {priceMode === "none" ? null : (
                <div className="sm:col-span-2">
                  <Field label="VAT">
                    <Controller
                      control={form.control}
                      name={`lines.${index}.vatRate`}
                      render={({ field: vatField }) => (
                        <Select
                          value={String(vatField.value)}
                          onValueChange={(value) => vatField.onChange(value === "0" ? 0 : 15)}
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="15">{t("15% VAT")}</SelectItem>
                            <SelectItem value="0">{t("No VAT")}</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>
                )}
                <div className="flex items-center justify-between sm:col-span-12">
                  <p className="text-xs text-slate-500">
                    {(() => {
                      const lineTotals = pricedLineTotals([billed], priceMode);
                      const split = `${formatMUR(lineTotals.net)} + ${formatMUR(lineTotals.vat)} ${t("VAT")}`;
                      return byWeight
                        ? `${line?.quantity || 0} g × ${formatMUR(line?.unitPrice || 0)} / kg · ${split}`
                        : split;
                    })()}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            );
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => append(emptyLine)}>
            <Plus /> {t("Add line")}
          </Button>
          {form.formState.errors.lines?.message ? (
            <p className="text-xs text-red-600">{form.formState.errors.lines.message}</p>
          ) : null}
        </div>

        <Field label="Notes">
          <Textarea {...form.register("notes")} rows={2} />
        </Field>

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-200 pt-3">
          <div className="text-sm text-slate-600">
            <p>
              {t("Net")} {formatMUR(totals.net)}
            </p>
            <p>
              {priceMode === "inclusive" ? t("Includes VAT") : t("VAT")} {formatMUR(totals.vat)}
            </p>
            <p className="font-semibold text-slate-900">
              {t("Total")} {formatMUR(totals.gross)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => router.push(LIST_PATH)}>
              {t("Cancel")}
            </Button>
            <Button type="button" variant="outline" onClick={() => void submit(false)}>
              {t("Save draft")}
            </Button>
            <Button type="button" onClick={() => void submit(true)}>
              {t("Issue invoice")}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
