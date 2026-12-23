"use client";

import { useEffect, useState } from "react";
import { isLocalCatalogMediaReference, loadLocalCatalogMedia } from "@/lib/admin/local-catalog-media";

export function useCatalogImageSource(source?: string): string | undefined {
  const [resolvedSource, setResolvedSource] = useState<string | undefined>(
    source && !isLocalCatalogMediaReference(source) ? source : undefined
  );

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    if (!source || !isLocalCatalogMediaReference(source)) {
      setResolvedSource(source);
      return () => { active = false; };
    }

    setResolvedSource(undefined);
    void loadLocalCatalogMedia(source).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setResolvedSource(objectUrl);
    }).catch(() => {
      if (active) setResolvedSource(undefined);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source]);

  return resolvedSource;
}
