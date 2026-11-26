"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/i18n/use-translate";
import { formatMUR } from "@/lib/format";
import type { ImportIssue, ParsedProduct } from "@/lib/product-import";
import { useAppStore } from "@/store/app-store";

const EXAMPLE = ["Chicken burger", "180.00", "95.00", "2000000000001"];

export default function DataImportPage() {
  const { t } = useTranslate();
  const products = useAppStore((state) => state.products);
  const importProducts = useAppStore((state) => state.importProducts);
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [ready, setReady] = useState<ParsedProduct[]>([]);
  const [issues, setIssues] = useState<ImportIssue[]>([]);
  const [reading, setReading] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    const allowed = /\.(xlsx|xls)$/i.test(file.name);
    if (!allowed) {
      toast.error(t("Choose an Excel file (.xlsx or .xls)."));
      return;
    }
    setReading(true);
    try {
      const { parseProductSheet } = await import("@/lib/product-import");
      const parsed = parseProductSheet(
        await file.arrayBuffer(),
        (products ?? []).map((product) => ({ name: product.name, barcode: product.barcode }))
      );
      if (!parsed.ok) {
        setReady([]);
        setIssues([]);
        setFileName("");
        toast.error(t(parsed.error));
        return;
      }
      setFileName(file.name);
      setReady(parsed.ready);
      setIssues(parsed.issues);
    } catch {
      toast.error(t("Could not read this file."));
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function downloadTemplate() {
    const { productImportTemplate } = await import("@/lib/product-import");
    const url = URL.createObjectURL(productImportTemplate());
    const link = document.createElement("a");
    link.href = url;
    link.download = "products-import.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  }

  function importReady() {
    const result = importProducts(ready);
    if (!result.ok) {
      toast.error(t(result.error));
      return;
    }
    const skipped = issues.length
      ? ` ${issues.length} ${t("rows were skipped")}.`
      : "";
    toast.success(`${ready.length} ${t("products imported")}.${skipped}`);
    setReady([]);
    setIssues([]);
    setFileName("");
  }

  return (
    <div>
      <PageHeader
        title="Data import"
        description="Import products from an Excel file. The first row must use these columns."
      >
        <Button variant="outline" className="h-9 px-3" onClick={downloadTemplate}>
          {t("Download template")}
        </Button>
      </PageHeader>

      <section className="mb-6 overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-800">{t("File format")}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">name</th>
                <th className="px-5 py-3 font-medium">selling_price</th>
                <th className="px-5 py-3 font-medium">buying_price</th>
                <th className="px-5 py-3 font-medium">barcode</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-slate-100">
                {EXAMPLE.map((value) => (
                  <td key={value} className="px-5 py-3 text-slate-700">
                    {value}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-6 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="sr-only"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
          <Button className="h-9 px-3" disabled={reading} onClick={() => inputRef.current?.click()}>
            <FileSpreadsheet />
            {t("Choose file")}
          </Button>
          <p className="text-sm text-slate-500">{fileName || t("No file chosen")}</p>
        </div>
      </section>

      {ready.length || issues.length ? (
        <div className="space-y-6">
          <section className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-800">
                {t("Ready to import")} ({ready.length})
              </h2>
              <Button className="h-9 px-3" disabled={!ready.length} onClick={importReady}>
                {t("Import products")}
              </Button>
            </div>
            {ready.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">{t("Row")}</th>
                      <th className="px-5 py-3 font-medium">name</th>
                      <th className="px-5 py-3 font-medium">selling_price</th>
                      <th className="px-5 py-3 font-medium">buying_price</th>
                      <th className="px-5 py-3 font-medium">barcode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ready.map((product) => (
                      <tr key={product.row} className="border-t border-slate-100">
                        <td className="px-5 py-3 text-slate-500">{product.row}</td>
                        <td className="px-5 py-3 font-medium text-slate-800">{product.name}</td>
                        <td className="px-5 py-3">{formatMUR(product.sellingPrice)}</td>
                        <td className="px-5 py-3">{formatMUR(product.buyingPrice)}</td>
                        <td className="px-5 py-3 font-mono">{product.barcode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-4 text-sm text-slate-500">{t("No rows are ready to import.")}</p>
            )}
          </section>

          {issues.length ? (
            <section className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-800">
                  {t("Skipped rows")} ({issues.length})
                </h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {issues.map((issue) => (
                  <li key={`${issue.row}-${issue.message}`} className="px-5 py-3 text-sm text-slate-700">
                    <span className="font-medium">{t("Row")} {issue.row}.</span> {t(issue.message)}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
