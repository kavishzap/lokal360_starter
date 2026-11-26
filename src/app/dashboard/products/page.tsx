"use client";

import { useMemo, useState } from "react";
import { Package, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ProductForm } from "@/components/products/product-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/i18n/use-translate";
import { formatMUR } from "@/lib/format";
import { formatProfitMargin } from "@/lib/products";
import { useAppStore } from "@/store/app-store";
import type { Product } from "@/types";

export default function ProductsPage() {
  const { t } = useTranslate();
  const products = useAppStore((state) => state.products);
  const deleteProduct = useAppStore((state) => state.deleteProduct);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...(products ?? [])]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((product) => {
        if (!needle) return true;
        return (
          product.name.toLowerCase().includes(needle) ||
          product.barcode.toLowerCase().includes(needle)
        );
      });
  }, [products, query]);

  const columns: DataTableColumn<Product>[] = [
    {
      header: "Product",
      cell: (product) => (
        <div className="flex items-center gap-3">
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image} alt="" className="size-10 rounded-lg object-cover" />
          ) : (
            <div className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <Package className="size-4" />
            </div>
          )}
          <p className="font-medium">{product.name}</p>
        </div>
      ),
    },
    {
      header: "Barcode",
      cell: (product) =>
        product.barcode ? (
          <span className="font-mono text-sm">{product.barcode}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      header: "Sold by",
      cell: (product) => t(product.soldBy === "weight" ? "Per kg" : "Per piece"),
    },
    {
      header: "Selling price",
      cell: (product) =>
        product.soldBy === "weight" ? `${formatMUR(product.sellingPrice)} / kg` : formatMUR(product.sellingPrice),
    },
    {
      header: "Buying price",
      cell: (product) =>
        product.soldBy === "weight" ? `${formatMUR(product.buyingPrice)} / kg` : formatMUR(product.buyingPrice),
    },
    {
      header: t("Margin profit"),
      cell: (product) => formatProfitMargin(product.sellingPrice, product.buyingPrice),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (product) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${product.name}`}
            onClick={() => {
              setEditing(product);
              setOpen(true);
            }}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${product.name}`}
            onClick={() => setDeleting(product)}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        description="Sellable products. Barcode and photo are optional."
        actionLabel="Add product"
        onAction={() => {
          setEditing(null);
          setOpen(true);
        }}
      />
      <div className="mb-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search products..."
          className="sm:max-w-xs"
        />
      </div>
      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(product) => product.id}
        empty={
          <EmptyState
            icon={Package}
            title="No products found"
            description="Add a product with its prices. A photo is optional."
            actionLabel="Add product"
            onAction={() => {
              setEditing(null);
              setOpen(true);
            }}
          />
        }
      />
      <ProductForm
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setEditing(null);
        }}
        product={editing}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => !next && setDeleting(null)}
        title="Delete product?"
        description="This removes the product from the list."
        onConfirm={() => {
          if (!deleting) return;
          const result = deleteProduct(deleting.id);
          if (!result.ok) toast.error(result.error);
          else toast.success("Product deleted");
          setDeleting(null);
        }}
      />
    </div>
  );
}
