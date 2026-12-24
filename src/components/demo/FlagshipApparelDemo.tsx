"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Copy, ImageUp, Minus, Plus, Save, X } from "lucide-react";
import {
  APPAREL_PRODUCTS,
  APPAREL_SIZES,
  ARTWORK_PLACEMENTS,
  calculateApparelEstimate,
  DECORATION_METHODS,
  formatAud,
  type ApparelProductId,
  type ApparelSize,
  type ArtworkPlacementId,
  type DecorationMethodId,
} from "@/lib/demo/apparel-quote";

const DEFAULT_SIZES: Record<ApparelSize, number> = { XS: 0, S: 4, M: 8, L: 8, XL: 4, "2XL": 0, "3XL": 0 };
const DEMO_STORAGE_KEY = "catalove-demo-threadset-quote-v1";
type DemoConfig = { productId: ApparelProductId; colorId: string; quantities: Record<ApparelSize, number>; singleQuantity: number; method: DecorationMethodId; placement: ArtworkPlacementId; rush: boolean; neededBy: string };
type ProjectUse = "team" | "event" | "gift";
const PROJECT_STARTERS: Record<ProjectUse, { label: string; productId: ApparelProductId; method: DecorationMethodId; reason: string }> = {
  team: { label: "Team or staff", productId: "studio-hoodie", method: "embroidery", reason: "A stitched small mark is a useful starting point for staff layers." },
  event: { label: "Event merchandise", productId: "everyday-tee", method: "dtf", reason: "A flexible print is a practical example for mixed sizes and detailed artwork." },
  gift: { label: "Customer gifts", productId: "carry-tote", method: "dtf", reason: "A one-size canvas item keeps distribution simple for a gift run." },
};

function GarmentMockup({ color, productId, artworkUrl, placement }: { color: string; productId: ApparelProductId; artworkUrl: string | null; placement: ArtworkPlacementId }) {
  const isTote = productId === "carry-tote";
  const isHoodie = productId === "studio-hoodie";
  const artworkBox = placement === "front-back" ? { x: 112, y: 175, width: 54, height: 48 } : placement === "full-front" ? { x: 112, y: 178, width: 96, height: 92 } : { x: 148, y: 174, width: 39, height: 39 };
  return (
    <div className="relative mx-auto aspect-[.82] w-full max-w-[420px] overflow-hidden bg-[#e8e8e1]" aria-label="Mockup pakaian ilustratif">
      <div className="absolute left-5 top-5 z-10 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.12em] text-[#344b41]">
        <span className="inline-block h-2 w-2 rounded-full bg-[#b66556]" />
        Concept preview · 2D
      </div>
      <svg viewBox="0 0 320 390" role="img" aria-label={`${isTote ? "Tote" : isHoodie ? "Hoodie" : "T-shirt"} warna pilihan`} className="absolute inset-0 h-full w-full p-5">
        <ellipse cx="160" cy="350" rx="105" ry="15" fill="#25352f" fillOpacity=".12" />
        {isTote ? (
          <g>
            <path d="M105 145c0-46 23-75 55-75s55 29 55 75" fill="none" stroke={color} strokeWidth="13" />
            <path d="M77 137h166l-14 190H91L77 137Z" fill={color} stroke="#1e2925" strokeOpacity=".22" strokeWidth="2" />
            <path d="M95 156h130l-10 151H106l-11-151Z" fill="none" stroke="#fff" strokeOpacity=".19" strokeWidth="2" />
          </g>
        ) : (
          <g>
            <path d={isHoodie ? "M112 97c-9-42 10-66 48-68 38 2 57 26 48 68l57 34 35 102-44 18-27-56v130H91V195l-27 56-44-18 35-102 57-34Z" : "M105 81 54 111 21 197l49 21 25-49v156h130V169l25 49 49-21-33-86-51-30c-15 17-32 26-55 26s-40-9-55-26Z"} fill={color} stroke="#1e2925" strokeOpacity=".22" strokeWidth="2" strokeLinejoin="round" />
            {isHoodie && <path d="M112 98c-8-43 10-67 48-69 38 2 56 26 48 69-10 25-29 39-48 39s-38-14-48-39Z" fill={color} stroke="#1e2925" strokeOpacity=".24" strokeWidth="2" />}
            <path d="M160 112v192" stroke="#fff" strokeOpacity=".15" strokeWidth="2" />
            <path d="M73 217c21 8 37 10 52 7M195 224c18 4 36 2 53-7" stroke="#fff" strokeOpacity=".14" strokeWidth="2" />
          </g>
        )}
        {!artworkUrl && <g transform={`translate(${artworkBox.x} ${artworkBox.y})`}>
          <path d="M0 0h36v36H0z" fill="none" stroke="#fff" strokeOpacity=".78" strokeWidth="1.5" />
          <path d="M7 25 15 16l5 5 5-8 7 12H7Z" fill="#fff" fillOpacity=".83" />
        </g>}
      </svg>
      {artworkUrl && <Image src={artworkUrl} alt="Artwork yang dipilih, tampil lokal di mockup" width={500} height={500} unoptimized className={`pointer-events-none absolute object-contain ${placement === "front-back" ? "left-[35%] top-[43%] h-[15%] w-[18%]" : placement === "full-front" ? "left-[35%] top-[42%] h-[27%] w-[30%]" : "left-[46%] top-[42%] h-[12%] w-[13%]"}`} />}
      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between border-t border-[#25352f]/20 pt-3 text-xs text-[#344b41]">
        <span>{isTote ? "340 GSM CANVAS" : isHoodie ? "320 GSM FLEECE" : "220 GSM JERSEY"}</span>
        <span>01 / 01</span>
      </div>
    </div>
  );
}

export function FlagshipApparelDemo() {
  const [productId, setProductId] = useState<ApparelProductId>("everyday-tee");
  const [projectUse, setProjectUse] = useState<ProjectUse>("event");
  const [colorId, setColorId] = useState("forest");
  const [quantities, setQuantities] = useState<Record<ApparelSize, number>>(DEFAULT_SIZES);
  const [singleQuantity, setSingleQuantity] = useState(24);
  const [method, setMethod] = useState<DecorationMethodId>("dtf");
  const [placement, setPlacement] = useState<ArtworkPlacementId>("left-chest");
  const [rush, setRush] = useState(false);
  const [neededBy, setNeededBy] = useState("");
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [artworkName, setArtworkName] = useState("");
  const [notice, setNotice] = useState("");
  const product = APPAREL_PRODUCTS.find((item) => item.id === productId)!;
  const color = product.colors.find((item) => item.id === colorId) || product.colors[0];
  const estimate = useMemo(() => calculateApparelEstimate({ productId, quantities, singleQuantity, method, placement, rush }), [productId, quantities, singleQuantity, method, placement, rush]);

  useEffect(() => () => { if (artworkUrl) URL.revokeObjectURL(artworkUrl); }, [artworkUrl]);

  const setSizeCount = (size: ApparelSize, value: number) => {
    setQuantities((current) => ({ ...current, [size]: Math.min(500, Math.max(0, Number.isFinite(value) ? Math.trunc(value) : 0)) }));
  };

  const selectProduct = (nextProductId: ApparelProductId) => {
    const nextProduct = APPAREL_PRODUCTS.find((item) => item.id === nextProductId);
    if (!nextProduct) return;
    setProductId(nextProductId);
    if (!nextProduct.colors.some((option) => option.id === colorId)) setColorId(nextProduct.colors[0].id);
  };

  const selectProjectUse = (nextUse: ProjectUse) => {
    const starter = PROJECT_STARTERS[nextUse];
    setProjectUse(nextUse);
    selectProduct(starter.productId);
    setMethod(starter.method);
  };

  const onArtwork = (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice("Use a PNG, JPG or WebP file up to 5 MB. It stays in this browser.");
      return;
    }
    setArtworkUrl(URL.createObjectURL(file));
    setArtworkName(file.name);
    setNotice("Artwork preview is local to this browser. It has not been uploaded.");
  };

  const currentBrief = () => {
    const sizeRun = productId === "carry-tote" ? `${singleQuantity} one-size` : APPAREL_SIZES.filter((size) => quantities[size] > 0).map((size) => `${size}: ${quantities[size]}`).join(", ");
    return [
      "THREADSET · DEMO INQUIRY (illustrative estimate only)",
      `Product: ${product.name}`,
      `Colour: ${color.name}`,
      `Size run: ${sizeRun}`,
      `Decoration: ${DECORATION_METHODS[method].name}`,
      `Placement: ${ARTWORK_PLACEMENTS[placement].name}`,
      `Artwork: ${artworkName || "not attached"}`,
      `Needed by: ${neededBy || "not set"}`,
      `Estimate: ${estimate.valid ? formatAud(estimate.totalCents) : "not available until the configuration meets its minimum"}`,
      `Example rules: ${estimate.rulesVersion}`,
      "Please confirm actual stock, tax, freight, production timing and final price before ordering.",
    ].join("\n");
  };

  const saveEstimate = () => {
    try {
      const config: DemoConfig = { productId, colorId, quantities, singleQuantity, method, placement, rush, neededBy };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), config, brief: currentBrief(), estimate }));
      setNotice("Estimate saved on this device only.");
    } catch {
      setNotice("Browser storage is unavailable. Copy the inquiry before leaving this page.");
    }
  };

  const restoreEstimate = () => {
    try {
      const saved = localStorage.getItem(DEMO_STORAGE_KEY);
      const config = saved ? parseSavedConfig(JSON.parse(saved)) : null;
      if (!config) {
        setNotice("No saved sample setup was found on this device.");
        return;
      }
      setProductId(config.productId);
      setProjectUse(config.productId === "studio-hoodie" ? "team" : config.productId === "carry-tote" ? "gift" : "event");
      setColorId(config.colorId);
      setQuantities(config.quantities);
      setSingleQuantity(config.singleQuantity);
      setMethod(config.method);
      setPlacement(config.placement);
      setRush(config.rush);
      setNeededBy(config.neededBy);
      setNotice("Saved sample setup restored from this device.");
    } catch {
      setNotice("Saved setup could not be read. It has not been sent anywhere.");
    }
  };

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(currentBrief());
      setNotice("Inquiry summary copied. You can paste it into a message to a real supplier.");
    } catch {
      setNotice("Clipboard access is unavailable in this browser. Select the summary below and copy it.");
    }
  };

  return (
    <main lang="en" className="min-h-screen bg-[#f3f2ec] text-[#202823]" style={{ fontFamily: "var(--font-space), sans-serif" }}>
      <header className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 md:px-10">
        <a href="#top" className="text-sm font-bold tracking-[.12em]">THREADSET <span className="font-normal tracking-normal text-[#69756d]">/ ORDER STUDIO</span></a>
        <nav aria-label="Main navigation" className="flex items-center gap-5 text-sm">
          <a href="#configure" className="underline decoration-[#9baba0] underline-offset-4">Configure</a>
          <a href="#how-it-works" className="hidden sm:inline">How it works</a>
          <a href="#demo-terms" className="hidden sm:inline">Demo terms</a>
        </nav>
      </header>

      <section id="top" className="mx-auto max-w-[1440px] px-5 pb-8 pt-7 md:px-10 md:pb-14 md:pt-10">
        <p className="mb-3 max-w-xl text-sm text-[#526158]">A concept storefront for custom apparel and team merchandise</p>
        <h1 className="overflow-hidden whitespace-nowrap text-[clamp(3.5rem,16.4vw,14rem)] font-medium leading-[.82] tracking-[-.085em] text-[#264b3d]">THREADSET</h1>
        <div className="mt-7 grid gap-5 border-t border-[#c9ccc3] pt-4 md:grid-cols-[1fr_auto] md:items-end">
          <p className="max-w-2xl text-lg leading-relaxed text-[#35453b] md:text-xl">Make the full size run add up before anyone sends an order.</p>
          <a href="#configure" className="inline-flex min-h-12 items-center justify-center bg-[#264b3d] px-5 text-sm font-semibold text-white hover:bg-[#19392e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#264b3d]">Build a sample run <span className="ml-3" aria-hidden="true">↘</span></a>
        </div>
      </section>

      <section id="configure" className="scroll-mt-4 border-y border-[#c9ccc3] bg-[#e7e8e0]">
        <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[.88fr_1.12fr]">
          <div className="border-b border-[#c9ccc3] p-5 md:p-10 lg:border-b-0 lg:border-r">
            <div className="mb-5 flex items-end justify-between border-b border-[#c9ccc3] pb-3">
              <h2 className="text-xl font-semibold tracking-tight">The garment</h2>
              <span className="text-xs text-[#5d675f]">Illustrative mockup</span>
            </div>
            <GarmentMockup color={color.hex} productId={productId} artworkUrl={artworkUrl} placement={placement} />
            <div className="mt-5 flex items-start justify-between gap-4 border-b border-[#c9ccc3] pb-4">
              <div><h3 className="text-lg font-medium">{product.name}</h3><p className="mt-1 text-sm text-[#556158]">{product.material}</p></div>
              <div className="text-right"><p className="text-xs uppercase tracking-[.09em] text-[#5d675f]">Garment from</p><p className="mt-1 font-semibold tabular-nums">{formatAud(product.unitCents)}</p></div>
            </div>
            <fieldset className="mt-5">
              <legend className="mb-3 text-xs font-semibold uppercase tracking-[.1em] text-[#526158]">Colour · {color.name}</legend>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((option) => <button key={option.id} type="button" aria-label={`Colour ${option.name}`} aria-pressed={colorId === option.id} onClick={() => setColorId(option.id)} className={`h-11 w-11 rounded-full border-2 ${colorId === option.id ? "border-[#1c2721] ring-2 ring-[#f3f2ec]" : "border-white/70"}`} style={{ backgroundColor: option.hex }} />)}
              </div>
            </fieldset>
          </div>

          <div className="p-5 md:p-10">
            <div className="flex items-start justify-between gap-4 border-b border-[#c9ccc3] pb-4">
              <div><p className="text-xs font-semibold uppercase tracking-[.12em] text-[#65736a]">Build the brief</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Choose the run</h2></div>
              <span className="pt-1 text-sm tabular-nums text-[#65736a]">{estimate.quantity} items</span>
            </div>

            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-semibold">What are you ordering for?</legend>
              <div className="grid grid-cols-3 gap-2">
                {(Object.entries(PROJECT_STARTERS) as [ProjectUse, typeof PROJECT_STARTERS[ProjectUse]][]).map(([id, option]) => <button key={id} type="button" aria-pressed={projectUse === id} onClick={() => selectProjectUse(id)} className={`min-h-12 border px-2 text-xs font-semibold sm:text-sm ${projectUse === id ? "border-[#264b3d] bg-[#f3f2ec] text-[#264b3d]" : "border-[#c9ccc3] hover:bg-white/40"}`}>{option.label}</button>)}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#647168]">Starting point: {PROJECT_STARTERS[projectUse].reason} You can change any choice below.</p>
            </fieldset>

            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-semibold">1 · Product</legend>
              <div className="divide-y divide-[#c9ccc3] border-y border-[#c9ccc3]">
                {APPAREL_PRODUCTS.map((option) => <button key={option.id} type="button" aria-pressed={productId === option.id} onClick={() => selectProduct(option.id)} className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-sm">
                  <span className="flex items-center gap-3"><span className={`flex h-5 w-5 items-center justify-center rounded-full border ${productId === option.id ? "border-[#264b3d]" : "border-[#9aa49b]"}`}>{productId === option.id && <span className="h-2.5 w-2.5 rounded-full bg-[#264b3d]" />}</span>{option.name}</span>
                  <span className="shrink-0 tabular-nums text-[#536158]">{formatAud(option.unitCents)}</span>
                </button>)}
              </div>
            </fieldset>

            <fieldset className="mt-6">
              <legend className="mb-3 flex w-full items-end justify-between gap-3"><span className="text-sm font-semibold">2 · Size run</span><span className="text-xs font-normal text-[#647168]">Split the total by size</span></legend>
              {productId === "carry-tote" ? (
                <label className="flex max-w-xs items-center justify-between border-y border-[#c9ccc3] py-3 text-sm">One size <QuantityControl value={singleQuantity} onChange={setSingleQuantity} label="One size tote quantity" /></label>
              ) : (
                <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
                  {APPAREL_SIZES.map((size) => <label key={size} className="flex min-h-12 items-center justify-between border-b border-[#c9ccc3] py-2 text-sm"><span>{size}</span><QuantityControl value={quantities[size]} onChange={(value) => setSizeCount(size, value)} label={`${size} quantity`} /></label>)}
                </div>
              )}
              <p className="mt-2 text-xs text-[#647168]">Your size counts add up to {estimate.quantity}. No stock is reserved by this demo.</p>
            </fieldset>

            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-semibold">3 · Decoration</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.entries(DECORATION_METHODS) as [DecorationMethodId, typeof DECORATION_METHODS[DecorationMethodId]][]).map(([id, option]) => <button key={id} type="button" aria-pressed={method === id} onClick={() => setMethod(id)} className={`min-h-[72px] border px-3 py-2 text-left ${method === id ? "border-[#264b3d] bg-[#f3f2ec]" : "border-[#c9ccc3] bg-transparent hover:border-[#7b8a7f]"}`}>
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">{option.name}<span aria-hidden="true" className={method === id ? "text-[#264b3d]" : "text-[#7d887f]"}>{method === id ? "●" : "○"}</span></span>
                  <span className="mt-1 block text-xs text-[#657168]">{option.description} · min. {option.minimum}</span>
                </button>)}
              </div>
            </fieldset>

            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-semibold">4 · Artwork placement</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.entries(ARTWORK_PLACEMENTS) as [ArtworkPlacementId, typeof ARTWORK_PLACEMENTS[ArtworkPlacementId]][]).map(([id, option]) => <button key={id} type="button" aria-pressed={placement === id} onClick={() => setPlacement(id)} className={`min-h-11 border px-3 text-sm ${placement === id ? "border-[#264b3d] bg-[#264b3d] text-white" : "border-[#b9c0b8] text-[#34453a] hover:bg-white/40"}`}>{option.name}</button>)}
              </div>
            </fieldset>

            <div className="mt-6 grid gap-4 border-t border-[#c9ccc3] pt-5 sm:grid-cols-2">
              <div>
                <label htmlFor="demo-artwork" className="mb-2 block text-sm font-semibold">Artwork file <span className="font-normal text-[#657168]">· optional</span></label>
                <div className="flex min-h-12 items-center gap-3 border border-dashed border-[#87958b] px-3">
                  <ImageUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <input id="demo-artwork" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => onArtwork(event.target.files?.[0])} className="min-w-0 w-full text-xs file:mr-3 file:border-0 file:bg-[#264b3d] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white" />
                  {artworkUrl && <button type="button" aria-label="Remove local artwork preview" onClick={() => { URL.revokeObjectURL(artworkUrl); setArtworkUrl(null); setArtworkName(""); }} className="p-2"><X className="h-4 w-4" /></button>}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#657168]">PNG, JPG or WebP · 5 MB max. Preview stays on this device; nothing is uploaded.</p>
              </div>
              <div>
                <label htmlFor="needed-by" className="mb-2 block text-sm font-semibold">Needed by <span className="font-normal text-[#657168]">· optional</span></label>
                <input id="needed-by" type="date" value={neededBy} onChange={(event) => setNeededBy(event.target.value)} className="min-h-12 w-full border border-[#b9c0b8] bg-[#f3f2ec] px-3 text-sm" />
                <label className="mt-3 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={rush} onChange={(event) => setRush(event.target.checked)} className="h-4 w-4 accent-[#264b3d]" />Rush illustration (+20% of items)</label>
              </div>
            </div>

            <section aria-labelledby="estimate-heading" className="mt-7 border-y-2 border-[#264b3d] py-4">
              <div className="flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.12em] text-[#59695e]">Illustrative total · AUD</p><h3 id="estimate-heading" className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{estimate.valid ? formatAud(estimate.totalCents) : "—"}</h3></div><p className="max-w-[150px] text-right text-xs leading-relaxed text-[#5f6a62]">{estimate.valid ? `${estimate.quantity} units · ${method === "screen" ? "screen print" : DECORATION_METHODS[method].name.toLowerCase()}` : "Configuration needs a change"}</p></div>
              {!estimate.valid ? <p role="status" className="mt-3 border-l-2 border-[#aa6558] pl-3 text-sm text-[#6c4139]">{estimate.message}</p> : <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#c9ccc3] pt-3 text-sm">
                <dt>Garment + decoration</dt><dd className="text-right tabular-nums">{formatAud(estimate.unitCents * estimate.quantity)}</dd>
                <dt>Method setup</dt><dd className="text-right tabular-nums">{formatAud(estimate.setupCents)}</dd>
                {estimate.rushCents > 0 && <><dt>Rush illustration</dt><dd className="text-right tabular-nums">{formatAud(estimate.rushCents)}</dd></>}
                {estimate.discountCents > 0 && <><dt>Example volume reduction ({estimate.discountPercent}%)</dt><dd className="text-right tabular-nums">−{formatAud(estimate.discountCents)}</dd></>}
                <dt className="border-t border-[#c9ccc3] pt-2 font-semibold">Illustrative estimate</dt><dd className="border-t border-[#c9ccc3] pt-2 text-right font-semibold tabular-nums">{formatAud(estimate.totalCents)}</dd>
              </dl>}
              <p className="mt-3 text-xs leading-relaxed text-[#657168]">Example rules only. Tax, freight, blank stock, proofing, production capacity and final supplier pricing are not included or verified.</p>
            </section>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={saveEstimate} disabled={!estimate.valid} className="inline-flex min-h-12 items-center justify-center gap-2 border border-[#264b3d] px-4 text-sm font-semibold text-[#264b3d] disabled:cursor-not-allowed disabled:opacity-40"><Save className="h-4 w-4" aria-hidden="true" />Save on this device</button>
              <button type="button" onClick={() => void copyBrief()} disabled={!estimate.valid} className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#264b3d] px-4 text-sm font-semibold text-white hover:bg-[#19392e] disabled:cursor-not-allowed disabled:opacity-40"><Copy className="h-4 w-4" aria-hidden="true" />Copy inquiry brief</button>
            </div>
            <details className="mt-4 border-b border-[#c9ccc3] pb-3 text-sm">
              <summary className="min-h-10 cursor-pointer py-2 font-semibold text-[#264b3d]">Review inquiry details</summary>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words border-l-2 border-[#9baa9d] pl-3 font-sans text-xs leading-relaxed text-[#4d5b51]">{currentBrief()}</pre>
            </details>
            <button type="button" onClick={restoreEstimate} className="mt-3 min-h-10 text-sm text-[#264b3d] underline decoration-[#849187] underline-offset-4">Restore saved sample setup</button>
            {notice && <p role="status" className="mt-3 text-sm text-[#3c5143]">{notice}</p>}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 md:grid-cols-[.75fr_1.25fr] md:px-10 md:py-20">
        <div><h2 className="max-w-md text-3xl font-medium leading-tight tracking-tight">A clearer brief before a real quote.</h2><p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5a675e]">The demo calculates only the fields shown above. A supplier still confirms availability, tax, freight, timing and the final price.</p></div>
        <ol className="divide-y divide-[#c9ccc3] border-y border-[#c9ccc3]">
          {["Choose a garment and colour", "Split the run across sizes", "Pick decoration and placement", "Review the estimate and copy the brief"].map((step, index) => <li key={step} className="flex min-h-14 items-center gap-5 py-3 text-sm"><span className="w-8 text-xs tabular-nums text-[#718076]">{String(index + 1).padStart(2, "0")}</span><span>{step}</span></li>)}
        </ol>
      </section>
      <footer id="demo-terms" className="border-t border-[#c9ccc3] bg-[#264b3d] text-[#f3f2ec]">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 md:grid-cols-[1fr_1fr] md:px-10">
          <div><p className="text-sm font-semibold tracking-[.12em]">THREADSET / CONCEPT DEMO</p><p className="mt-3 max-w-lg text-sm leading-relaxed text-[#d6ddd5]">Fictional brand. Illustrative pricing. No production order is placed and no uploaded artwork leaves this browser.</p></div>
          <div><h2 className="text-sm font-semibold">Estimate assumptions</h2><p className="mt-3 text-sm leading-relaxed text-[#d6ddd5]">Rates, volume reductions, setup fees and rush percentage are fictional test fixtures for interaction design. They do not represent any printer&apos;s offer.</p></div>
        </div>
      </footer>
    </main>
  );
}

function parseSavedConfig(value: unknown): DemoConfig | null {
  if (!value || typeof value !== "object" || !("config" in value)) return null;
  const candidate = (value as { config?: unknown }).config;
  if (!candidate || typeof candidate !== "object") return null;
  const config = candidate as Partial<DemoConfig>;
  const product = APPAREL_PRODUCTS.find((item) => item.id === config.productId);
  if (!product || !config.method || !(config.method in DECORATION_METHODS) || !config.placement || !(config.placement in ARTWORK_PLACEMENTS)) return null;
  const quantities = { ...DEFAULT_SIZES };
  for (const size of APPAREL_SIZES) {
    const count = config.quantities?.[size];
    if (typeof count === "number" && Number.isInteger(count)) quantities[size] = Math.min(500, Math.max(0, count));
  }
  const colorId = product.colors.some((item) => item.id === config.colorId) ? config.colorId! : product.colors[0].id;
  return {
    productId: product.id,
    colorId,
    quantities,
    singleQuantity: typeof config.singleQuantity === "number" && Number.isInteger(config.singleQuantity) ? Math.min(500, Math.max(0, config.singleQuantity)) : 0,
    method: config.method,
    placement: config.placement,
    rush: config.rush === true,
    neededBy: typeof config.neededBy === "string" ? config.neededBy.slice(0, 10) : "",
  };
}

function QuantityControl({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  return <span className="inline-flex items-center border border-[#b9c0b8]">
    <button type="button" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`Remove one from ${label}`} className="flex h-9 w-9 items-center justify-center hover:bg-white/60"><Minus className="h-3.5 w-3.5" aria-hidden="true" /></button>
    <input aria-label={label} type="number" min={0} max={500} step={1} value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-9 w-12 border-x border-[#c9ccc3] bg-transparent text-center text-sm tabular-nums" />
    <button type="button" onClick={() => onChange(Math.min(500, value + 1))} aria-label={`Add one to ${label}`} className="flex h-9 w-9 items-center justify-center hover:bg-white/60"><Plus className="h-3.5 w-3.5" aria-hidden="true" /></button>
  </span>;
}
