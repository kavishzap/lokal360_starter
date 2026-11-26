"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field, FormModal } from "@/components/shared/form-modal";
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
import { pricedLineTotals } from "@/lib/accounting";
import { normalizeCompanyVat } from "@/lib/company";
import { phoneKey } from "@/lib/customers";
import { formatMUR } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/orders";
import { billingQuantity, soldByOf, typedQuantity } from "@/lib/products";
import { useAppStore } from "@/store/app-store";
import type { Order } from "@/types";

const schema = z.object({
  status: z.enum(["open", "preparing", "served", "completed", "cancelled"]),
  payment: z.enum(["cash", "bank"]),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  notes: z.string().optional(),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1, "Choose a product."),
        quantity: z.number().positive("Quantity must be greater than zero"),
        unitPrice: z.number().min(0),
        vatRate: z.union([z.literal(0), z.literal(15)]),
      })
    )
    .min(1, "Add at least one product."),
});

type Values = z.infer<typeof schema>;

const emptyLine = { productId: "", quantity: 1, unitPrice: 0, vatRate: 15 as 0 | 15 };
const emptyBill = { quantity: 0, unitPrice: 0, vatRate: 0 };

export function OrderForm({
  open,
  onOpenChange,
  order,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order?: Order | null;
}) {
  return (
    <OrderFormInner
      key={`${open ? "open" : "closed"}-${order?.id ?? "new"}`}
      open={open}
      onOpenChange={onOpenChange}
      order={order}
    />
  );
}

function valuesFrom(order: Order | null | undefined): Values {
  const products = useAppStore.getState().products ?? [];
  return {
    status: order?.status ?? "open",
    payment: "cash" as const,
    customerName: order?.customerName ?? "",
    customerPhone: order?.customerPhone ?? "",
    notes: order?.notes ?? "",
    lines: order?.items.length
      ? order.items.map((item) => {
          const product =
            products.find((row) => row.id === item.productId) ??
            products.find((row) => row.name === item.name);
          const soldBy = soldByOf(product?.soldBy);
          return {
            productId: product?.id ?? "",
            quantity: typedQuantity(soldBy, item.quantity),
            unitPrice: item.unitPrice,
            vatRate: 15 as const,
          };
        })
      : [emptyLine],
  };
}

function OrderFormInner({
  open,
  onOpenChange,
  order,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order?: Order | null;
}) {
  const { t } = useTranslate();
  const products = useAppStore((state) => state.products);
  const company = useAppStore((state) => state.company);
  const vatMode = normalizeCompanyVat(company);
  const priceMode = vatMode.vatRegistered ? vatMode.vatPricing : "none";
  const customers = useAppStore((state) => state.customers);
  const saveSale = useAppStore((state) => state.saveSale);
  const updateOrder = useAppStore((state) => state.updateOrder);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: valuesFrom(order),
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });
  const lines = useWatch({ control: form.control, name: "lines" }) ?? [];

  useEffect(() => {
    if (!open) return;
    form.reset(valuesFrom(order));
  }, [open, order, form]);

  const billed = lines.map((line) => {
    const product = (products ?? []).find((row) => row.id === line?.productId);
    return {
      quantity: billingQuantity(soldByOf(product?.soldBy), Number(line?.quantity) || 0),
      unitPrice: Number(line?.unitPrice) || 0,
      vatRate: order || !vatMode.vatRegistered ? 0 : line?.vatRate === 0 ? 0 : 15,
    };
  });
  const totals = pricedLineTotals(billed, order ? "none" : priceMode);

  const onSubmit = async (values: Values) => {
    if (!order) {
      const result = await saveSale({
        customerName: values.customerName ?? "",
        customerPhone: values.customerPhone ?? "",
        date: new Date().toISOString().slice(0, 10),
        notes: values.notes ?? "",
        payment: values.payment,
        lines: values.lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          vatRate: vatMode.vatRegistered ? line.vatRate : 0,
        })),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t("Sale created"));
      onOpenChange(false);
      return;
    }
    const payload = {
      tableId: order.tableId ?? "",
      status: values.status,
      customerName: values.customerName ?? "",
      customerPhone: values.customerPhone ?? "",
      notes: values.notes ?? "",
      items: values.lines.map((line) => {
        const product = (products ?? []).find((row) => row.id === line.productId);
        const soldBy = soldByOf(product?.soldBy);
        return {
          menuItemId: "",
          categoryId: "",
          productId: line.productId,
          name: product?.name ?? "",
          quantity: billingQuantity(soldBy, line.quantity),
          unitPrice: line.unitPrice,
        };
      }),
    };
    const result = updateOrder(order.id, payload);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(t("Sale updated"));
    onOpenChange(false);
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      title={order ? `Edit ${order.orderNumber}` : "New sale"}
      description="Choose a product. Piece products take a quantity. Weight products take grams, and the price is per kg."
      className="sm:max-w-2xl"
    >
      <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer name">
            <Input {...form.register("customerName")} placeholder="Asha Boolaky" />
          </Field>
          <Field label="Phone number">
            <Input
              {...form.register("customerPhone")}
              placeholder="5712 3456"
              onBlur={(event) => {
                const match = customers.find((customer) => phoneKey(customer.phone) === phoneKey(event.target.value));
                if (match && !(form.getValues("customerName") ?? "").trim()) {
                  form.setValue("customerName", match.name);
                }
              }}
            />
          </Field>
          {order ? null : (
            <Field label="Payment">
              <Controller
                control={form.control}
                name="payment"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">{t("Cash")}</SelectItem>
                      <SelectItem value="bank">{t("Bank")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          )}
          {order ? (
          <Field label="Status">
            <Controller
              control={form.control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {ORDER_STATUSES.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {t(status.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          ) : null}
        </div>

        <section className="space-y-3 rounded-xl border bg-slate-50 p-3">
          <h3 className="text-sm font-semibold text-slate-900">{t("Products")}</h3>
          {fields.map((field, index) => {
            const line = lines[index];
            const product = (products ?? []).find((row) => row.id === line?.productId);
            const byWeight = product?.soldBy === "weight";
            const lineError = form.formState.errors.lines?.[index];
            return (
              <div key={field.id} className="grid gap-2 rounded-lg border bg-white p-3 sm:grid-cols-12">
                <div className={order ? "sm:col-span-5" : vatMode.vatRegistered ? "sm:col-span-4" : "sm:col-span-6"}>
                  <Field label="Product" error={lineError?.productId?.message}>
                    <Controller
                      control={form.control}
                      name={`lines.${index}.productId`}
                      render={({ field: productField }) => (
                        <Select
                          value={productField.value || null}
                          onValueChange={(value) => {
                            productField.onChange(value ?? "");
                            const chosen = (products ?? []).find((row) => row.id === value);
                            if (!chosen) return;
                            form.setValue(`lines.${index}.unitPrice`, chosen.sellingPrice);
                            form.setValue(`lines.${index}.quantity`, chosen.soldBy === "weight" ? 1000 : 1);
                          }}
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue placeholder={t("Select a product")} />
                          </SelectTrigger>
                          <SelectContent alignItemWithTrigger={false}>
                            {(products ?? []).map((row) => (
                              <SelectItem key={row.id} value={row.id}>
                                {row.name} · {row.soldBy === "weight" ? `${formatMUR(row.sellingPrice)} / kg` : formatMUR(row.sellingPrice)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-3">
                  <Field label={byWeight ? "Grams" : "Qty"} error={lineError?.quantity?.message}>
                    <Input
                      type="number"
                      min={0}
                      step="1"
                      {...form.register(`lines.${index}.quantity`, { valueAsNumber: true })}
                    />
                  </Field>
                </div>
                {order || !vatMode.vatRegistered ? null : (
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
                              <SelectItem value="15">15%</SelectItem>
                              <SelectItem value="0">0%</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </Field>
                  </div>
                )}
                <div className={order ? "sm:col-span-3" : "sm:col-span-2"}>
                  <Field label={byWeight ? "Price per kg" : "Price"}>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      {...form.register(`lines.${index}.unitPrice`, { valueAsNumber: true })}
                    />
                  </Field>
                </div>
                <div className="flex items-end justify-between sm:col-span-1">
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
                {byWeight ? (
                  <p className="text-xs text-slate-500 sm:col-span-12">
                    {line?.quantity || 0} g × {formatMUR(line?.unitPrice || 0)} / kg ·{" "}
                    {formatMUR(pricedLineTotals([billed[index] ?? emptyBill], order ? "none" : priceMode).gross)}
                  </p>
                ) : null}
              </div>
            );
          })}
          {form.formState.errors.lines?.message ? (
            <p className="text-xs text-red-600">{form.formState.errors.lines.message}</p>
          ) : null}
          <div className="flex items-center justify-between">
            <Button type="button" variant="outline" size="sm" onClick={() => append(emptyLine)}>
              <Plus /> {t("Add line")}
            </Button>
            <div className="text-right text-sm">
              {order || totals.vat <= 0 ? null : (
                <p className="text-slate-500">
                  {priceMode === "inclusive" ? t("Includes VAT") : t("VAT")} {formatMUR(totals.vat)}
                </p>
              )}
              <p className="font-semibold">
                {t("Total")} {formatMUR(totals.gross)}
              </p>
            </div>
          </div>
        </section>

        <Field label="Notes">
          <Textarea rows={2} {...form.register("notes")} placeholder={t("Optional note")} />
        </Field>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("Cancel")}
          </Button>
          <Button type="submit">{order ? t("Save changes") : t("Create sale")}</Button>
        </div>
      </form>
    </FormModal>
  );
}
