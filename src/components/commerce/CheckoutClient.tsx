"use client";

import { useState } from "react";
import { orderTotals } from "@/lib/order-totals";
import { useCart } from "@/lib/CartContext";
import type { Locale } from "@/types/common";

export type CheckoutLabels = {
  title: string;
  intro: string;
  contactTitle: string;
  orderSummary: string;
  subtotal: string;
  shipping: string;
  tax: string;
  total: string;
  free: string;
  complete: string;
  fields: string[];
};

export default function CheckoutClient({ lang, labels }: { lang: Locale; labels: CheckoutLabels }) {
  const { items } = useCart();
  const [values, setValues] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { subtotal, shipping, tax, total } = orderTotals(items);
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(lang === "nl" ? "nl-NL" : "en-US", {
      style: "currency",
      currency: "EUR",
    }).format(value);

  async function startCheckout() {
    setError("");
    if (!values[0]) {
      setError("Email is required.");
      return;
    }
    setLoading(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          items,
          customer: {
            email: values[0],
            name: [values[1], values[2]].filter(Boolean).join(" "),
            shipping_address: {
              line1: values[3],
              city: values[4],
              postal_code: values[5],
              country: values[6],
            },
          },
        }),
      });
      const data = (await response.json()) as { checkoutUrl?: string; error?: string };

      if (!response.ok || !data.checkoutUrl) {
        setError(data.error || "Checkout failed.");
        return;
      }

      window.location.href = data.checkoutUrl;
    } catch {
      setError(lang === "nl" ? "Afrekenen mislukt. Controleer je verbinding." : "Checkout failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-noise">
      <div className="mx-auto max-w-screen-xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-9 max-w-3xl">
          <h1 className="mb-3 font-headline text-4xl font-bold uppercase tracking-tight text-on-surface sm:text-5xl">
            {labels.title}
          </h1>
          <p className="text-base leading-relaxed text-tertiary sm:text-lg">{labels.intro}</p>
        </div>
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <form id="checkout" onSubmit={(event) => {
            event.preventDefault();
            if (!loading && items.length) void startCheckout();
          }} className="grid gap-5 border border-outline-variant/20 bg-surface-container-high p-5 sm:p-6">
            <h2 className="font-headline text-xl font-bold uppercase text-on-surface">{labels.contactTitle}</h2>
            {labels.fields.map((field, index) => (
              <label key={field} className="grid gap-2">
                <span className="font-label text-xs uppercase tracking-widest text-tertiary">{field}</span>
                <input
                  type={index === 0 ? "email" : "text"}
                  autoComplete={["email", "given-name", "family-name", "address-line1", "address-level2", "postal-code", "country-name"][index]}
                  required
                  value={values[index] || ""}
                  onChange={(event) => setValues({ ...values, [index]: event.currentTarget.value })}
                  className="border-b border-outline-variant bg-surface-container-highest px-3 py-3 text-on-surface outline-none focus:border-primary"
                />
              </label>
            ))}
          </form>
          <aside className="h-fit border border-outline-variant/20 bg-surface-container-low p-6 lg:sticky lg:top-24">
            <h2 className="mb-5 font-headline text-xl font-bold uppercase">{labels.orderSummary}</h2>
            <div className="mb-6 space-y-3 text-sm text-tertiary">
              <div className="flex justify-between gap-6">
                <span>{labels.subtotal}</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between gap-6">
                <span>{labels.shipping}</span>
                <span>{shipping === 0 ? labels.free : formatCurrency(shipping)}</span>
              </div>
              <div className="flex justify-between gap-6">
                <span>{labels.tax}</span>
                <span>{formatCurrency(tax)}</span>
              </div>
            </div>
            <div className="mb-6 flex justify-between gap-6 border-t border-outline-variant/20 pt-4 font-headline text-xl font-bold text-primary">
              <span>{labels.total}</span>
              <span>{formatCurrency(total)}</span>
            </div>
            {!items.length && (
              <a className="mb-4 block py-3 underline" href={`/${lang}/shop`}>
                {lang === "nl" ? "Je winkelwagen is leeg. Bekijk de shop" : "Your cart is empty. Browse the shop"}
              </a>
            )}
            <button
              disabled={loading || items.length === 0}
              form="checkout"
              className="btn-primary-glow w-full rounded-sm px-6 py-4 font-headline text-sm font-bold uppercase tracking-widest text-on-primary"
              type="submit"
            >
              {loading ? "..." : labels.complete}
            </button>
            {error ? <p role="alert" className="mt-3 text-sm text-error">{error}</p> : null}
          </aside>
        </div>
      </div>
    </div>
  );
}
