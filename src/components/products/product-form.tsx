"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field, FormModal } from "@/components/shared/form-modal";
import { ImageUpload } from "@/components/shared/image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useTranslate } from "@/i18n/use-translate";
import { formatProfitMargin, nextBarcode } from "@/lib/products";
import { useAppStore } from "@/store/app-store";
import type { Product } from "@/types";

const schema = z.object({
  name: z.string().min(1, "Product name is required"),
  soldBy: z.enum(["piece", "weight"]),
  sellingPrice: z.number().min(0, "Selling price cannot be negative"),
  buyingPrice: z.number().min(0, "Buying price cannot be negative"),
  image: z.string().nullable(),
});

type Values = z.infer<typeof schema>;

export function ProductForm({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
}) {
  const createProduct = useAppStore((state) => state.createProduct);
  const updateProduct = useAppStore((state) => state.updateProduct);
  const { t } = useTranslate();
  const [barcodeOn, setBarcodeOn] = useState(false);
  const [barcode, setBarcode] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      soldBy: "piece",
      sellingPrice: 0,
      buyingPrice: 0,
      image: null,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (product) {
      setBarcodeOn(Boolean(product.barcode.trim()));
      setBarcode(product.barcode);
      form.reset({
        name: product.name,
        soldBy: product.soldBy === "weight" ? "weight" : "piece",
        sellingPrice: product.sellingPrice,
        buyingPrice: product.buyingPrice,
        image: product.image,
      });
      return;
    }
    setBarcodeOn(false);
    setBarcode("");
    form.reset({
      name: "",
      soldBy: "piece",
      sellingPrice: 0,
      buyingPrice: 0,
      image: null,
    });
  }, [open, product, form]);

  const sellingPrice = form.watch("sellingPrice");
  const buyingPrice = form.watch("buyingPrice");
  const soldBy = form.watch("soldBy");
  const byWeight = soldBy === "weight";

  const generateBarcode = () => {
    const taken = useAppStore
      .getState()
      .products.filter((row) => row.id !== product?.id)
      .map((row) => row.barcode);
    setBarcode(nextBarcode(taken));
  };

  const onSubmit = (values: Values) => {
    const code = barcodeOn ? barcode.trim() : "";
    if (barcodeOn && !code) {
      toast.error(t("Barcode is required."));
      return;
    }
    const payload = {
      name: values.name,
      soldBy: values.soldBy,
      sellingPrice: values.sellingPrice,
      buyingPrice: values.buyingPrice,
      barcode: code,
      image: values.image,
    };
    const result = product ? updateProduct(product.id, payload) : createProduct(payload);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(product ? "Product updated" : "Product created");
    onOpenChange(false);
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      title={product ? "Edit product" : "Add product"}
      description="Sellable products. Barcode and photo are optional."
    >
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <Field label="Product name" error={form.formState.errors.name?.message}>
          <Input {...form.register("name")} placeholder="Still water 500ml" />
        </Field>
        <Field label="Sold by">
          <Controller
            control={form.control}
            name="soldBy"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="piece">{t("Piece")}</SelectItem>
                  <SelectItem value="weight">{t("Weight")}</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          <p className="text-xs text-slate-500">
            {t(byWeight ? "The selling and buying prices are for 1 kg." : "The selling and buying prices are for one piece.")}
          </p>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={byWeight ? "Selling price per kg (MUR)" : "Selling price (MUR)"}
            error={form.formState.errors.sellingPrice?.message}
          >
            <Input type="number" min={0} step="0.01" {...form.register("sellingPrice", { valueAsNumber: true })} />
          </Field>
          <Field
            label={byWeight ? "Buying price per kg (MUR)" : "Buying price (MUR)"}
            error={form.formState.errors.buyingPrice?.message}
          >
            <Input type="number" min={0} step="0.01" {...form.register("buyingPrice", { valueAsNumber: true })} />
          </Field>
        </div>
        <Field label="Margin profit">
          <Input
            readOnly
            value={formatProfitMargin(sellingPrice, buyingPrice)}
            className="bg-slate-50"
          />
          <p className="text-xs text-slate-500">{t("Calculated from the selling and buying prices.")}</p>
        </Field>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">{t("Barcode")}</span>
            <Switch checked={barcodeOn} onCheckedChange={setBarcodeOn} aria-label={t("Barcode")} />
          </div>
          <div className="flex gap-2">
            <Input
              value={barcode}
              disabled={!barcodeOn}
              onChange={(event) => setBarcode(event.target.value)}
              className="font-mono"
              placeholder={t("Generate or type a barcode")}
            />
            <Button type="button" variant="outline" disabled={!barcodeOn} onClick={generateBarcode}>
              {t("Generate")}
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            {t(barcodeOn ? "Turn this off to save without a barcode." : "Barcode is off for this product.")}
          </p>
        </div>
        <Controller
          control={form.control}
          name="image"
          render={({ field }) => (
            <ImageUpload
              label={t("Image (optional)")}
              hint={t("You can save the product without a photo.")}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{product ? "Save changes" : "Create product"}</Button>
        </div>
      </form>
    </FormModal>
  );
}
