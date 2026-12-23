"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getProductDetailPath } from "@/lib/store-routing";
import ScrollExpand from "@/components/react-bits/ScrollExpand";
import type { Product } from "@/types/bakery";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";

export function CakeScrollShowcase({ products }: { products: Product[] }) {
  const pathname = usePathname() || "/";
  const settings = useBusinessSettings();
  const photos = useMemo(
    () =>
      products
        .filter((product) => product.is_active)
        .flatMap((product) =>
          product.images
            .filter((image) => image.storage_path)
            .map((image) => ({ product, image }))
        ),
    [products]
  );
  const [featured, setFeatured] = useState(photos[0] ?? null);

  useEffect(() => {
    if (photos.length) setFeatured(photos[0]);
  }, [photos]);

  if (!featured) return null;

  return (
    <section aria-label={featured.product.name}>
      <ScrollExpand
        src={featured.image.storage_path}
        alt={featured.image.alt_text || featured.product.name}
        title={featured.product.name}
        scrollHint=""
        startWidth={76}
        startHeight={72}
        startRadius={18}
        endRadius={0}
        mediaZoom={1.12}
        scrollDistance={0.7}
        startOffset={0.5}
        holdDistance={0.42}
        smoothing={0.08}
        overlayScrim={0.42}
        useWindowScroll
        className="catalove-product-expand"
        style={{ height: "100svh", minHeight: "520px" }}
      >
        <div className="max-w-2xl min-w-0 text-white">
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-white/80">
            {settings.scroll_showcase_eyebrow || "02 · Showcase"}
          </p>
          <h2 className="mt-2 break-words font-serif text-3xl font-medium leading-tight sm:text-6xl">
            {featured.product.name}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-white/85">
            Visual penuh yang fokus ke produkmu.
          </p>
          <Link
            href={getProductDetailPath(pathname, featured.product.slug)}
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-white/20 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-stone-950"
          >
            {settings.scroll_showcase_button || "Detail"}
          </Link>
        </div>
      </ScrollExpand>
    </section>
  );
}

export default CakeScrollShowcase;
