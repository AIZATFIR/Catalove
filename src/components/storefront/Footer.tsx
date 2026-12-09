"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { buildCataloveInquiryWhatsAppUrl } from "@/lib/utils/catalove-whatsapp";
import { buildStoreContactWhatsAppUrl } from "@/lib/utils/store-whatsapp";
import { isTenantStorefrontPath } from "@/lib/store-routing";

export const Footer: React.FC = () => {
  const settings = useBusinessSettings();
  const pathname = usePathname() || "/";
  const isTenantStore = isTenantStorefrontPath(pathname);
  const storeName = settings.store_name || "Catalove";
  const waUrl = isTenantStore
    ? buildStoreContactWhatsAppUrl(settings.seller_whatsapp, storeName)
    : buildCataloveInquiryWhatsAppUrl(settings.seller_whatsapp);
  const footerLinks = isTenantStore
    ? [
        { href: "/catalog", label: "Katalog" },
        { href: "/bio", label: "Bio" },
        { href: "/privacy", label: "Privasi" },
      ]
    : [
        { href: "/catalog", label: "Katalog" },
        { href: "/bio", label: "Bio" },
        { href: "/contact", label: "Kontak" },
        { href: "/privacy", label: "Privasi" },
        { href: "/terms", label: "Ketentuan Preview" },
        { href: "/about", label: "Tentang" },
        { href: "/admin/login", label: "Admin" },
      ];

  return (
    <footer className="border-t border-black/[0.04] dark:border-white/[0.06] bg-[var(--storefront-surface)] py-10 text-[var(--storefront-ink)] sm:py-12 transition-colors">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between min-w-0">
        <div className="min-w-0 space-y-1.5">
          <span className="font-serif text-2xl font-semibold tracking-tight text-[var(--storefront-ink)]">
            {storeName}
          </span>
          <p className="break-words text-sm text-[var(--storefront-muted)]">
            {isTenantStore
              ? settings.store_tagline || `Katalog resmi ${storeName}.`
              : "Katalog produk yang rapi dan mudah dicari."}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-5 sm:gap-6 text-sm font-medium min-w-0">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-[var(--storefront-accent)] transition-colors">
              {link.label}
            </Link>
          ))}
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[var(--storefront-accent)] px-4 py-2 text-sm text-white font-semibold hover:opacity-90 transition-opacity"
            >
              {isTenantStore ? `WhatsApp ${storeName}` : "Tanya Paket"}
            </a>
          )}
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-[1600px] px-4 text-center text-xs text-[var(--storefront-muted)] sm:px-8 lg:px-12">
        Powered by Catalove
      </p>
    </footer>
  );
};

export default Footer;
