#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  bash scripts/create-catalove-budget-alerts.sh PROJECT_ID BILLING_ACCOUNT_ID MONTHLY_BUDGET_USD

Creates a project-scoped, alerts-only Cloud Billing budget. It does not create a
spend cap, provision services, change billing links, or deploy Catalove.
EOF
}

if [[ $# -ne 3 ]]; then
  usage >&2
  exit 64
fi

PROJECT_ID="$1"
BILLING_ACCOUNT_ID="$2"
MONTHLY_BUDGET_USD="$3"

if [[ ! "$PROJECT_ID" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]]; then
  echo "Invalid Google Cloud project ID." >&2
  exit 64
fi
if [[ ! "$BILLING_ACCOUNT_ID" =~ ^[A-Fa-f0-9]{6}-[A-Fa-f0-9]{6}-[A-Fa-f0-9]{6}$ ]]; then
  echo "Billing account ID must use the format XXXXXX-XXXXXX-XXXXXX." >&2
  exit 64
fi
if [[ ! "$MONTHLY_BUDGET_USD" =~ ^[0-9]+(\.[0-9]{1,2})?$ ]] || ! awk -v amount="$MONTHLY_BUDGET_USD" 'BEGIN { exit !(amount > 0) }'; then
  echo "Monthly alert amount must be a positive USD amount with up to two decimals." >&2
  exit 64
fi
if ! command -v gcloud >/dev/null 2>&1; then
  echo "Google Cloud CLI (gcloud) is required. No cloud changes were made." >&2
  exit 69
fi
if [[ ! -t 0 || ! -t 1 ]]; then
  echo "Run this command in an interactive terminal; it requires explicit confirmation." >&2
  exit 64
fi

ACTIVE_ACCOUNT="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' | head -n 1)"
if [[ -z "$ACTIVE_ACCOUNT" ]]; then
  echo "No active Google Cloud account found. Sign in first; no cloud changes were made." >&2
  exit 69
fi

PROJECT_BILLING_ACCOUNT="$(gcloud billing projects describe "$PROJECT_ID" --format='value(billingAccountName)')"
if [[ "$PROJECT_BILLING_ACCOUNT" != "billingAccounts/$BILLING_ACCOUNT_ID" ]]; then
  echo "The project is not linked to the supplied billing account. No link was changed and no budget was created." >&2
  exit 65
fi

BUDGET_NAME="Catalove alerts: $PROJECT_ID"
EXISTING_NAMES="$(gcloud billing budgets list --billing-account="$BILLING_ACCOUNT_ID" --format='value(displayName)')"
if printf '%s\n' "$EXISTING_NAMES" | grep -Fxq "$BUDGET_NAME"; then
  echo "A budget named '$BUDGET_NAME' already exists on this billing account; refusing to create a duplicate." >&2
  exit 65
fi

cat <<EOF
This creates email alerts for Google Cloud project $PROJECT_ID.
Budget amount: USD $MONTHLY_BUDGET_USD per calendar month.
Recipients: default billing-account budget recipients.
Alerts: 50%, 80%, 100% actual spend and 90% forecasted spend.

This is not a spend cap. It will not stop usage or prevent charges.
EOF
read -r -p 'Type CREATE ALERTS to continue: ' CONFIRMATION
if [[ "$CONFIRMATION" != "CREATE ALERTS" ]]; then
  echo "Cancelled; no budget was created."
  exit 0
fi

gcloud billing budgets create \
  --billing-account="$BILLING_ACCOUNT_ID" \
  --display-name="$BUDGET_NAME" \
  --budget-amount="${MONTHLY_BUDGET_USD}USD" \
  --filter-projects="projects/${PROJECT_ID}" \
  --threshold-rule=percent=0.50 \
  --threshold-rule=percent=0.80 \
  --threshold-rule=percent=1.00 \
  --threshold-rule=percent=0.90,basis=forecasted-spend

echo "Project-scoped budget alerts created. Verify recipients and thresholds in Cloud Billing. Remember: an alerts-only budget never blocks charges."
