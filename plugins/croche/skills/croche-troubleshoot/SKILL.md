---
name: croche-troubleshoot
description: Diagnose a failed Croche SDK turn, CLI command, Studio config update, or persisted store using its error code and guide the user to the next safe action. Use for missing credentials, exhausted credit or allowance, invite activation, unavailable model access, draft conflicts, or memory-store recovery.
---

<!-- Generated Croche skill content. -->

# Diagnose, then guide the user

Collect only the SDK/CLI version, platform/shell, failed step, error **code**, final status and
approximate time. Ask for redacted output, not keys, invite codes, environment dumps, full user
conversations, or Studio secret screenshots. For SDK requests, inspect both thrown errors and
final `message.end` errors; a receipt is not a completed turn.

Do read-only/local checks first. Do not loop paid requests, repeatedly replay a tool mutation,
raise a budget, switch identity, revoke keys, or delete a store as an automatic repair.
Tell the user where to act, then retry once only after the cause changes and retry is authorized.

| Error / symptom | What to check or do | What to tell the user |
| --- | --- | --- |
| `invite_required` | Account activation is incomplete. | “If the message says public sign-up is at capacity, try Studio again later. If you have an invite, redeem it privately in Studio.” |
| CLI `missing_credentials`, `session_expired`, `session_project_mismatch` | Read `croche auth status --json` privately. Sign the CLI in again as the Croche skill describes. For app commands, verify the project separately after signing in. | Open the approval link and approve account access in Studio. |
| `model_not_offered`, `model_unavailable` | Check that defaults, overrides and fallbacks are listed and enabled for this project. | Choose a listed allowed model. |
| `service_tier_unsupported` | The model cannot run at the configured tier. No model call ran. | Use a model that supports the tier or omit `serviceTier` for standard. |
| `iteration_limit` | Check the call budget. With `maxIterations: N`, the final call is tool-free and there are at most N−1 tool rounds. | Verify completed tool effects before retry. Adjust the workflow or its approved call budget. |
| `user_allowance_disabled` | The project does not allow the app to set a per-user credit limit. | Use Studio's limit. |
| `account_credit_exhausted` | Production Runtime credit is unavailable. Stop further paid checks. | “Check your account → Billing → Runtime credits. Decide yourself whether to add credit; I will not purchase or raise limits.” |
| `development_allowance_exhausted` | The Studio development allowance is exhausted. | “Check account → Billing → Studio plan for the allowance shown. Check the reset and any cap shared by the active CLI session.” |
| `project_budget_exhausted` | Read project budget and app access status. | “Check Manage → Budget & limits. Only change the budget if that is your intended spending decision.” |
| `unverified_allowance_exhausted` | The allowance for installs without platform proof is exhausted. | “Check Manage → App verification and Budget & limits. Another install/key is not a reset; completing the proper app-verification path is a separate release task.” |
| `paid_calls_busy` | This user has 256 paid calls in flight in this store. Retry when one finishes. | “Please wait for a running call to finish and try again.” |
| `gateway_unavailable` | Model access is unavailable. Check Studio project status; wait for sync before one authorized retry. | “Croche could not run the model right now. If it persists, send support the redacted error code, project ID and time.” Do not ask for another kind of model-service credential. |
| `human_session_required` | This action requires the signed-in human. | “Please complete this in Studio.” Do not try a different credential or endpoint to bypass approval. |
| `draft_conflict` | Preserve the local edit; fetch the latest draft into another file, compare and reconcile. | “Someone changed the draft. I will show the difference before saving the combined edit.” |
| `unsupported_encoding` | Check that the CLI input file is UTF-8. | “Save it as UTF-8; in Windows PowerShell 5.1 use `Set-Content ... -Encoding UTF8`.” Verify with the installed CLI. |
| `invalid_configuration` | Validate option names/types, declarations and handlers; remove invented options, not requested capabilities. On Node and Workers, a missing `developmentKey`/`serverKey` is refused at open. Context numbers that cannot fit are refused with a message naming the value that works; use that value. | Explain the specific invalid field using the installed SDK's API. For replacement/locale rules use `croche-config`. |
| `store_refused`, `store_too_new`, `corrupt_store` | The build cannot open the store. Capture its code and preserve the store. | Read [recovery.md](references/recovery.md). A fresh store is only for disposable development data. |
| `store_full` | The instance cannot fit the new work within its byte budget. | Explain the limit. Clearing the conversation (`clearHistory()`) or deleting data needs the user's consent; never clear to hide the error. |
| `store_busy` | Another owner still has the store open. | Close the correct app/project before reopening; do not delete lock/storage files or an unrelated process. |
| `idempotency_conflict` | The last input ID, or an unfinished one, was resent with different content. Croche keeps only the last accepted ID; an older finished ID is a new input. | Restore the original ID/payload for delivery retry; use a new ID only for an explicitly new request, after checking prior effects. |

## Development-key setup failures

Pass `--json` on the original command and check `error.code` privately. If you only
have a plain error, do not repeat key creation just to get JSON.

- `tracked_env_file`: choose an untracked, ignored destination; do not write into source control.
- `development_key_exists`: no key was issued; preserve the existing value. `--force` needs explicit
  consent, not an automatic retry.
- `invalid_env_file`: use an existing destination directory and a regular non-symlink file;
  duplicate SDK key assignments are refused. Do not display the file to diagnose it.
- `env_write_failed`: a key may already have been issued; use the reported `key_id` to identify
  it, explain the failure and revoke only that key when authorized, with
  `croche development-keys revoke --project PROJECT_ID KEY_ID --json`. Do not blindly create another.

If the command is missing, report the release blocker rather than asking the user to create
and paste a development key. If an existing different `.env` value is refused, preserve it and ask
before `--force`; do not display either value. If the file is not ignored or protected, fix
only the file metadata/ignore rule without reading secrets into the transcript. After a timeout,
inspect key metadata before retrying creation. Node should load the private file directly with
`node --env-file=.env app.mjs` (or existing dotenv); plain Node does not load `.env`.
For web, fix the server's loader, never a browser variable. For RN, fix the debug-only build
config, rebuild the debug app and ensure release artifacts exclude the key. Successful CLI
login does not supply SDK values. A missing SDK variable is not a reason to request its value.

## No error, but the result looks wrong

- **Draft not visible:** `Croche.open`, development `developmentKey`, sync then next open, full config
  and all registered tools. A server-key production install does not receive drafts.
- **Wrong language:** `language` is the user's locale and selects config, not reply language.
  A missing translation uses the base unchanged. Read `croche-config` before changing defaults.
- **No Studio activity:** development turns appear in **Monitoring → Logs**, not Activity;
  allow reporting time and choose the development usage filter.
- **Tool says it will check but never answers:** the handler returned nothing (`undefined`, no return,
  or `null`), so the text beside the command was the reply. Return what the agent needs, including
  “not found” (`return order ?? 'no such order'`). Validate handler output; do not mock the action
  and report success.
- **Timed-out mutation:** an effect may already exist. Inspect the result/app state before any
  resend. Keep the original input ID and payload for delivery retry; a new ID can duplicate work.

Report what was observed, what changed, what was actually rerun, and what the user still needs
to do. A syntax check, package install, or Studio sign-in alone is not a successful SDK turn.

If `croche development-keys create --env-file ...` exits 9, use `--dotenv-file PATH` for the CLI destination. Node’s `node --env-file=.env app.mjs` is the runtime environment loader.
