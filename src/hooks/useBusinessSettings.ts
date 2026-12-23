"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  fetchBusinessSettings,
  getDefaultBusinessSettings,
  readBusinessSettings,
  readCanvasDraft,
} from "@/lib/business-settings";
import { getStoreSlugFromPath, isCanvasSandboxPath, isTenantStorefrontPath } from "@/lib/store-routing";
import type { BusinessSettings } from "@/types/bakery";

function readSettingsForPathname(pathname: string | null): BusinessSettings {
  if (pathname && (isTenantStorefrontPath(pathname) || isCanvasSandboxPath(pathname))) {
    return readBusinessSettings(getStoreSlugFromPath(pathname));
  }
  return readBusinessSettings();
}

function getInitialSettingsForPathname(pathname: string | null): BusinessSettings {
  if (pathname && (isTenantStorefrontPath(pathname) || isCanvasSandboxPath(pathname))) {
    return getDefaultBusinessSettings(getStoreSlugFromPath(pathname));
  }
  return getDefaultBusinessSettings();
}

export const CanvasPreviewSettings = createContext<BusinessSettings | null>(null);

export function useBusinessSettings(includeCanvasDraft = false) {
  const previewSettings = useContext(CanvasPreviewSettings);
  const pathname = usePathname();
  const [snapshot, setSnapshot] = useState(() => ({
    pathname,
    settings: getInitialSettingsForPathname(pathname),
  }));
  const settings = snapshot.pathname === pathname ? snapshot.settings : readSettingsForPathname(pathname);

  useEffect(() => {
    let active = true;
    const refresh = () => setSnapshot({ pathname, settings: readSettingsForPathname(pathname) });
    refresh();

    // Fetch latest persisted settings from database
    fetchBusinessSettings().then((latest) => {
      if (active && latest) setSnapshot({ pathname, settings: latest });
    });

    window.addEventListener("storage", refresh);
    window.addEventListener("catalove-settings-change", refresh);
    return () => {
      active = false;
      window.removeEventListener("storage", refresh);
      window.removeEventListener("catalove-settings-change", refresh);
    };
  }, [pathname]);

  if (previewSettings) return previewSettings;
  return includeCanvasDraft && pathname && isTenantStorefrontPath(pathname)
    ? readCanvasDraft(getStoreSlugFromPath(pathname)) ?? settings
    : settings;
}
