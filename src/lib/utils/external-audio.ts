export interface ExternalAudioConfig {
  url: string;
  label?: string;
  rights_confirmed: boolean;
}

const DIRECT_AUDIO_EXTENSIONS = [".mp3", ".ogg", ".wav", ".m4a", ".aac", ".opus", ".flac"];

const BLOCKED_STREAMING_HOSTS = [
  "youtube.com",
  "youtu.be",
  "spotify.com",
  "soundcloud.com",
  "music.apple.com",
  "tiktok.com",
  "instagram.com",
];

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1" ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("fe80")
  ) {
    return true;
  }

  // Block IPv4 loopback, private, unspecified, and link-local ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }

  return false;
}

function isBlockedStreamingHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return BLOCKED_STREAMING_HOSTS.some(
    (blocked) => host === blocked || host.endsWith(`.${blocked}`)
  );
}

export function safeExternalAudioUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048 || /[<>\s]/.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return null;
    }
    if (isPrivateOrLocalHostname(parsed.hostname) || isBlockedStreamingHost(parsed.hostname)) {
      return null;
    }
    const lowerPath = parsed.pathname.toLowerCase();
    if (!DIRECT_AUDIO_EXTENSIONS.some((ext) => lowerPath.endsWith(ext))) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeExternalAudioConfig(value: unknown): ExternalAudioConfig | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (raw.rights_confirmed !== true) return null;

  const url = safeExternalAudioUrl(raw.url);
  if (!url) return null;

  const rawLabel = typeof raw.label === "string" ? raw.label.trim().slice(0, 60) : "";
  return {
    url,
    ...(rawLabel ? { label: rawLabel } : {}),
    rights_confirmed: true,
  };
}

