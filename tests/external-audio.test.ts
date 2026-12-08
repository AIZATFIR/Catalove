import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  safeExternalAudioUrl,
  sanitizeExternalAudioConfig,
} from "../src/lib/utils/external-audio";

// Accepted direct HTTPS audio URLs
assert.equal(
  safeExternalAudioUrl("https://cdn.example.com/audio/ambient-loop.mp3"),
  "https://cdn.example.com/audio/ambient-loop.mp3"
);
assert.equal(
  safeExternalAudioUrl("https://files.example.org/tracks/lofi.m4a?version=2"),
  "https://files.example.org/tracks/lofi.m4a?version=2"
);
assert.equal(
  safeExternalAudioUrl("https://media.example.net/sound.ogg"),
  "https://media.example.net/sound.ogg"
);

// Rejected insecure, local, script, embed, and non-direct URLs
for (const bad of [
  "",
  "   ",
  null,
  undefined,
  "http://cdn.example.com/track.mp3",
  "javascript:alert(1)",
  "data:audio/mp3;base64,AAAA",
  "blob:https://example.com/123",
  "https://user:pass@cdn.example.com/track.mp3",
  "https://localhost/audio.mp3",
  "https://127.0.0.1/audio.mp3",
  "https://192.168.1.10/audio.mp3",
  "https://10.0.0.5/audio.mp3",
  "https://169.254.169.254/latest.mp3",
  "https://intranet.internal/audio.mp3",
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "https://youtu.be/dQw4w9WgXcQ",
  "https://open.spotify.com/track/123",
  "https://soundcloud.com/artist/track",
  "https://cdn.example.com/page.html",
  "<iframe src=\"https://cdn.example.com/x.mp3\"></iframe>",
]) {
  assert.equal(safeExternalAudioUrl(bad), null, `Must reject unsafe/unsupported audio URL: ${String(bad)}`);
}

// Config requires explicit seller rights confirmation
assert.equal(
  sanitizeExternalAudioConfig({
    url: "https://cdn.example.com/ambient.mp3",
    label: "Musik Toko",
    rights_confirmed: false,
  }),
  null,
  "Audio config without seller rights confirmation must not be active"
);

assert.deepEqual(
  sanitizeExternalAudioConfig({
    url: "https://cdn.example.com/ambient.mp3",
    label: "  Ambient Piano  ",
    rights_confirmed: true,
  }),
  {
    url: "https://cdn.example.com/ambient.mp3",
    label: "Ambient Piano",
    rights_confirmed: true,
  }
);

// Bundled songs and legacy playlist player references must be gone
const rootDir = path.resolve(__dirname, "..");
const publicAudioDir = path.join(rootDir, "public", "audio");
assert.equal(
  fs.existsSync(publicAudioDir),
  false,
  "Bundled public/audio directory must be removed"
);

function walkSrcFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSrcFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const srcFiles = walkSrcFiles(path.join(rootDir, "src"));
for (const file of srcFiles) {
  const text = fs.readFileSync(file, "utf8");
  assert.ok(
    !/playlist-data|SOFIZ_PLAYLIST|BakeryMusicPlayer|skiper25|\/audio\/[a-z0-9-]+\.mp3/i.test(text),
    `Legacy bundled music reference remains in ${path.relative(rootDir, file)}`
  );
}

console.log("✅ External audio validation and bundled track removal tests passed!");

