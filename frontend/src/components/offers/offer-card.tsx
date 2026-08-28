"use client";

import Link from "next/link";
import { ArrowRight, Info, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Offer } from "@/data/offers";

export function OfferCard({ offer }: { offer: Offer }) {
  return (
    <div className="h-full rounded-lg border p-6 transition-shadow hover:shadow-md sm:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand/10">
          <Tag className="h-5 w-5 text-brand" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl tracking-wide">{offer.title}</h3>
            {offer.terms ? (
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                    aria-label={`Terms for ${offer.title}`}
                  >
                    <Info className="h-4 w-4" />
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Terms &amp; conditions</DialogTitle>
                    <DialogDescription>{offer.title}</DialogDescription>
                  </DialogHeader>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {offer.terms}
                  </p>
                  {offer.expiresAt ? (
                    <p className="text-xs text-muted-foreground">
                      Valid through {offer.expiresAt}. Not available after this
                      date.
                    </p>
                  ) : null}
                </DialogContent>
              </Dialog>
            ) : null}
          </div>
          <p className="mt-1 text-lg font-semibold text-brand">{offer.discount}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {offer.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {offer.code ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1 font-mono text-xs">
                Code: {offer.code}
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground">
              {offer.validUntil.startsWith("Valid")
                ? offer.validUntil
                : `Valid until ${offer.validUntil}`}
            </span>
          </div>
          {offer.collection ? (
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href={`/collections/${offer.collection}`}>
                View Collection
                <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
