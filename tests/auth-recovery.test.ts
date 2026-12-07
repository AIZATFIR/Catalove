import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const authService = read("src/lib/services/auth-service.ts");
const login = read("src/app/(admin)/admin/login/page.tsx");
const forgotPassword = read("src/app/(admin)/admin/forgot-password/page.tsx");
const resetPassword = read("src/app/(admin)/admin/reset-password/page.tsx");
const recovery = read("src/app/auth/recovery/page.tsx");
const middleware = read("src/middleware.ts");
const deployment = read("docs/CLOUD-RUN-DEPLOYMENT.md");

assert.match(login, /Lupa kata sandi/);
assert.match(forgotPassword, /resetPasswordForEmail|requestPasswordReset/);
assert.match(forgotPassword, /Jika email tersebut terdaftar/);
assert.match(forgotPassword, /TurnstileField/);
assert.match(resetPassword, /updatePassword/);
assert.match(resetPassword, /minimal 10 karakter/i);
assert.match(recovery, /verifyOtp\(\{[\s\S]*token_hash: tokenHash,[\s\S]*type: "recovery"/);
assert.match(recovery, /onClick=\{continueRecovery\}/);
assert.match(recovery, /router\.replace\("\/admin\/reset-password"\)/);
assert.match(middleware, /"\/admin\/forgot-password"[\s\S]*?"\/admin\/reset-password"/);
assert.match(authService, /resetPasswordForEmail/);
assert.match(authService, /captchaToken/);
assert.match(authService, /updateUser\(\{ password \}\)/);
assert.match(deployment, /\/auth\/recovery/);
assert.match(deployment, /TokenHash/);

console.log("✅ Owner password recovery uses an explicit token confirmation and generic email response");
