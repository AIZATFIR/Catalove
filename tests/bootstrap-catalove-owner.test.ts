import assert from "node:assert/strict";
import { buildMembershipSql, parseQueryRows } from "../scripts/bootstrap-catalove-owner.mjs";

const email = "owner.o'hara@example.com";
const sql = buildMembershipSql(email);

assert.match(sql, /where s\.slug = 'catalove'/);
assert.match(sql, /u\.email_confirmed_at is not null/);
assert.match(sql, /on conflict \(store_id, user_id\) do update set role = 'owner'/);
assert.match(sql, /owner\.o''hara@example\.com/);
assert.throws(() => buildMembershipSql("not-an-email"), /valid email/i);
assert.throws(() => buildMembershipSql("owner@example.com; delete from public.stores"), /valid email/i);
assert.deepEqual(parseQueryRows('Target project\n{"boundary":"x","rows":[{"count":1}]}'), [{ count: 1 }]);
assert.throws(() => parseQueryRows("not a database result"), /parse Supabase/i);

console.log("✅ Owner bootstrap is scoped to a verified Catalove user and parses CLI results safely");
