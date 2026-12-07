# Catalove v2.0 — Flagship Universal UMKM Catalog & Storefront Engine
## Product Requirements Document (PRD) & System Architecture Blueprint

**Version:** 2.0.0 (Flagship UMKM Edition)  
**Target Repository:** `/home/aizatfir/Project/Catalove`  
**Positioning:** *Simple as Linktree. Eye-Catching like Awwwards. Scroll-Addictive like TikTok & Pinterest. Built 100% for UMKM.*

> **Status note (6 December 2026):** This is a target-state design, not a feature or service availability statement. Verify claims against the running code and launch gates before publishing them. The current catalog supports ready/pre-order status and lead time, not automatic unit-inventory deduction. Fabricated views, likes, sales, stock counts, discounts, or urgency must never be shown as real activity.

---

## 1. Executive Summary & Product Positioning

Most UMKM (SMEs & independent brands) face an impossible choice online:
- **Marketplace / Social Bios (Linktree, Biolink)**: Fast to set up, but flat, forgettable, lacks real cart/variant selection, and forces buyers to bounce back and forth to ask prices in chat.
- **Traditional E-Commerce Builders (Shopify, WooCommerce, custom code)**: Bloated, intimidating for non-technical owners, slow, and expensive to customize visually.

**Catalove v2.0** solves both by delivering an **instant, zero-code flagship storefront & catalog platform** that combines:
1. **3-Second Visual Identity Setup**: Switch business category presets (Bakery, Fashion, Florist, Handmade Crafts, Tech Gear, Creative Services, General Store), sample catalogs, typography pairings, and curated color palettes in a single tap.
2. **Scroll-Addictive Attention Psychology**: Built-in TikTok Vertical Snap Reels and Pinterest Waterfall Masonry discovery feeds engineered to keep visitors exploring longer and converting faster.
3. **1-Tap Link-in-Bio & Offline QR Card (`/bio`)**: Turns every storefront into a social bio hub + printable QR standee for packaging, pop-up booths, and WhatsApp broadcasts.
4. **Conversion-Optimized Cart & WhatsApp Checkout**: Free priority reward progress bar, promo voucher system, and structured WhatsApp order summaries with zero login barriers for buyers.
5. **Offline-First + Cloud-Ready Dual Driver**: Works immediately via `localStorage` out of the box and upgrades seamlessly with Supabase Auth + PostgreSQL + Storage.

---

## 2. Core Architecture & 5 Flagship Pillars

### Pillar 1: Live Visual Customizer Dock (`LiveCustomizerDock`) & Full Admin Studio (`/admin/settings`)
- **Live Storefront Dock (`src/components/storefront/LiveCustomizerDock.tsx`)**: Floating bottom-left pill (`"✨ Kustomisasi Live"`) letting UMKM owners or prospective merchants preview and save changes *directly on top of their live storefront* without context-switching:
  - 7 Industry Presets with 1-click **Theme + Sample Products** (`applyIndustryPresetCatalog`)
  - Default Scroll Mode switcher (`pinterest_masonry`, `tiktok_feed`, `grid_3`)
  - 7 Curated Color Palettes (`warm_oat`, `noir_gold`, `matcha_sage`, `rose_velvet`, `minimal_slate`, `sunset_terracotta`, `cyber_neo`)
  - 7 Typography Pairings (`playfair`, `cormorant`, `syne`, `space_grotesk`, `outfit`, `jakarta`, `inter`)
  - Direct shortcuts to `/bio` (*Bio-Link & QR*) and `/admin/settings` (*Studio Penuh*).
- **Dynamic CSS Variable Bridge (`src/components/theme/ThemeProvider.tsx`)**: Binds `--font-active-heading`, `--font-serif`, `--font-active-body`, `--font-sans`, `--storefront-accent`, `--storefront-background`, `--storefront-surface`, and `--storefront-ink` consistently across Tailwind utilities (`font-serif`, `font-sans`), HTML/body elements, and dark/light themes.
- **Full Admin Studio (`src/app/(admin)/admin/settings/page.tsx`)**: Multi-tab editor with JSON Export/Import backup, Reset Default, dual-action Presets, Marquee Ticker settings, Brand Story & Pillars editor, Workflow Mode selector (`whatsapp_direct`, `preorder_calendar`, `cart_checkout`, `inquiry_only`), and Layout configuration.

### Pillar 2: Attention-Psychology Discovery Engine (`DiscoveryFeed`)
- **Location**: `src/components/storefront/DiscoveryFeed.tsx`, mounted on `/` and `/catalog`.
- **TikTok Vertical Snap Feed**:
  - Snap-scrolling full-height mobile-style viewport (`9:16` / portrait card frame) with keyboard & arrow pill controls.
  - Multi-photo Instagram/TikTok story progress bars & double-tap heart burst animation.
  - Floating right-rail engagement actions (Like counter, Share link copy, Quick-View, Direct Add-to-Bag / Inquiry).
- **Pinterest Staggered Waterfall Masonry**:
  - Responsive multi-column staggered masonry preserving scroll momentum.
  - Floating save/heart pill, badge overlay, discount indicator (`compare_at_price`), and Instant Quick-View Modal so users inspect variants without losing scroll position.
- **Psychology Filter Chips**: Instant filters for *Semua*, *Paling Populer*, *Sedang Promo*, *Siap Kirim Hari Ini*, *Disukai*, and dynamic categories.

### Pillar 3: Link-in-Bio Super-Card (`/bio`) & QR Store Card
- **Location**: `src/app/(storefront)/bio/page.tsx`, accessible from Navbar & Footer.
- Designed specifically for Instagram Bio, TikTok Bio, WhatsApp Business Catalog links, and offline table/packaging QR stickers:
  - Verified Store Badge, Store Monogram Avatar, Location, and Live Operational Status indicator (`🟢 Buka · Respon Cepat WhatsApp`).
  - Stacked high-contrast CTA links (*Chat WhatsApp Admin*, *Jelajahi Feed TikTok & Pinterest*, *Katalog Lengkap & Pencarian*, *Instagram Official*).
  - **Embedded Mini-Catalog Spotlight**: 2-column instant shoppable cards with Wishlist heart toggle and 1-tap *"+ Keranjang"*.
  - **QR Code & Share Modal**: Generates a crisp scannable store QR code, 1-click Copy Store Link, and 1-click Share via WhatsApp.

### Pillar 4: Conversion Psychology Cart (`CartDrawer`) & Live Social Proof (`LiveSocialProofToast`)
- **CartDrawer Upgrades (`src/components/storefront/CartDrawer.tsx`)**:
  - The current cart displays subtotal and total from product prices; it does not apply promotions or rewards.
  - Voucher and reward ideas are not available until each merchant can configure terms and the server validates the discount against the same order total. Never ship global codes or arbitrary bonus promises.
- **Verified Activity Micro-Toast (`src/components/storefront/LiveSocialProofToast.tsx`) — disabled placeholder**:
  - The component currently renders nothing. Only implement this after a real, consent-aware event source exists; show measured activity with a clear time window and never rotate invented views, likes, purchases, or stock counts.

### Pillar 5: Supabase Auth & Dual-Driver Persistence (`localStorage` + Supabase)
- **Protected Admin Access (`src/middleware.ts`, `src/lib/services/auth-service.ts`, `src/app/(admin)/admin/login/page.tsx`)**:
  - Admin pages and write APIs require a real Supabase Auth session and an authorized seller account. Public demo cookies and hardcoded shared passwords are never accepted.
- **Offline-First Resilience**: Products, categories, business settings, orders, cart items, and liked items all operate smoothly via `localStorage` fallback alongside Supabase PostgreSQL & Storage.

---

## 3. Target User Flows

1. **UMKM Onboarding (< 60 Seconds)**:
   Open `/` → Click **"✨ Kustomisasi Live"** pill → Choose Industry Preset (e.g., *Fashion*, *Florist*, *Gadgets*) → Pick Color Palette & Heading Font → Click **"Studio Penuh →"** to customize WA number, logo text, story photo, and products.
2. **Social Media Buyer Discovery (target flow, production only)**:
   Tap `/bio` from IG/TikTok bio → browse searchable categories and products → select a variant → review the cart total → continue to the seller's WhatsApp. The preview showcase does not accept orders; order intake stays off until production checks pass.
3. **Offline Event / Booth Visitor**:
   Scan QR from `/bio` QR Modal printed on UMKM booth standee → Opens live mobile storefront/bio instantly without app installs.

