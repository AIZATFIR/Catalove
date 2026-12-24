"use client";

import Image from "next/image";
import { Image as ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useCatalogImageSource } from "@/hooks/useCatalogImageSource";

interface ProductImageProps {
  src?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/** Keeps catalog cards composed when a remote product photo is unavailable. */
export function ProductImage({ src, alt, sizes, priority, className = "" }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const displaySrc = useCatalogImageSource(src);

  useEffect(() => setFailed(false), [src]);

  if (!src || !displaySrc || failed) {
    return (
      <div className={`relative flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden bg-stone-100 text-stone-500 ${className}`} role="img" aria-label={`${alt} — foto belum tersedia`}>
        <ImageIcon className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
        <span className="px-3 text-center text-xs font-medium">Foto belum tersedia</span>
      </div>
    );
  }

  if (displaySrc.startsWith("blob:") || displaySrc.startsWith("data:")) {
    return (
      // Temporary browser previews remain visible while the seller is editing a product.
      // Persistent production uploads need the configured storage driver.
      <img src={displaySrc} alt={alt} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
    );
  }

  return (
    <Image
      src={displaySrc}
      unoptimized={displaySrc.startsWith("/api/catalog-image/")}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
