"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Heart, Menu, Palette, ShoppingBag, Sliders, X } from "lucide-react";
import { Skiper24 } from "@/components/ui/skiper-ui/skiper24";
import { ExternalAudioPlayer } from "@/components/storefront/ExternalAudioPlayer";
import { sanitizeExternalAudioConfig } from "@/lib/utils/external-audio";
import { Skiper26 } from "@/components/ui/skiper-ui/skiper26";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { useStorefrontEditorAccess } from "@/hooks/useStorefrontEditorAccess";
import { hasSavedCanvasSandbox, saveBusinessSettings } from "@/lib/business-settings";
import { openStorefrontWhatsApp } from "@/components/storefront/PricingSection";
import { useCart } from "@/context/CartContext";
import { getStorefrontNavigationLinks, isCanvasSandboxPath, isTenantStorefrontPath } from "@/lib/store-routing";
import { PUBLIC_SIGNUP_ENABLED } from "@/lib/auth/signup-policy";

interface NavbarProps {
  onOpenQuiz?: () => void;
}

export function Navbar({ onOpenQuiz }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCanvasMode, setIsCanvasMode] = useState(false);
  const [editingBrand, setEditingBrand] = useState(false);
  const [hasSavedCanvas, setHasSavedCanvas] = useState(false);
  const pathname = usePathname() || "/";
  const isCataloveLandingPage = pathname === "/";
  const isCanvasSandbox = isCanvasSandboxPath(pathname);
  const links = getStorefrontNavigationLinks(pathname);
  const router = useRouter();
  const settings = useBusinessSettings();
  const canEditStorefront = useStorefrontEditorAccess();
  const { totalItems, savedIds, openCart, openWishlist } = useCart();

  useEffect(() => {
    setHasSavedCanvas(hasSavedCanvasSandbox());
    const onSettingsChange = () => setHasSavedCanvas(hasSavedCanvasSandbox());
    window.addEventListener("catalove-settings-change", onSettingsChange);
    return () => {
      window.removeEventListener("catalove-settings-change", onSettingsChange);
    };
  }, [pathname]);

  useEffect(() => {
    const handleCanvasState = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      if (typeof detail?.active === "boolean") {
        setIsCanvasMode(detail.active);
        if (!detail.active) setEditingBrand(false);
      }
    };
    window.addEventListener("catalove-canvas-state", handleCanvasState);
    return () => {
      window.removeEventListener("catalove-canvas-state", handleCanvasState);
    };
  }, []);

  const handleToggleCanvas = () => {
    if (!isCanvasSandbox && !isTenantStorefrontPath(pathname)) {
      router.push("/canvas");
      return;
    }
    window.dispatchEvent(new CustomEvent("catalove-toggle-canvas"));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.04] dark:border-white/[0.06] bg-[var(--storefront-background)] text-[var(--storefront-ink)] transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 sm:gap-4 px-3.5 sm:h-[4.5rem] sm:px-8 lg:px-12">
        {/* Top-Left Back Arrow (Canvas Mode) + Brand Wordmark */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {isCanvasSandbox && (
            <Link
              href={pathname === "/canvas" ? "/" : "/canvas"}
              aria-label={pathname === "/canvas" ? "Kembali ke Beranda Catalove" : "Kembali ke katalog preview"}
              className="touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[var(--storefront-surface)] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[var(--storefront-ink)] hover:brightness-95 transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{pathname === "/canvas" ? "Beranda" : "Katalog"}</span>
            </Link>
          )}

          {isCanvasMode && editingBrand ? (
            <input
              type="text"
              autoFocus
              value={settings.store_name || "Catalove"}
              onChange={(e) =>
                saveBusinessSettings({
                  ...settings,
                  store_name: e.target.value,
                })
              }
              onBlur={() => setEditingBrand(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") setEditingBrand(false);
              }}
              aria-label="Edit nama brand"
              className="w-36 sm:w-44 rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white dark:bg-stone-900 px-2.5 py-1 font-serif text-lg sm:text-xl font-semibold text-stone-900 dark:text-[#FAF4EE] focus:outline-none"
            />
          ) : isCanvasMode ? (
            <button
              type="button"
              onClick={() => setEditingBrand(true)}
              title="Klik untuk ganti nama brand"
              className="min-w-0 select-none rounded-lg border border-dashed border-[var(--storefront-accent)] px-2 py-0.5 text-left"
            >
              <span className="block truncate max-w-[125px] sm:max-w-none font-serif text-xl sm:text-2xl font-semibold leading-none tracking-[-.03em] text-[var(--storefront-ink)]">
                {settings.store_name || "Catalove"}
              </span>
            </button>
          ) : (
            <Link
              href="/"
              className="min-w-0 select-none"
              aria-label={settings.store_name || "Catalove"}
            >
              <span className="block truncate max-w-[130px] sm:max-w-none font-serif text-xl sm:text-2xl font-semibold leading-none tracking-[-.03em] text-[var(--storefront-ink)]">
                {settings.store_name || "Catalove"}
              </span>
            </Link>
          )}
        </div>

        {/* Minimal Desktop Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-6 text-sm font-medium text-[var(--storefront-ink)] md:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="py-2 transition-colors hover:text-[var(--storefront-accent)] whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
          {onOpenQuiz && (
            <button
              type="button"
              onClick={onOpenQuiz}
              className="py-2 text-sm font-medium text-[var(--storefront-ink)] hover:text-[var(--storefront-accent)] cursor-pointer whitespace-nowrap"
            >
              Bantu Pilih
            </button>
          )}
          {canEditStorefront && (
            <button
              type="button"
              onClick={handleToggleCanvas}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isCanvasMode
                  ? "bg-[var(--storefront-accent)] text-white"
                  : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:brightness-95"
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Canvas Mode</span>
              {!isCanvasMode && hasSavedCanvas && !isCanvasSandbox && (
                <span className="h-2 w-2 rounded-full bg-[var(--storefront-accent)]" title="Perubahan Canvas tersimpan" />
              )}
            </button>
          )}
        </nav>

        {/* Controls */}
        <div className="hidden items-center gap-2 lg:flex">
          {!isCataloveLandingPage && <Skiper24 />}
          {!isCataloveLandingPage && <ExternalAudioPlayer />}
          <Skiper26 />

          <button
            type="button"
            onClick={openWishlist}
            className="relative p-2 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            aria-label={`Tersimpan (${savedIds.length})`}
          >
            <Heart className={`w-4 h-4 ${savedIds.length > 0 ? "text-rose-500 fill-rose-500" : ""}`} />
            {savedIds.length > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[1rem] px-1 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center">
                {savedIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={openCart}
            className="relative p-2 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            aria-label={`Bag (${totalItems})`}
          >
            <ShoppingBag className="w-4 h-4" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[1rem] px-1 rounded-full bg-[var(--storefront-accent)] text-white text-xs font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>

          {isCataloveLandingPage ? (
            <>
              <Link
                href="/admin/login"
                className="touch-target inline-flex items-center px-2 text-sm font-medium text-[var(--storefront-muted)] transition-colors hover:text-[var(--storefront-ink)]"
              >
                Masuk
              </Link>
              <Link
                href={PUBLIC_SIGNUP_ENABLED ? "/admin/register" : "/catalog"}
                className="touch-target inline-flex items-center justify-center rounded-full bg-[var(--storefront-accent)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:brightness-95 whitespace-nowrap"
              >
                {PUBLIC_SIGNUP_ENABLED ? "Buat katalog" : "Lihat demo"}
              </Link>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openStorefrontWhatsApp(settings.seller_whatsapp, settings.store_name)}
              className="touch-target inline-flex items-center justify-center rounded-full bg-[var(--storefront-accent)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:brightness-95 whitespace-nowrap"
            >
              {settings.nav_cta_text || "WhatsApp"}
            </button>
          )}
        </div>

        {/* Mobile Quick Controls & Menu Button */}
        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          {!isCataloveLandingPage && <Skiper24 className="hidden sm:flex" />}
          <Skiper26 />

          {canEditStorefront && (
            <button
              type="button"
              onClick={handleToggleCanvas}
              className={`inline-flex md:hidden items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                isCanvasMode
                  ? "bg-[var(--storefront-accent)] text-white"
                  : "bg-[var(--storefront-surface)] text-[var(--storefront-ink)]"
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Canvas</span>
              {!isCanvasMode && hasSavedCanvas && !isCanvasSandbox && (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--storefront-accent)]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={openWishlist}
            className="relative touch-target hidden sm:inline-flex items-center justify-center p-2"
            aria-label="Tersimpan"
          >
            <Heart className={`w-5 h-5 ${savedIds.length > 0 ? "text-rose-500 fill-rose-500" : ""}`} />
            {savedIds.length > 0 && (
              <span className="absolute top-1 right-1 h-4 min-w-[1rem] px-1 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center">
                {savedIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={openCart}
            className="relative touch-target inline-flex items-center justify-center p-2"
            aria-label="Bag"
          >
            <ShoppingBag className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute top-1 right-1 h-4 min-w-[1rem] px-1 rounded-full bg-[var(--storefront-accent)] text-white text-xs font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileMenuOpen((open) => !open)}
            type="button"
            aria-label={mobileMenuOpen ? "Tutup" : "Menu"}
            aria-expanded={mobileMenuOpen}
            className="touch-target inline-flex items-center justify-center text-[#4D3040] hover:text-[var(--storefront-accent)] dark:text-[#FAF4EE] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-black/[0.05] dark:border-white/[0.08] bg-[var(--storefront-background)] px-4 pb-5 md:hidden">
          {!isCataloveLandingPage && sanitizeExternalAudioConfig(settings.external_audio) && (
            <div className="flex items-center justify-between border-b border-black/[0.05] dark:border-white/[0.08] py-2.5">
              <span className="text-sm font-semibold text-[#8D624C] dark:text-[#D1A686]">
                Audio
              </span>
              <ExternalAudioPlayer />
            </div>
          )}
          <nav
            aria-label="Navigasi mobile"
            className="flex flex-col divide-y divide-black/[0.05] dark:divide-white/[0.08] pt-1"
          >
            {isCanvasSandbox && (
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="touch-target flex items-center gap-2 text-base font-semibold text-[var(--storefront-ink)] py-2.5"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Beranda</span>
              </Link>
            )}
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="touch-target flex items-center text-base font-medium text-[#4D3040] dark:text-[#FAF4EE] py-2.5"
              >
                {link.label}
              </Link>
            ))}
            {canEditStorefront && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleToggleCanvas();
                }}
                className="touch-target flex items-center gap-2 text-left text-base font-semibold text-[var(--storefront-accent)] py-2.5"
              >
                <Sliders className="w-4 h-4" />
                <span>Canvas Mode</span>
              </button>
            )}
            {onOpenQuiz && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenQuiz();
                }}
                className="touch-target flex items-center text-left text-base font-medium text-[#4D3040] dark:text-[#FAF4EE] py-2.5"
              >
                Bantu Pilih
              </button>
            )}
            {isCataloveLandingPage ? (
              <Link
                href="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="touch-target flex items-center gap-2 text-base font-medium text-[var(--storefront-ink)] py-2.5"
              >
                <Palette className="w-4 h-4" />
                <span>Masuk</span>
              </Link>
            ) : canEditStorefront && !isCanvasSandbox ? (
              <Link
                href="/admin/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="touch-target flex items-center gap-2 text-base font-medium text-[var(--storefront-accent)] py-2.5"
              >
                <Palette className="w-4 h-4" />
                <span>Studio</span>
              </Link>
            ) : null}
            {isCataloveLandingPage ? (
              <Link
                href={PUBLIC_SIGNUP_ENABLED ? "/admin/register" : "/catalog"}
                onClick={() => setMobileMenuOpen(false)}
                className="touch-target flex items-center text-base font-semibold text-[var(--storefront-accent)] py-2.5"
              >
                {PUBLIC_SIGNUP_ENABLED ? "Buat katalog gratis" : "Lihat demo"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openStorefrontWhatsApp(settings.seller_whatsapp, settings.store_name);
                }}
                className="touch-target flex items-center text-left text-base font-semibold text-[var(--storefront-accent)] py-2.5"
              >
                {settings.nav_cta_text || "Hubungi Kami"}
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
export default Navbar;
