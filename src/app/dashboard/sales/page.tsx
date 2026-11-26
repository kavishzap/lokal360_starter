"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { OrderStatusBadge } from "@/components/shared/order-status-badge";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { OrderForm } from "@/components/orders/order-form";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateRequest } from "@/hooks/use-create-request";
import { useTranslate } from "@/i18n/use-translate";
import { invoiceTotals } from "@/lib/accounting";
import { formatDateTime, formatMUR } from "@/lib/format";
import { ORDER_STATUSES, orderTotal } from "@/lib/orders";
import { formatLineQuantity, lineSoldBy } from "@/lib/products";
import { useAppStore } from "@/store/app-store";
import type { Invoice, Order } from "@/types";

type SaleRow = {
  id: string;
  kind: "order" | "invoice";
  number: string;
  customerName: string;
  customerPhone: string;
  items: { name: string; quantity: number; productId?: string | null }[];
  total: number;
  vat: number;
  status: string;
  createdAt: string;
  order: Order | null;
  invoice: Invoice | null;
};

export default function SalesPage() {
  const { t } = useTranslate();
  const orders = useAppStore((state) => state.orders);
  const invoices = useAppStore((state) => state.invoices);
  const products = useAppStore((state) => state.products);
  const deleteOrder = useAppStore((state) => state.deleteOrder);
  const voidInvoice = useAppStore((state) => state.voidInvoice);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState<SaleRow | null>(null);

  useCreateRequest("order", () => {
    setEditing(null);
    setOpen(true);
  });

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows: SaleRow[] = [
      ...(orders ?? []).map((order) => ({
        id: order.id,
        kind: "order" as const,
        number: order.orderNumber,
        customerName: order.customerName ?? "",
        customerPhone: order.customerPhone ?? "",
        items: order.items.map((item) => ({ name: item.name, quantity: item.quantity, productId: item.productId })),
        total: orderTotal(order),
        vat: 0,
        status: order.status,
        createdAt: order.createdAt,
        order,
        invoice: null,
      })),
      ...(invoices ?? [])
        .filter((invoice) => invoice.source === "sale")
        .map((invoice) => {
          const totals = invoiceTotals(invoice);
          return {
          id: invoice.id,
          kind: "invoice" as const,
          number: invoice.number,
          customerName: invoice.customerName,
          customerPhone: invoice.customerPhone,
          items: invoice.lines.map((line) => ({
            name: line.description,
            quantity: line.quantity,
            productId: line.productId,
          })),
          total: totals.gross,
          vat: totals.vat,
          status: invoice.status,
          createdAt: invoice.createdAt,
          order: null,
          invoice,
          };
        }),
    ];
    return rows
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((row) => {
        const matchesQuery =
          !needle ||
          row.number.toLowerCase().includes(needle) ||
          row.customerName.toLowerCase().includes(needle) ||
          row.customerPhone.toLowerCase().includes(needle) ||
          row.items.some((item) => item.name.toLowerCase().includes(needle));
        const matchesStatus = status === "all" || status == null || row.status === status;
        return matchesQuery && matchesStatus;
      });
  }, [orders, invoices, query, status]);

  const columns: DataTableColumn<SaleRow>[] = [
    {
      header: "Sale",
      cell: (row) => <span className="font-medium">{row.number || "—"}</span>,
    },
    {
      header: "Customer",
      cell: (row) =>
        row.customerName || row.customerPhone ? (
          <div>
            <p>{row.customerName || "—"}</p>
            {row.customerPhone ? <p className="text-xs text-slate-500">{row.customerPhone}</p> : null}
          </div>
        ) : (
          "—"
        ),
    },
    {
      header: "Products",
      cell: (row) => (
        <p className="max-w-xs truncate text-sm">
          {row.items
            .map((item) => {
              const soldBy = lineSoldBy(products ?? [], { productId: item.productId, description: item.name });
              return `${formatLineQuantity(soldBy, item.quantity)} ${item.name}`;
            })
            .join(", ")}
        </p>
      ),
    },
    {
      header: "Total",
      cell: (row) => (
        <div>
          <p className="font-medium">{formatMUR(row.total)}</p>
          {row.vat > 0 ? (
            <p className="text-xs text-slate-500">
              {t("VAT")} {formatMUR(row.vat)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      header: "Status",
      cell: (row) =>
        row.kind === "order" && row.order ? (
          <OrderStatusBadge status={row.order.status} />
        ) : (
          <span className="capitalize">{row.status}</span>
        ),
    },
    {
      header: "Created",
      cell: (row) => formatDateTime(row.createdAt),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          {row.order ? (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setEditing(row.order);
                setOpen(true);
              }}
            >
              <Pencil />
            </Button>
          ) : null}
          <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(row)}>
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sales"
        description="Record a sale by choosing a product."
        actionLabel="Add sale"
        onAction={() => {
          setEditing(null);
          setOpen(true);
        }}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search sales..."
          className="sm:max-w-xs"
        />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 w-full bg-white sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {ORDER_STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="issued">Issued</SelectItem>
            <SelectItem value="void">Void</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(order) => order.id}
        empty={
          <EmptyState
            icon={ClipboardList}
            title="No sales found"
            description="Record a sale by choosing a product."
            actionLabel="Add sale"
            onAction={() => {
              setEditing(null);
              setOpen(true);
            }}
          />
        }
      />
      <OrderForm
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setEditing(null);
        }}
        order={editing}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => !next && setDeleting(null)}
        title={deleting?.invoice ? "Void sale?" : "Delete sale?"}
        description={
          deleting?.invoice
            ? `${deleting.number} stays in the series. The number is not used again.`
            : `This will remove ${deleting?.number ?? "the sale"} from the list.`
        }
        confirmLabel={deleting?.invoice ? "Void" : "Delete"}
        onConfirm={() => {
          if (!deleting) return;
          const result = deleting.invoice ? voidInvoice(deleting.invoice.id) : deleteOrder(deleting.id);
          if (!result.ok) toast.error(result.error);
          else toast.success(deleting.invoice ? "Sale voided" : "Sale deleted");
          setDeleting(null);
        }}
      />
    </div>
  );
}
