"use client";

import * as React from "react";
import { ExternalLink, FileText, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createAdminBill,
  deleteAdminBill,
  sendAdminBill,
  type AdminBill,
  type AdminProduct,
} from "@/lib/api";
import { toastError, toastSuccess } from "@/lib/toast";
import { cn, formatCurrency } from "@/lib/utils";

interface BillingPanelProps {
  bills: AdminBill[];
  products: AdminProduct[];
  onChange: (bills: AdminBill[]) => void;
}

const INDIA_COUNTRY_CODE = "91";

type BillLine = {
  id: string;
  productId?: string;
  label: string;
  unitPrice: number;
  qty: number;
};

function formatDisplayPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith(INDIA_COUNTRY_CODE) && digits.length === 12) {
    return `+${INDIA_COUNTRY_CODE} ${digits.slice(2)}`;
  }
  if (digits.length === 10) {
    return `+${INDIA_COUNTRY_CODE} ${digits}`;
  }
  return phone.startsWith("+") ? phone : `+${digits}`;
}

function lineAmount(line: BillLine) {
  return Math.max(0, Math.round(line.unitPrice) * Math.max(1, line.qty));
}

function newLineId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function BillingPanel({ bills, products, onChange }: BillingPanelProps) {
  const [form, setForm] = React.useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    notes: "",
  });
  const [lines, setLines] = React.useState<BillLine[]>([]);
  const [customName, setCustomName] = React.useState("");
  const [customPrice, setCustomPrice] = React.useState("");
  const [productQuery, setProductQuery] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [sendingId, setSendingId] = React.useState<string | null>(null);

  const total = React.useMemo(
    () => lines.reduce((sum, line) => sum + lineAmount(line), 0),
    [lines],
  );

  const filteredProducts = React.useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const list = products.filter((p) => p.published !== false);
    if (!q) return list.slice(0, 40);
    return list
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.collection.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [products, productQuery]);

  function addProduct(product: AdminProduct) {
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) =>
          line.id === existing.id ? { ...line, qty: line.qty + 1 } : line,
        );
      }
      return [
        ...current,
        {
          id: newLineId(),
          productId: product.id,
          label: product.name,
          unitPrice: product.price,
          qty: 1,
        },
      ];
    });
    toastSuccess("Item added", product.name);
  }

  function addCustomItem() {
    const label = customName.trim();
    const unitPrice = Number(customPrice);
    if (!label) {
      toastError(new Error("Enter an item name"), "Missing item");
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      toastError(new Error("Enter a valid item amount"), "Invalid amount");
      return;
    }
    setLines((current) => [
      ...current,
      {
        id: newLineId(),
        label,
        unitPrice: Math.round(unitPrice),
        qty: 1,
      },
    ]);
    setCustomName("");
    setCustomPrice("");
  }

  function updateLine(id: string, patch: Partial<BillLine>) {
    setLines((current) =>
      current.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    );
  }

  function removeLine(id: string) {
    setLines((current) => current.filter((line) => line.id !== id));
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (lines.length === 0 || total <= 0) {
      toastError(
        new Error("Add at least one item with an amount"),
        "Empty bill",
      );
      return;
    }
    const local = form.customerPhone.replace(/\D/g, "").slice(0, 10);
    if (local.length !== 10) {
      toastError(
        new Error("Enter a valid 10-digit mobile number"),
        "Invalid phone",
      );
      return;
    }
    if (!form.customerName.trim()) {
      toastError(new Error("Enter customer name"), "Missing name");
      return;
    }

    const phone = `${INDIA_COUNTRY_CODE}${local}`;
    const items = lines.map((line) => ({
      label: line.qty > 1 ? `${line.label} × ${line.qty}` : line.label,
      amount: lineAmount(line),
    }));
    const description = items.map((item) => item.label).join(", ");

    setSaving(true);
    try {
      const created = await createAdminBill({
        customerName: form.customerName.trim(),
        customerPhone: phone,
        customerEmail: form.customerEmail.trim() || null,
        amount: total,
        description,
        items,
        notes: form.notes.trim(),
      });
      onChange([created, ...bills]);
      setForm({
        customerName: "",
        customerPhone: "",
        customerEmail: "",
        notes: "",
      });
      setLines([]);
      setProductQuery("");
      toastSuccess(
        created.pdfUrl ? "Bill + PDF created" : "Bill created",
        created.customerName,
      );
    } catch (reason) {
      toastError(reason, "Unable to create bill");
    } finally {
      setSaving(false);
    }
  }

  async function handleSend(bill: AdminBill) {
    setSendingId(bill.id);
    try {
      const result = await sendAdminBill(bill.id);
      onChange(bills.map((item) => (item.id === bill.id ? result.bill : item)));
      toastSuccess("WhatsApp bill ready", "Opening chat with PDF link…");
      window.open(result.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (reason) {
      toastError(reason, "Unable to prepare bill");
    } finally {
      setSendingId(null);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteAdminBill(id);
      onChange(bills.filter((item) => item.id !== id));
      toastSuccess("Bill deleted");
    } catch (reason) {
      toastError(reason, "Unable to delete bill");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl">Create bill</CardTitle>
            <CardDescription>
              Search catalog items or add custom lines. Total updates
              automatically, then we generate a PDF invoice.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  placeholder="Customer name"
                  value={form.customerName}
                  onChange={(e) =>
                    setForm((c) => ({ ...c, customerName: e.target.value }))
                  }
                  required
                />
                <div className="flex">
                  <span
                    aria-hidden
                    className="inline-flex h-10 shrink-0 items-center border border-r-0 border-input bg-secondary px-3 text-sm font-medium text-muted-foreground"
                  >
                    +91
                  </span>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="10-digit mobile number"
                    className="rounded-l-none"
                    value={form.customerPhone}
                    onChange={(e) =>
                      setForm((c) => ({
                        ...c,
                        customerPhone: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10),
                      }))
                    }
                    required
                    minLength={10}
                    maxLength={10}
                    pattern="[0-9]{10}"
                  />
                </div>
                <Input
                  type="email"
                  placeholder="Email (optional)"
                  className="sm:col-span-2"
                  value={form.customerEmail}
                  onChange={(e) =>
                    setForm((c) => ({ ...c, customerEmail: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">Catalog items</p>
                  <p className="text-xs text-muted-foreground">
                    Click an item to add it
                  </p>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search products by name, category, collection…"
                    className="pl-9"
                  />
                </div>
                <div className="max-h-52 overflow-y-auto border border-border">
                  {filteredProducts.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No products match this search.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {filteredProducts.map((product) => {
                        const selectedQty =
                          lines.find((line) => line.productId === product.id)
                            ?.qty ?? 0;
                        return (
                          <li key={product.id}>
                            <button
                              type="button"
                              onClick={() => addProduct(product)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-secondary/60",
                                selectedQty > 0 && "bg-brand/5",
                              )}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium">
                                  {product.name}
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {product.collection} · {product.category}
                                </span>
                              </span>
                              <span className="shrink-0 text-sm font-medium">
                                {formatCurrency(product.price)}
                                {selectedQty > 0 ? (
                                  <span className="ml-2 text-xs text-brand">
                                    ×{selectedQty}
                                  </span>
                                ) : null}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">Custom item</p>
                <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
                  <Input
                    placeholder="Item name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                  />
                  <Input
                    type="number"
                    min={0}
                    placeholder="Amount"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addCustomItem}
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">
                  Selected lines ({lines.length})
                </p>
                {lines.length === 0 ? (
                  <p className="border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                    No items yet. Search the catalog or add a custom line.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-border">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">Item</th>
                          <th className="px-3 py-2 font-medium">Qty</th>
                          <th className="px-3 py-2 font-medium">Price</th>
                          <th className="px-3 py-2 font-medium">Line</th>
                          <th className="px-3 py-2 font-medium" />
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((line) => (
                          <tr key={line.id} className="border-t border-border">
                            <td className="px-3 py-2">
                              <Input
                                value={line.label}
                                onChange={(e) =>
                                  updateLine(line.id, {
                                    label: e.target.value,
                                  })
                                }
                                className="h-9"
                              />
                            </td>
                            <td className="px-3 py-2 w-24">
                              <Input
                                type="number"
                                min={1}
                                value={line.qty}
                                onChange={(e) =>
                                  updateLine(line.id, {
                                    qty: Math.max(
                                      1,
                                      Number(e.target.value) || 1,
                                    ),
                                  })
                                }
                                className="h-9"
                              />
                            </td>
                            <td className="px-3 py-2 w-32">
                              <Input
                                type="number"
                                min={0}
                                value={line.unitPrice}
                                onChange={(e) =>
                                  updateLine(line.id, {
                                    unitPrice: Math.max(
                                      0,
                                      Math.round(Number(e.target.value) || 0),
                                    ),
                                  })
                                }
                                className="h-9"
                              />
                            </td>
                            <td className="px-3 py-2 font-medium whitespace-nowrap">
                              {formatCurrency(lineAmount(line))}
                            </td>
                            <td className="px-3 py-2">
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                aria-label="Remove item"
                                onClick={() => removeLine(line.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="flex items-center justify-between border border-border bg-secondary/40 px-4 py-3">
                  <span className="text-sm text-muted-foreground">
                    Auto total
                  </span>
                  <span className="text-xl font-semibold">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>

              <Textarea
                placeholder="Notes (optional)"
                value={form.notes}
                onChange={(e) =>
                  setForm((c) => ({ ...c, notes: e.target.value }))
                }
                rows={2}
              />

              <Button
                type="submit"
                variant="brand"
                disabled={saving || lines.length === 0 || total <= 0}
              >
                {saving ? "Creating PDF…" : "Create bill + PDF"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit xl:sticky xl:top-6">
          <CardHeader>
            <CardTitle className="font-display text-xl">Invoice preview</CardTitle>
            <CardDescription>
              Live preview of what goes on the PDF.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border border-border bg-background p-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <p className="font-display text-lg">The Gentleman Store</p>
                  <p className="text-xs text-muted-foreground">Tax invoice preview</p>
                </div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Draft
                </p>
              </div>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Bill to
                  </p>
                  <p className="font-medium">
                    {form.customerName.trim() || "Customer name"}
                  </p>
                  <p className="text-muted-foreground">
                    {form.customerPhone
                      ? `+91 ${form.customerPhone}`
                      : "+91 —"}
                  </p>
                  {form.customerEmail ? (
                    <p className="text-muted-foreground">{form.customerEmail}</p>
                  ) : null}
                </div>
                <div className="sm:text-right">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Total
                  </p>
                  <p className="text-2xl font-semibold">{formatCurrency(total)}</p>
                </div>
              </div>

              <div className="mt-4 border-t border-border pt-3">
                {lines.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Items will appear here
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {lines.map((line) => (
                      <li
                        key={line.id}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <span className="min-w-0">
                          <span className="block font-medium">
                            {line.label || "Untitled item"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatCurrency(line.unitPrice)} × {line.qty}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium">
                          {formatCurrency(lineAmount(line))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {form.notes.trim() ? (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Notes
                  </p>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{form.notes}</p>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">
            Bills ({bills.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {bills.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">No bills yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-t border-border text-left text-sm">
                <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Phone</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">PDF</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr
                      key={bill.id}
                      className="border-t border-border align-middle hover:bg-secondary/30"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium">{bill.customerName}</p>
                        {bill.description ? (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">
                            {bill.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDisplayPhone(bill.customerPhone)}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {formatCurrency(bill.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-secondary px-2 py-0.5 text-xs uppercase tracking-wider">
                          {bill.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {bill.pdfUrl ? (
                          <a
                            href={bill.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-brand hover:underline"
                          >
                            <FileText className="h-4 w-4" />
                            View PDF
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="brand"
                            disabled={sendingId === bill.id}
                            onClick={() => void handleSend(bill)}
                          >
                            {sendingId === bill.id
                              ? "Preparing…"
                              : "Send WhatsApp"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleDelete(bill.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
