import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const script = readFileSync("scripts/create-catalove-budget-alerts.sh", "utf8");

assert.match(script, /--filter-projects="projects\/\$\{PROJECT_ID\}"/);
assert.match(script, /--threshold-rule=percent=0\.50/);
assert.match(script, /--threshold-rule=percent=0\.80/);
assert.match(script, /--threshold-rule=percent=1\.00/);
assert.match(script, /basis=forecasted-spend/);
assert.match(script, /CREATE ALERTS/);
assert.match(script, /not a spend cap/i);
assert.match(script, /billing projects describe/);
assert.doesNotMatch(script, /gcloud run deploy/);

console.log("✅ Cloud billing guardrail script scopes alert-only budgets to the selected project");
