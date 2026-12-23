export function shouldUseLocalCatalogOverride(
  supabaseConfigured: boolean,
  localMode: string | null,
  isSandbox = false
): boolean {
  return isSandbox || !supabaseConfigured || localMode === "1";
}

export function shouldInitializeDemoCatalog(savedProductCount: number): boolean {
  // The marketing homepage always needs sample content. This helper is not used
  // by tenant storefronts, where a deliberately empty catalog must stay empty.
  return savedProductCount === 0;
}

export function getProductCreatePath(pathname: string): string {
  return pathname === "/" || pathname === "/canvas" || pathname.startsWith("/canvas/")
    ? "/canvas/products/new"
    : "/admin/products/new";
}
