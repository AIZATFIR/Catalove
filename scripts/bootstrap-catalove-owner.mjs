import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const CATALOVE_PROJECT_REF = "vrugrxcajlkhsvmnayfc";

const EMAIL_PATTERN = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z]{2,})+$/;

function validatedEmail(email) {
  const normalized = String(email ?? "").trim();
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new Error("Enter a valid email address for the already verified Catalove Auth account.");
  }
  return normalized;
}

function quoteSqlString(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

export function buildPreflightSql(email) {
  const safeEmail = quoteSqlString(validatedEmail(email));
  return `select
  (select count(*)::int from public.stores where slug = 'catalove') as store_count,
  (select count(*)::int from auth.users where lower(email) = lower(${safeEmail}) and email_confirmed_at is not null) as verified_user_count,
  (select count(*)::int from public.store_memberships m
    join public.stores s on s.id = m.store_id
    join auth.users u on u.id = m.user_id
    where s.slug = 'catalove' and lower(u.email) = lower(${safeEmail})
      and u.email_confirmed_at is not null and m.role = 'owner') as owner_count;`;
}

export function buildMembershipSql(email) {
  const safeEmail = quoteSqlString(validatedEmail(email));
  return `with eligible_owner as (
  select s.id as store_id, u.id as user_id
  from public.stores s
  join auth.users u on lower(u.email) = lower(${safeEmail})
  where s.slug = 'catalove' and u.email_confirmed_at is not null
), assigned as (
  insert into public.store_memberships (store_id, user_id, role)
  select store_id, user_id, 'owner' from eligible_owner
  on conflict (store_id, user_id) do update set role = 'owner'
  returning 1
)
select count(*)::int as granted_memberships from assigned;`;
}

export function parseQueryRows(output) {
  const start = output.indexOf("{");
  const end = output.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Could not parse Supabase CLI query result.");
  let result;
  try {
    result = JSON.parse(output.slice(start, end + 1));
  } catch {
    throw new Error("Could not parse Supabase CLI query result.");
  }
  if (!Array.isArray(result.rows)) throw new Error("Supabase CLI returned no query rows.");
  return result.rows;
}

function queryRemote(sql, { readOnly = true } = {}) {
  const directory = mkdtempSync(join(tmpdir(), "catalove-owner-bootstrap-"), { mode: 0o700 });
  const sqlPath = join(directory, "query.sql");
  try {
    writeFileSync(sqlPath, sql, { mode: 0o600 });
    const args = [
      "supabase", "db", "query", `--remote=${CATALOVE_PROJECT_REF}`,
      "--output-format", "json", "--file", sqlPath,
    ];
    if (readOnly) args.push("--read-only");
    else args.push("--yes");

    const result = spawnSync("npx", args, { encoding: "utf8", maxBuffer: 1024 * 1024 });
    if (result.error) throw new Error(`Supabase CLI could not start: ${result.error.message}`);
    if (result.status !== 0) {
      const detail = result.stderr?.trim();
      throw new Error(detail || `Supabase CLI exited with status ${result.status ?? "unknown"}.`);
    }
    return parseQueryRows(result.stdout ?? "");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

async function run() {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("Run this command in an interactive terminal; it asks for the owner email and a typed confirmation.");
  }

  const terminal = createInterface({ input: stdin, output: stdout });
  try {
    stdout.write(`Catalove owner setup — target project ${CATALOVE_PROJECT_REF}\n`);
    stdout.write("First create the owner account in Supabase Auth and confirm its email. Do not enter a password here.\n\n");
    const email = validatedEmail(await terminal.question("Verified owner email: "));
    const [preflight] = queryRemote(buildPreflightSql(email));

    if (Number(preflight?.store_count) !== 1) {
      throw new Error("Expected exactly one showcase store with slug 'catalove'; no membership was changed.");
    }
    if (Number(preflight?.verified_user_count) !== 1) {
      throw new Error("No confirmed Supabase Auth user matched that email; confirm the email first. No membership was changed.");
    }
    if (Number(preflight?.owner_count) === 1) {
      stdout.write("The verified owner already has access to the Catalove showcase. No change needed.\n");
      return;
    }

    stdout.write("\nThis grants the verified account owner access to the Catalove showcase only.\n");
    stdout.write("No password, service key, or other tenant will be changed.\n");
    const confirmation = await terminal.question(`Type GRANT OWNER to continue: `);
    if (confirmation.trim() !== "GRANT OWNER") {
      stdout.write("Cancelled; no membership was changed.\n");
      return;
    }

    const [assigned] = queryRemote(buildMembershipSql(email), { readOnly: false });
    if (Number(assigned?.granted_memberships) !== 1) {
      throw new Error("Supabase did not confirm exactly one membership change. Inspect the Catalove membership before retrying.");
    }
    const [verified] = queryRemote(buildPreflightSql(email));
    if (Number(verified?.owner_count) !== 1) {
      throw new Error("The membership write ran but the read-back check did not confirm owner access. Stop and inspect the Catalove project.");
    }
    stdout.write("Owner access granted and verified for the Catalove showcase. Sign in with the account you created in Supabase Auth.\n");
  } finally {
    terminal.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run().catch((error) => {
    console.error(error instanceof Error ? error.message : "Owner setup failed.");
    process.exitCode = 1;
  });
}
