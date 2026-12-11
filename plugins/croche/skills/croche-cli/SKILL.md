---
name: croche-cli
description: Set up and run the Croche CLI, sign in through Studio, manage project development keys, inspect usage, edit drafts, attach the debugger, or update Croche.
---

<!-- Generated Croche skill content. -->

# Croche CLI

Use the installed command's `--help`. Install the matching 0.8 CLI with permission.
Check `croche --version` and `npm ls @h1r-ai/croche` where applicable. Resolve the
actual PATH binary or run the workspace binary explicitly. If `--version` is
refused, identify the selected executable and check its package manager metadata.
For npm use `npm ls @h1r-ai/croche-cli` in the workspace or
`npm ls -g @h1r-ai/croche-cli` for a global install.

```sh
npm install --global @h1r-ai/croche-cli@latest
croche --version
```

## Sign in and select a project

- The user runs `croche login`. **Open a browser on this computer** takes them to
  Studio, where they verify the code, select a project and approve.
- For a different device or remote terminal, run `croche login --device`. In
  Studio's activation page, enter the code shown in the terminal and approve the
  intended project. Use `croche login --device --resume` before the code expires
  if the process was interrupted.
- If an account key is needed for account-scope commands, the user chooses **Paste
  an account key** and enters it at the hidden prompt. The user manages Account keys
  in Studio. Do not collect a secret, pass it as a command argument or paste it into chat.
- Capture JSON privately. `croche auth status --json` gives authentication, scope
  and expiry. `croche auth whoami --json` gives identity and Studio location.
  Use the URL reported by the CLI. `croche logout` revokes a CLI session. Studio
  also lists and revokes sessions.
- A browser or code login is scoped to one approved project. A temporary sign-in
  has a fixed expiry. The CLI requests project access. Use Studio to create the
  development key when signed in this way. On `session_project_mismatch`, reconnect
  to the intended project.
  On `development_allowance_exhausted`, check the authorized allowance in Studio.

Capture authentication output without spreading identifiers or secrets:

```js
import { spawnSync } from 'node:child_process';
const check = spawnSync('croche', ['auth', 'whoami', '--json'], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
});
let authenticated = false;
try { authenticated = check.status === 0 && JSON.parse(check.stdout).ok === true; }
catch { /* Report only the safe status, never raw output. */ }
console.log(JSON.stringify({ authenticated }));
process.exitCode = authenticated ? 0 : 1;
```

## Project and development key

Use the approved project ID. With a browser or device-code login, the user creates
its development key in Studio and saves it directly to the app’s private key file.
Use the commands below with an authorized account-key login. Account-scope access
is required to create a project.

```sh
croche projects create --name "My app" --json
croche development-keys create --project PROJECT_ID --json
croche development-keys list --project PROJECT_ID --json
croche development-keys revoke --project PROJECT_ID KEY_ID --json
```

Key creation writes a private dotenv file. Use `--dotenv-file` to target the
app's actual loader. Read the path from `data.dotenv_file`, confirm
`CROCHE_DEVELOPMENT_KEY` is present, and report presence/length only. Use mode 0600
or a user-only ACL. Keep any existing user key unless replacement is authorized.
Never use `--print` or repeat raw output. CLI login credentials, development keys,
and server keys have separate scopes. Keep them out of client builds.

## Drafts, usage and debugger

- Read command help, project and draft revision before editing. Save a patch
  against the read revision. Re-read and resolve a conflict without replacing the
  whole bundle. The user releases a production patch from Studio.
- In Logs distinguish development and production. Read numeric costs in credits
  and keep unknown costs distinct from zero.
- For the opted-in local runtime use `croche debug --studio-link`. A one-time
  debugger link is private. App attach controls observation of messages and events.
  Use [PowerShell commands](references/powershell.md) on Windows.

## Update Croche

When SessionStart reports updates, offer **Update Croche** or **Remind me tomorrow** once,
when the task first uses Croche. An explicit update request also opens this flow.
For a fresh check, run `node <helper> <host> --check`, where the host is `claude`
or `codex` and the helper is `../../hooks/check-updates.mjs` relative to this skill
directory. The SessionStart notice also gives the absolute helper path. Use its
`--snooze` arguments if asked to remind tomorrow. Continue the original task if
postponed. Treat an unavailable version as unknown. If the helper is absent in
a copied skill, use the native marketplace and package manager checks below.

Show the plugin, PATH CLI, project CLI, and SDK versions separately. **Update Croche**
applies only `routineUpdates` from the check. Keep pins and upgrades outside the
declared range in place until the developer explicitly chooses to move them.

For a breaking update, open and read the linked guide before asking for approval.
Offer the breaking upgrade as a separate choice. Explain the migration and offer
to adapt the app before installing. If the guide is unavailable, hold the breaking upgrade.
Never include a breaking SDK, CLI or plugin upgrade in the routine batch.

Use the project's existing package manager and dependency section, from the owning workspace.
For npm, use `npm install @h1r-ai/croche@VERSION` for the SDK or
`npm install --save-dev @h1r-ai/croche-cli@VERSION` for a CLI dev dependency.
Use `npm install -g @h1r-ai/croche-cli@VERSION` only for a global npm CLI.
Use the exact checked version in place of VERSION. If the install owner is unclear,
check it before running any install. Never run the PATH upgrade to fix a project pin.

- Claude Code marketplace plugin: `claude plugin marketplace update croche` then
  `claude plugin update croche@croche`. Apply with `/reload-plugins` or start a new session.
- Codex marketplace plugin: `codex plugin marketplace upgrade croche`. Start a new
  session for the updated plugin. Review hook trust if prompted.
- For a managed, archive, or deliberately ref-pinned plugin, use that distribution's
  update path. Keep the existing marketplace configuration.

Verify the actual CLI executable with `croche --version` (or its workspace path)
and the project's installed SDKs with its package manager. Check that the newly loaded
plugin has the reported version before using any new skill APIs. Tell the developer
which components updated and which need a reload. Resume the task on the verified versions.
