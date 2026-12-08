"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, AlertCircle } from "lucide-react";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { sanitizeExternalAudioConfig } from "@/lib/utils/external-audio";

export function ExternalAudioPlayer({ className = "" }: { className?: string }) {
  const settings = useBusinessSettings();
  const config = sanitizeExternalAudioConfig(settings.external_audio);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const configUrl = config?.url || "";

  useEffect(() => {
    const audio = audioRef.current;
    setIsPlaying(false);
    setHasError(false);
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
    }
  }, [configUrl]);

  if (!config) return null;

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setHasError(false);
    try {
      // Never request the remote audio URL until the buyer explicitly taps Play.
      if (!audio.getAttribute("src")) {
        audio.src = config.url;
        audio.volume = 0.45;
      }
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setHasError(true);
    }
  };

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setHasError(true);
        }}
      />
      <button
        type="button"
        onClick={() => void handleTogglePlay()}
        aria-label={isPlaying ? `Jeda audio ${config.label || "toko"}` : `Putar audio ${config.label || "toko"}`}
        aria-pressed={isPlaying}
        title={config.label ? `${config.label} (audio eksternal)` : "Putar audio eksternal toko"}
        className={`touch-target inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
          hasError
            ? "border-rose-400/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            : isPlaying
              ? "border-[var(--storefront-accent)] bg-[var(--storefront-accent)] text-white"
              : "border-[var(--storefront-line)] bg-[var(--storefront-surface)] text-[var(--storefront-ink)] hover:border-[var(--storefront-accent)]"
        }`}
      >
        {hasError ? (
          <>
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Audio gagal dimuat</span>
          </>
        ) : isPlaying ? (
          <>
            <Pause className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[110px] truncate">{config.label || "Putar"}</span>
          </>
        ) : (
          <>
            <Play className="h-3.5 w-3.5 shrink-0" />
            <Volume2 className="h-3.5 w-3.5 shrink-0 opacity-70" />
            {config.label && <span className="max-w-[110px] truncate">{config.label}</span>}
          </>
        )}
      </button>
    </div>
  );
}

