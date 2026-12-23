"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils/formatters";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { getProductDetailPath } from "@/lib/store-routing";

export interface Skiper17CardData {
  id: number | string;
  image: string;
  title: string;
  subtitle?: string;
  chapter?: string;
  storyLine?: string;
  price?: number;
  slug?: string;
  leadTime?: number;
  alt?: string;
}

export interface StickyCard002Props {
  cards: Skiper17CardData[];
  className?: string;
  containerClassName?: string;
  imageClassName?: string;
}

export function StickyCard002({
  cards,
  className,
  containerClassName,
  imageClassName,
}: StickyCard002Props) {
  const pathname = usePathname() || "/";
  const settings = useBusinessSettings();
  const currency = settings.currency_symbol || "Rp";
  const container = useRef<HTMLDivElement>(null);
  const imageRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const imageElements = imageRefs.current.slice(0, cards.length);
      if (imageElements.length < 2 || imageElements.some((image) => !image)) return;

      gsap.set(imageElements[0], { yPercent: 0, scale: 1, rotation: 0 });
      imageElements.slice(1).forEach((image) => {
        if (image) gsap.set(image, { yPercent: 100, scale: 1, rotation: 0 });
      });

      const frame = container.current?.querySelector<HTMLElement>("[data-sticky-frame]");
      if (!container.current || !frame) return;

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: container.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (imageElements.length - 1)}`,
          pin: frame,
          scrub: 0.7,
          pinSpacing: true,
          invalidateOnRefresh: true,
        },
      });

      for (let index = 0; index < imageElements.length - 1; index++) {
        const currentImage = imageElements[index];
        const nextImage = imageElements[index + 1];
        if (!currentImage || !nextImage) continue;

        timeline.to(currentImage, { scale: 0.88, rotation: 2, duration: 1, ease: "none" }, index);
        timeline.to(nextImage, { yPercent: 0, duration: 1, ease: "none" }, index);
      }

      const resizeObserver = new ResizeObserver(() => ScrollTrigger.refresh());
      resizeObserver.observe(container.current);

      return () => {
        resizeObserver.disconnect();
        timeline.kill();
      };
    });

    return () => media.revert();
  }, { dependencies: [cards.length], scope: container, revertOnUpdate: true });

  if (!cards.length) return null;

  return (
    <div
      ref={container}
      className={cn("skiper17-scroll-region relative w-full", className)}
      style={{ height: `${Math.max(cards.length, 1) * 100}svh` }}
    >
      <div data-sticky-frame className="skiper17-pin-frame relative flex h-svh w-full items-center justify-center overflow-hidden p-3 sm:p-6">
        <div
          className={cn(
            "skiper17-card-stack relative h-[76svh] w-full max-w-5xl overflow-hidden rounded-3xl bg-[var(--storefront-surface)] shadow-[0_28px_90px_-36px_rgba(0,0,0,0.28)]",
            containerClassName,
          )}
        >
          {cards.map((card, index) => (
            <div
              key={card.id}
              className={cn("skiper17-card absolute inset-0 overflow-hidden", imageClassName)}
              ref={(element) => {
                imageRefs.current[index] = element;
              }}
              aria-hidden="true"
            >
              <Image
                src={card.image}
                unoptimized={card.image?.startsWith("/api/catalog-image/")}
                alt={card.alt || card.title}
                fill
                sizes="(max-width: 768px) 100vw, 85vw"
                className="object-cover"
                priority={index === 0}
              />
              {card.chapter && (
                <div className="absolute left-5 top-5 z-10 sm:left-8 sm:top-8">
                  <span className="inline-flex items-center rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-md">
                    {card.chapter}
                  </span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pb-6 pt-24 sm:px-10 sm:pb-10">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 min-w-0">
                  <div className="max-w-xl min-w-0 space-y-1.5">
                    {card.subtitle && (
                      <p className="text-xs font-semibold uppercase tracking-[.16em] text-white/80">
                        {card.subtitle}
                      </p>
                    )}
                    <h3 className="break-words font-serif text-2xl font-medium text-white sm:text-4xl">
                      {card.title}
                    </h3>
                    {card.storyLine && (
                      <p className="break-words text-sm sm:text-base text-white/90 leading-relaxed">
                        {card.storyLine}
                      </p>
                    )}
                    {card.price ? (
                      <p className="pt-1 text-sm font-semibold text-white/85">
                        Mulai {formatPrice(card.price, currency)} {card.leadTime !== undefined ? `· ${card.leadTime === 0 ? "Ready" : `H-${card.leadTime}`}` : ""}
                      </p>
                    ) : null}
                  </div>
                  {card.slug && (
                    <Link
                      href={getProductDetailPath(pathname, card.slug)}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="touch-target shrink-0 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-stone-950"
                    >
                      <span>Detail</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ul className="sr-only" aria-label="Pilihan produk unggulan">
        {cards.map((card) => (
          <li key={card.id}>
            {card.slug ? (
              <Link href={getProductDetailPath(pathname, card.slug)}>
                Lihat detail {card.title}
              </Link>
            ) : card.title}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const Skiper17 = StickyCard002;

