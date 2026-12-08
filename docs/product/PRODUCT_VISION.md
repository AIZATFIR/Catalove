# Catalove — Product Vision and Core Goal

**Owner's intent, consolidated:** 8 December 2026  
**Status:** Active product direction  
**This document outranks implementation convenience.** Update it when the owner changes direction; keep observations, decisions, and assumptions distinct.

## The goal

Build Catalove into a dependable, self-service catalog standard for sellers who need more room and control than a social bio link or a PDF, but do not need to commission a custom website for every update.

A seller should be able to make a polished, trustworthy catalog for many products, variants, made-to-order items, preorders, custom requests, and products that do not fit a conventional marketplace checkout. They share one stable link on social media or in chat, update the catalog themselves, and help an already-interested buyer choose how to continue.

Catalove's first job is **usefulness and trust**: make product information clear, make routine catalog edits possible without a coder, preserve a seller's control, and help buyers send a useful inquiry. Catalove does not create social traffic or promise more sales. Traffic still comes from the seller's existing channels, recommendations, or other campaigns.

## Owner's words and specific intent

The following short excerpts are kept in the owner's own wording. They are source material, not product copy:

> “catalog standar yg proper dah enak kek catalove.”

> “gausah juga bikin web baru panggil SE dan harus tiap ada saran dikit manggil codernya. revisi trs. usernya punya kontrol interface”

> “jadi catalove buat standar catalog di cantolin aja ya ke socmed, buat produk yg gabs dimasukkin ecommerce dan alurnya gt pesennya”

> “feature drag2 dan edit catalog webnya, perllu deep, karena agak tricky dan buggy terakhir ilang2 dan blm pernah bener2 work mulus kek catalog creator dengan semua elemen web yg necessary bisa dicostum, section diganti2”

> “yg penting feature work, siap dipake dibeli.”

> “pake shadcn. pake referensi library utk design bagus, dan semua skill yg diperlu”

The business belief behind the product is that useful work can earn payment honestly: help sellers deliver value to their customers, keep Catalove's own costs understandable, and charge for real setup, branding, hosting, or support only when scope and recurring terms are clear. Starting with Mama's business is a way to learn from a real workflow; it does not make Catalove a bakery-only product.

## Who Catalove serves first

Start with small sellers who:

- already get discovery from Instagram, TikTok, WhatsApp, a Linktree-like page, referrals, or a community;
- have enough products, variants, options, seasonal changes, or custom details that a PDF/photo list is tiring to maintain;
- need the buyer to ask, choose, or confirm before a sale, so a plain marketplace checkout is not always appropriate;
- want to change routine product and presentation details themselves from a phone;
- need a stable, shareable catalog without paying to commission a new custom website for every revision.

Possible first workflows include custom bakery orders, florist/gift requests, hampers and batch preorders, handmade products, made-to-order clothing, and service/product catalogs. These are hypotheses to validate with actual sellers, not claims of market size or demand.

## Product promise

**One link to a seller-controlled catalog that stays current and makes the next step clear.**

The seller controls:

- product information, variants, prices, descriptions, photos, categories, manual availability, and lead times;
- the look of the catalog through editable templates, colors, typography, supported components, and layouts;
- which sections appear, their order, and the content inside them;
- the buyer paths the store supports and the one primary action for each product;
- where optional secondary contact links lead.

The buyer can browse on a phone, understand the product and its stated availability, choose the next action, and start a conversation with enough relevant detail. The seller remains responsible for confirming final availability, price, payment, fulfillment, and the order.

## Buyer paths: flexible by seller and product

“How an order works” and “where the buyer goes” are separate settings:

- **Process:** ask about a product, request a date/preorder, submit a custom request for a quote, combine items, or use an external checkout.
- **Destination:** WhatsApp, a seller-operated external checkout, or another explicitly configured contact destination when that integration is validated.

A seller may enable multiple reusable paths at store level and assign one primary path to each product. WhatsApp is important because many sellers use it, but it is not Catalove's only possible channel or the product's whole identity. Each product must still have one obvious primary action; optional contact links are secondary. A new process or destination may be added when a real seller need is understood and it has a safe typed configuration.

No automatic message sending, payment processing, stock decrement, or confirmed booking is implied by a link handoff. External checkout is identified as leaving Catalove and its status remains with that provider.

## Creator experience

The creator should feel as direct as editing a familiar design tool, while the result remains a responsive website:

- templates establish a good complete starting page;
- the seller can add, remove, reorder, hide/show, and edit supported sections;
- a contextual inspector edits all relevant text, photos, links, product selections, layouts, spacing, and tones;
- text, image, divider, and link/button blocks can be inserted in sections that support them;
- product create and edit have matching fields, including variants, optional product detail rows, request needs, images, availability, and buyer path;
- edits are stable across rapid changes, saves, reloads, and mobile widths;
- the editor gives honest draft/save/publish state, keeps failed edits available, and offers a recovery path.

The editor is structured rather than arbitrary x/y placement. This lets sellers personalize a page without breaking mobile layouts or losing content. Every visible customization control must have a real preview and persistence effect. Never leave fake controls that only look editable.

## Visual direction and tone

The Catalove platform should feel distinctive and trustworthy, with a refined ceramic/stone and silver-white/jade default direction, calm typography, strong product photography, and practical contrast. Seller catalogs can choose a different brand palette and composition. Keep the platform's own mark and message as the focal point; sample catalogs should add atmosphere without overpowering Catalove or confusing the seller's preview for the product itself.

Avoid generic AI decoration, stars/emojis as ornament, oversized slogan pills, noisy sample names, and motion that harms the first screen on mobile. Motion may support browsing, but never hide the catalog, controls, or saved state. The catalog needs to remain useful with motion reduced and audio off.

## Media and trust

- Do not ship bundled commercial songs. Optional audio may use only a seller-provided direct external URL, explicit buyer play, and seller confirmation of use rights. No Catalove upload/storage, autoplay, embed HTML, or claim that Catalove licenses the track.
- Use licensed, seller-provided, or clearly permitted demo images. Label sample products clearly and never use fake testimonials or invented buyer counts.
- Tell buyers when a catalog is a demo, when orders are not enabled, and when a link opens another provider.
- Never expose one seller's products, settings, media, buyer details, or credentials to another seller.
- Explain media limits, hosting responsibility, service fees, retention, and support in terms a small seller can understand.

## Business direction

Serve both ends over time:

1. **Accessible self-service** for many small sellers: useful catalog core, easy setup, stable link, clear limits, and sustainable shared infrastructure.
2. **Higher-touch business and enterprise work** for sellers who want help with setup, brand adaptation, content migration, or a more tailored experience, at a scope and price agreed in writing.

Do not force a false choice between broad usefulness and higher-margin professional work. Start with the reliable core. Measure actual hosting and media cost before setting any recurring fee. Do not depend on ads to fund a free plan until costs, ad suitability, privacy, and seller acceptance are understood; ads are not part of the initial MVP.

## What success means

First, observe whether a seller can independently:

1. create or choose a starting catalog;
2. add and edit products, photos, prices, variants, status, and lead time;
3. change page text and brand details;
4. add, reorder, remove, and restore sections without losing content;
5. assign the right path to each product;
6. preview on a phone and share a stable link;
7. receive a useful buyer inquiry through the configured destination.

Observe completion, confusion, help requests, lost edits, and what sellers already use. Begin with a small number of cooperative sellers and report the sample size. Do not claim traffic growth, market-wide demand, or conversion lift without evidence.

## Non-negotiable release truth

The public preview and local prototype are not equivalent to a production service. Do not say Catalove is ready for paid client catalogs until the actual host, auth and recovery, migrations/RLS, tenant isolation, backup/restore, media limits, privacy/terms, support/monitoring, billing terms, and buyer journey are verified live. Do not accept real orders through a preview database. Defer security hardening as requested until the catalog build is complete, but never remove or weaken existing security controls.

## Decision order for future work

When a request conflicts with an existing implementation, decide in this order:

1. Preserve the owner's goal and current direction in this document.
2. Preserve seller data, trust, accessibility, and tenant isolation.
3. Fix the user's actual workflow; do not add controls for their own sake.
4. Prefer the smallest reliable interface that still gives meaningful creative control.
5. Record the decision in PRD/requirements/roadmap when it changes a core capability.
6. Ask only when an unresolved choice changes cost, data handling, public behavior, or seller commitments materially.
