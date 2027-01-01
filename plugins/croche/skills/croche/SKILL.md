---
name: croche
description: Build or verify an AI app with Croche. Trigger on "use Croche", "build this with Croche", or "Croche로 개발해줘". Guide project setup, SDK integration, agent behavior and the first completed reply.
---

<!-- Generated Croche skill content. -->

# Build with Croche

For a first working reply from a one-line app request, follow [Build an app with Croche](references/start.md).

Upgrading an app built on 0.7? Open [the migration guide](MIGRATION-0.7-to-0.8.md).

## Plugin installation, only if needed

If the user asks how to install this plugin, give the matching terminal commands below.
Use only the public `H1R-AI/croche` marketplace. If this skill is already loaded from the plugin,
continue the app task; do not reinstall or add another onboarding step.

**Claude Code**, in your terminal:

```sh
claude plugin marketplace add H1R-AI/croche
claude plugin install croche@croche
```

**Codex**, in your terminal:

```sh
codex plugin marketplace add H1R-AI/croche
codex plugin add croche@croche
```

## Scope the app and sign in

These guides and their examples are for the latest stable release. Check the installed SDK AND CLI versions.
If the app has an older SDK, offer the update before you use an example.
Use `croche --version` and `npm ls @h1r-ai/croche` where applicable. See the croche-platforms
skill for React Native, Swift, Kotlin, Workers and custom hosts.

An explicit platform in the prompt wins. Otherwise infer it from the repository.

| Signal | Platform |
| --- | --- |
| `react-native` dependency | React Native |
| `*.xcodeproj` or `Package.swift` | Swift (iOS) |
| `build.gradle` or `build.gradle.kts` with the Android plugin | Kotlin (Android) |
| `vite`, `express` or `next` in `package.json` | Web (Node backend) |

Ask only what is unresolved in one combined request, not a separate round.

**In Croche Code**, use the built-in `croche_setup` tool for app setup. Skip the
CLI installation, login and key instructions below. Ask only for missing app
choices. The user enters the displayed code in Studio to approve their account.
The tool creates or reuses this folder's project. The tool returns its public
project key for app config and the path to a private server environment file.
Load that file with Node's `--env-file` option. Never read, print, commit or
bundle it. If setup is unavailable or declined, stop setup without asking for
credentials. Continue at **Build the first turn** after approval.

In other hosts, install the matching CLI with permission if needed.

```sh
npm install --global @h1r-ai/croche-cli@latest
croche auth status --json
```

Capture authentication JSON privately. Keep only `data.status.authenticated`, `data.status.studio_url` and
`data.status.scopes` (an account key has none), or `error.details.studio_url` if the command fails. Never guess a host.
Do not run `croche login` with a user secret. Follow the [first-reply sign-in steps](references/start.md#2-sign-in-when-needed): the agent runs the CLI, and the person opens the displayed approval link. If the person chooses an account key in their own terminal, they type it at the hidden prompt.

### Empty repo

Infer the platform from the request. A chat app with no platform specified starts as a web app with a Node backend. Ask only for a choice that blocks the work. Omit any already answered part.

### Existing app

Keep the app's platform, purpose and project when possible. In a remote or web session, the agent starts device sign-in and uses `croche login --device --resume` after approval. Keep sign-in and project commands in the same environment. Use the croche-cli skill for project setup and authentication details.

## After approval

Re-check `croche auth status --json`. From the app root, choose the command for
its project:

```sh
croche projects create --name "My app" --json
croche projects link --project PROJECT_ID --json
```

Use `create` for a new project or `link` to reuse an existing one. The CLI saves
the local development settings as part of setup, including the project's public key
as `CROCHE_PROJECT_KEY`. A Node app reads it from there. For native apps, put
`data.project.public_key` in app config and follow the platform
guide for the Debug-only destination and build wiring. If the CLI login lacks the
`development_keys` scope, ask the user to create a development key in Studio and
save it directly to the app’s private file.

Verify the private file exists and contains `CROCHE_DEVELOPMENT_KEY`; report only
presence/length. Never print **any part of a key**, commit private files or put a secret
in a client build. Node and React Native do not automatically load that file. A Node
proof can run `node --env-file=.env first-turn.mjs`. Use a server key for production
backends, platform attestation for distributed native apps, and development keys for
authorized tests. If a protected CLI action returns `human_session_required`, ask the user to complete that action in Studio.

## Build the first turn

Use a schema-7 bundle and choose a catalog model explicitly in `project.defaults.model`.
Use listed models in every agent override and fallback. Pick a model permitted by
the project and suitable for the input and tier.

```ts
const bundledConfig = {
  schema: 7,
  project: {
    defaults: { model: selectedModel },
    languages: { default: 'en', supported: ['en'] },
  },
  agents: { helper: { instructions: 'Help this user with the app.' } },
};
// Pass bundledConfig to Croche.open with the app's project/user/credentials.
// Node needs no adapters: it stores State and blobs under ./.croche by default.
// Then: const helper = await croche.agent('helper');
```

The default instance uses the bundle plus Cloud patch. A named instance may take
`instance: {id, config}` in `agent()`; that patch is not saved and must be supplied
on every open. Do not put tools or wiki documents in config: the app registers
those with `Croche.open` and selects them in `agent()`.

Open the runtime for one app user, open the named agent, then call `agent.request` with
a stable request ID and typed messages. Render only completed replies tied to that
request. Reuse the same ID for the same logical retry. Keep local store identity stable.
Close the handles when the app lifecycle ends. Read [the Node first-turn example](references/first-turn.md),
[agent patterns](references/agents.md), or [the App API](references/app-api.md).

## Set limits and read costs

- `croche.allowance.set(limit)` sets the user's absolute credit limit per UTC day,
  with at most six decimal places. Use `null` for the Studio default. New projects default to 5,000 credits per user per UTC day. The project ceiling still applies. Respect
  `user_allowance_disabled`; do not bypass the Studio policy.
- Public SDK `cost` is a nullable amount in credits. A credit has no currency. Sum numeric values, including
  zero, and leave null as unknown. A status of unknown may still carry a numeric
  cost. Use `cost`, not the status, to decide whether a number is available.
  A `turn` event accounts for one model call. Agent `tool` events and standalone
  `runTool()` results are separate sources. For a model-only subtotal, count
  only `turn` events. Track one entry per app user, agent instance, event type and
  event ID. Replace a `tool` entry with its latest update for that ID. For example,
  a running tool can have `cost: null` and later report a numeric cost when it
  completes. A recorded `turn` event is not rewritten during reconciliation.
  A completed reply with no cost receipt can still display as complete.
  Show missing costs as unreported.
- `maxIterations: N` permits up to N−1 tool rounds. The final model call is tool-free.
  Read [tool patterns](references/tools.md) and [web search](references/web-search.md).
  A `web.search` call needs a 30-credit hold before it starts.
- `serviceTier` selects the agent's model service tier. Omit it for standard.
  Check model support before enabling fast. Read the croche-config skill for
  config delivery and the mixed-installation caveat.

## Verify in the app

Run the first live turn in the same work session after setup when authorized. Report
the request ID, reply, cost in credits if present, and where to verify it in **Studio →
select the project → Monitoring → Logs → development**. Say which facts were checked.
Use the local debugger for app-observed messages, and Cloud Logs for the request report.
Never claim a log was seen unless checked. A local fixture proves app behavior without
establishing live receipt delivery.
