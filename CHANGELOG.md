# Release notes

## 0.7.2

- Generated images can be up to 64 MiB, so a model can sell 2K and 4K sizes whose safe output bound is over 16 MiB. Images an app or tool hands in stay at 16 MiB, and so does the project-settable `maxFileBytes`; a project that sets it caps generated images at that value. A model is never sent an image over 16 MiB: a larger generated image is stored and readable through `croche.attachment()`, and its view reports `image_unsupported` in `turn.viewErrors`. The default per-turn storage limit (`maxTurnBytes`) is 64 MiB, up from 48 MiB. Rolling back to 0.7.0 or 0.7.1 is safe until a store holds, or has reserved space for, a generated image over 16 MiB; after that, 0.7.0 and 0.7.1 fail every attachment operation for that store's owner with `corrupt_store`. While no model offers a size whose output bound is over 16 MiB, 0.7.2 writes no such image.
- A generated image call now waits up to 180 seconds for the provider, up from 90. Slow image models could exceed 90 seconds: on the development service a Seedream 5.0 Flash call was cut at 90 seconds and ended with `outcome_unknown`. The call's spend hold lasts as long as the call can.
- Pass `size: 'medium'` to request 2K output on Seedream 5.0 Flash, Seedream 5.5, FLUX Klein and Hy Image. The default remains 1K. Runtimes on 0.7.0 and 0.7.1 can use these sizes after a Croche Cloud check-in.
- The image model guide lists per-model reference counts and preparation tips. A call with too many references for its model returns `invalid_input` before purchase.
- Studio Logs shows the requested model when an image provider omits its observed model, and shows the number of web searches. Studio Activity groups those image calls under the requested model.

## 0.7.1

- Node and serverless apps can pass reference images to `image.generate`: `croche.runTool('image.generate', args, {id, references})`, with up to four images the app holds, such as character cards, to keep a character's look across scenes. Each reference is base64 `data` (PNG, JPEG, WebP or GIF), at most 3 MiB each and 6 MiB together, counted as decoded bytes. A `uri` reference, a fifth reference or references on any other tool are refused with `invalid_input` before anything is bought. References are part of the call's identity, are billed at the model's input rate, and are not stored by Croche. Gemini 2.5 Flash Image accepts at most three. React Native passes references the same way. Swift and Kotlin have no `references` option yet.
- A runtime that answers one request and closes now picks up new Croche Cloud data, configuration and controls. When a check-in is due, opening starts it in the background without delaying the first turn, and its reply applies at a turn boundary, never during a turn. With the default wait, a `request()` that already has a reply resolves after it is applied. `close()` sends pending usage reports first, then uses the rest of its flush time for a due check-in.
- When a store's existing registration proof conflicts with the proof requested at open, `croche.verification()` and new paid work return the setup error `registration_proof_mismatch` with recovery instructions. History and usage reports keep working.
- On Node, two processes opening the same brand-new store at once no longer fail with a raw SQLite busy error. The first open retries for up to five seconds.
- Opening a named agent no longer fails with `store_busy` when it overlaps a `croche.attachment()` read on the same Croche, such as a gallery that loads pictures while the next chat opens its agent. That read no longer fails with `store_busy` either. Within one process, each now waits for the other to finish. Since 0.7.0, either call could fail within milliseconds with no receipt. If another process is deleting the same user's data, an open still refuses with `store_busy` right away.
- Apps can cap paid web searches and reference opens for an agent request with `maxWebSearchCalls`. A 0.7.0 runtime does not enforce this option, including for queued work after a downgrade.
- Android apps can attest with Play Integrity. Set `cloudProjectNumber` (Kotlin `OpenOptions` and `BackgroundOptions`, `Croche.open` and `registerBackground` on React Native) to the Google Cloud project number linked in Play Console. Without it, Android installations still register unattested (`attestation_unsupported`). Play errors report `attestation_unavailable` or `attestation_failed`, and Play's own number is logged to Logcat under `Croche`. An installation that already registered unverified stays unverified until its app data is erased.
- Studio Logs: a filtered page examines at most 2,000 reports. When a filter matches rarely, the page says how far back it searched, and Next page keeps looking further back. The operations API returns `searched_through` with `has_more` and `next_cursor` for that case.
- A project's development keys now serve up to 100 active app users, meaning users seen in about the last day. In 0.7.0 the limit was 100 active development devices per account over seven days. At the limit, a new user's registration or a runtime returning after a day idle gets `development_device_limit` (`paused`, HTTP 409). Users already counted can keep working. Use a server key for production app users.
- Studio, `croche keys development list`, and `croche development-keys` show each development key's `active_users`. The deprecated `installations` alias returns the same count.
- A model key disabled or deleted at the provider is replaced at the next sync. In 0.7.0, calls could keep failing with `gateway_key_rejected`. A project can replace one such key a day. After that, calls can return `gateway_key_rejected` (`setup`) until the next day. Croche Cloud also finds these keys for runtimes using the 0.7.0 SDK.
- Calls made with a model key that Croche Cloud has no record of, such as one issued before the 0.7 Cloud move, are now charged to the project and appear in Activity. Previously, their usage was dropped. A retry of the same usage report is charged once.
- Studio asks for confirmation before you require platform proof in App verification.
- React Native apps on Android need `minSdkVersion` 26 or higher. The requirement also applies to 0.7.0 and is now documented in the React Native README.

## 0.7.0 - 2026-11-25

**Breaking release.** 0.7 changes the stored format and several APIs. Update the SDK, CLI,
native packages and plugin together, then follow the
[update guide](https://docs.croche.ai/updating/).

### Before you upgrade

- **Data saved on devices by 0.6 does not carry over.** 0.7 starts with a new local store; it
  does not read 0.6 conversations or memory.
- **Rotate your project key.** We recommend switching your project key to the new format as
  you upgrade: in Studio, open **Manage → Project keys** and choose **Rotate project key**.
- **Development key.** The `debugKey` option is now `developmentKey`, the env variable is
  `CROCHE_DEVELOPMENT_KEY`, and the CLI command is `croche development-keys create`.
- **Node storage.** `FileStorage` and the `storage` option are gone. To choose where data
  is kept, pass both stores in `adapters`, so attachments stay beside the conversation:
  `` adapters: [new LocalStateStore(dir), new LocalBlobStore(`${dir}/blobs`)] ``.
- **Credentials on Node and Workers.** `Croche.open` needs a `serverKey` or a
  `developmentKey`.
- **Paged lists.** `listAttachments`, `memory.list` and `wiki.list` take `{limit?, cursor?}`
  and return `{items, cursor?}`.

### New

- **Image generation.** Register the built-in image tool (`tools.image`; `CrocheTools.image`
  on Swift and Kotlin). An agent can then create an image during a conversation, or your app
  can generate one directly with `runTool('image.generate', …)`. You need no image API key of
  your own. Each image is stored as an attachment your app can show, list and delete, and its
  cost is reported with it.
- **Decision agents.** A new agent type for yes/no, multiple-choice and score judgments.
  Give it the state and your questions, call `agent.decide()`, and get typed answers. They
  include a confidence when the model reports one. A decision agent keeps no conversation or
  past answers, so each call is judged only on the state you pass. Available on Node,
  Workers, React Native, Swift and Kotlin.

### Faster, and steady over long use

- Turns are faster.
- Storage is bounded per conversation, and history is archived automatically instead of
  growing without limit.
- Many fixes for apps that run for weeks, in retries, cancellation, background delivery and
  storage cleanup.

### Packages

- `@h1r-ai/croche`, `@h1r-ai/croche-react-native` and `@h1r-ai/croche-cli` 0.7.0 on npm.
- `ai.croche:croche-android:0.7.0` from https://maven.croche.ai.
- `H1R-AI/croche-swift` tag `0.7.0`.
- The coding-agent plugin is 0.7.0. It covers image generation, decision agents and the
  upgrade steps, including the key switch.
- The examples in this repository pin 0.7.0.

## 0.6.2 - 2026-11-19

- Fixed a Node `FileStorage` race: when several agents ran in one process, one agent releasing
  its lock could make another agent's write fail with `storage_error` ("Runtime could not
  persist state"). Update with `npm install @h1r-ai/croche@0.6.2`. No API changes.

## 0.6.0 - 2026-11-15

**Breaking release.** 0.6 replaces the 0.5 app API; there are no compatibility
aliases. Update the SDK, CLI, native packages and plugin together, then follow the
[update guide](https://docs.croche.ai/updating/).

- **One session per user, named agents.** `Croche.open({projectKey, user, bundledConfig, ...})`
  opens one user's session; `await croche.agent('helper')` opens an agent declared in
  `bundledConfig.agents`. Named copies use `agent(id, {instance: {id, config}})`.
- **Explicit configuration bundle.** `bundledConfig` (schema 7) holds `project` and
  `agents`; the model is set explicitly, e.g. `project.defaults.model`. There is no
  SDK default model. Tools, modes and wiki documents no longer live in config.
- **Tools with `defineTool`.** A tool is a manifest plus its handler, registered with
  `Croche.open({tools: [...]})`. Handler maps on `open()` are removed. Agents select
  tools and documents with list scopes; `bind` hides app-supplied arguments from the model.
  Croche's web search is registered as `tools.webSearch`.
- **Wiki documents** are registered with `Croche.open({wiki: [...]})` and changed with
  `croche.wiki.put/remove/list`.
- **Input and replies.** `send('text')` or `send({id, input: [{type: 'text', text}]})`;
  images are `{type: 'image', data | uri, mediaType, alt}` parts in the same list.
  `send()` resolves on acceptance; `request()` resolves with the input's final result.
  Replies always stream through `agent.subscribe()` as `message.start`, `message.delta`
  and `message.end`; match replies to inputs with `message.end.inReplyTo`.
- **Usage and errors.** Model-call usage and cost arrive as `turn` events (`onUsage` is
  removed). `CrocheError` carries a `code` and one closed `category`.
- **Debugging and data.** Attach the local debugger with `croche.debugger.attach()`.
  Delete a user's local data with `croche.deleteData(scope?)`; a store that cannot open
  is recovered with `Croche.open(options, {recover: 'delete'})`.
- **Storage.** 0.6 uses a new local store and does not read 0.5 conversations or memory.
  On Node, import `FileStorage` from `@h1r-ai/croche` (the `@h1r-ai/croche/node` entry
  is removed).
- **CLI.** `croche debug-keys create --dotenv-file PATH` replaces `--env-file`; use
  `--project` or `CROCHE_PROJECT` to select a project. `CROCHE_DEVELOPER_KEY` is no
  longer read; use `CROCHE_ACCOUNT_KEY`.
- **Packages.** `@h1r-ai/croche`, `@h1r-ai/croche-react-native` and
  `@h1r-ai/croche-cli` 0.6.0 on npm, `ai.croche:croche-android:0.6.0` from
  https://maven.croche.ai, and `H1R-AI/croche-swift` tag `0.6.0`.

## 0.5.4 - 2026-10-15

- **JavaScript SDK: memory released on close.** A closed Runtime's memory is now
  released for reuse. Servers that open and close a Runtime for each request no
  longer grow with every closed Runtime. Release completes when the event loop
  runs, so a loop that opens and closes Runtimes without yielding can still hold
  them until it does.
- iOS, Android and React Native are unaffected. No API change is required.

## 0.5.3 - 2026-10-14

- **App-controlled temperature.** Set `config.temperature` to a finite number from
  0 to 2, or `null` to leave it to the provider. Omitting it uses Croche’s tuned
  default; in an override, omission inherits and `null` disables the inherited value.
  Structured-output calls always omit temperature, including fallback and retry
  requests; summary calls keep their existing behavior.
- **Schema 4 configuration.** Studio/CLI documents containing `temperature` use
  schema 4 and reach only SDKs 0.5.3+ that advertise schema-4 support. Local code
  config selects its compatible schema automatically. Existing schema-2/3 config
  identities remain unchanged.
- **Clearer structured-output errors.** A provider 404 that explicitly reports
  unsupported parameter routing becomes `structured_output_unsupported`.
  Data-policy refusals remain `provider_rejected`; neither causes a paid retry or
  weakens privacy constraints.
- **Aligned packages and plugin.** TypeScript, CLI, React Native, Swift, Kotlin
  and the coding-agent marketplace move to 0.5.3. npm install commands remain
  unversioned; native dependencies stay within the compatible minor release.

## 0.5.2 — 2026-10-14

Published on npm, Swift Package Manager and the Croche Maven repository.

- **Built-in web search.** `web.search` returns a summary with numbered source
  references; `web.open_reference` reads a reference from the latest search.
  Results go back to the agent as text; no app handler or new SDK option is needed.
- **Studio/Cloud configuration.** Enable web search with `"web.search": true` under
  `config.crocheTools` in a schema 3 document, or use Studio’s web-search settings.
  This requires Runtime **0.5.2 or later**; older apps keep their compatible config.
- **Usage reporting.** `onUsage` identifies search calls as `tool.search` and
  reference reads as `tool.search_ref`.
- **Aligned packages.** TypeScript, CLI, React Native, Swift and Kotlin install
  versions are 0.5.2. Image generation is not included in this release.

## 0.5.1 — 2026-10-13

Published on npm, Swift Package Manager and the Croche Maven repository.

- **Native Swift and Kotlin SDKs.** Install Swift through SPM from
  `https://github.com/H1R-AI/croche-swift` at exact version `0.5.1`, or Kotlin as
  `ai.croche:croche-android:0.5.1` from `https://maven.croche.ai`.
- **Account key naming.** The `dk_` credential is now called an Account key;
  its environment variable is `CROCHE_ACCOUNT_KEY`. `CROCHE_DEVELOPER_KEY` is
  still read for compatibility. If both variables are set and differ, the CLI
  refuses with `invalid_configuration`.
- **React Native language.** When the app omits `language`, it defaults to the
  device locale; an explicit app language still wins.
- **React Native upgrade from 0.5.0.** `Croche.open` now refuses
  `backgroundDelivery: true` and `backgroundDelivery: { iosTaskIdentifier }` with
  `invalid_configuration`; 0.5.0 silently dropped them. Remove those enabled
  options when upgrading (`backgroundDelivery: false` remains accepted).
- **Guided integration.** The coding-agent skill asks which platform you are
  building for, uses the CLI for setup, and guides you through the first turn
  and “Watch it in Studio”. It documents markers and the Windows PowerShell
  RemoteSigned setup with plain `croche`.
- **Optional app state.** Request `context` is optional. Send app state when a
  request needs it; you do not need to supply it on every request.

## 0.5.0 — 2026-10-13

0.5.0 is the first release built on the rebuilt Core. Every package and the Core share one
version: `@h1r-ai/croche`, `@h1r-ai/croche-react-native`, `@h1r-ai/croche-cli` and the `croche`
coding-agent plugin. Install the packages from npm: `@h1r-ai/croche`,
`@h1r-ai/croche-react-native` and `@h1r-ai/croche-cli`.

**Upgrading from 0.3.x is a breaking change.** Read [Removed in 0.5.0](#removed-in-050) and
[Stores from an older build](#stores-from-an-older-build) before you upgrade.

### New

- **Projects and agents.** `Croche.open(...)` opens a project; `croche.agent(id)` opens an agent
  declared under `config.agents` (the main agent when no id is given). One project config holds
  every agent, with `languages` and per-agent layers.
- **Instances.** `croche.agent(id, { instance })` is a separate conversation of the same agent
  (a save slot, a document); `{ fresh: true }` creates a new one.
- **Per-agent code override.** `croche.agent(id, { config })` layers a partial config over the
  declared one, in memory only.
- **Streaming conversation API.** `send` (returns a receipt at once), `request` (resolves with
  the answer), `subscribe` (`snapshot`, `input`, `message.start` / `message.delta` /
  `message.end`, `state`), `history`, `cancel` and `clearHistory`.
- **Memory the model owns.** The model saves, replaces and recalls memories with its own
  commands. Your app reads and manages them through `agent.memory`: `list()`, `delete(id)`,
  `clear()`, `export()`, `enabled(on)` and `onChanged(listener)`. Conversation summaries are
  separate from memory and are removed by `clearHistory()` or `Croche.deleteStore()`.
- **Built-in tools you switch per key.** `crocheTools` turns `memory.save`, `memory.recall`,
  `memory.history`, `wiki` and `schedule` on or off at any config layer.
- **Deleting local data.** `Croche.deleteStore({ ...openOptions, agent? })` deletes one agent's
  store, or every declared agent's.
- **React Native has the full project API**, and the release package carries the native Core
  for iOS and Android.
- **Per-user AI allowances** are tied to your app's own user id (`user`), so two accounts on one
  phone keep separate balances.
- **Usage events.** `onUsage` reports one event per paid call, including memory upkeep that
  belongs to no message.
- **The `croche` plugin** for Claude Code and Codex: a skill that walks a coding agent through a
  Croche integration, with the SDK and CLI references.

### Changed

- The packages are renamed: `@croche/runtime` is now `@h1r-ai/croche`,
  `@croche/react-native` is now `@h1r-ai/croche-react-native`, and the CLI is
  `@h1r-ai/croche-cli`.
- The Runtime calls the model directly with a key that Croche Cloud issues per install of your
  app (verified as a genuine install when you configure App Attest or Play Integrity). The 0.2 Cloud relay is gone.
- Croche tunes its own prompt behaviour: temperature, time in context, reply commands, the
  action record and context deltas are no longer app options.
- `reasoning` is now one level: `default`, `off`, `low`, `medium` or `high`. The 0.3 object
  (`{ enabled, effort, maxTokens, exclude }`) is refused with `invalid_configuration`.
- The CLI manages project names, routing and config drafts with a `dk_` account credential,
  reads usage and metadata, and creates/lists/revokes debug keys. Server-key issuance and
  rotation, budgets, access, attestation settings and config release stay in Croche Studio.

### Removed in 0.5.0

**Config fields.** These are refused at every layer (project, `agents.X`, `languages.Y`,
`agents.X.languages.Y`). Remove them from your config before you open a project:

| Field | What to do instead |
| --- | --- |
| `memory.keys` | Nothing: the model decides what to remember. |
| `memory.commands` | Use `crocheTools` (`memory.save`, `memory.recall`, `memory.history`). |
| `memory.recall` | Nothing is recalled automatically. Use the `crocheTools` switch `"memory.recall"` to give the model its `memory recall` command. |
| `memory.deltas` | Nothing: one memory model. |
| `schedule.commands` | Use the `crocheTools` switch `schedule`. |
| `memoryRecall` | As `memory.recall`. |
| `timeContext` | Nothing: the Core adds the time itself. Do not add a time channel. |
| `defaultLanguage` below the project root | Set it only at the project root. |

Most are refused by name. `memory.deltas` and a nested `defaultLanguage` are refused as unknown
fields.

**Command fields.**

| Field | What to do instead |
| --- | --- |
| `confirm` on a command | Remove it: approval belongs to the app. Ask the person in your own UI, or check in your handler, before the action runs. 0.5.0 refuses the whole tool declaration with `Unknown command field: confirm`. |

**API.**

- Apps can no longer write keyed memory facts. The app can list, export, delete and clear
  memories; only the model writes them.
- Automatic recall: the model reads only what it asks for.
- Account labels. Pass your app's `user` instead.
- These runtime options, now Croche's own and refused: `replyWithCommands`, `actionRecord`,
  `contextDeltas`, `temperature` and `timeContext`.
- The CLI commands for server-key issuance, budgets, access, attestation, runtime blocking, and config release
  and rollback (now in Studio).

### Stores from an older build

A store written by 0.3.x (keyed memory) is refused before anything is written:
`croche.agent(id)` rejects with `memory_store_too_old`. `Croche.open` itself succeeds, and other
agents open normally. The Core cannot read or convert that memory. To continue, delete that
agent's store with `Croche.deleteStore({ ...openOptions, agent })` and reopen. This permanently
deletes that agent's conversation and memories for that user, so tell the person first. The
[skill](plugins/croche/skills/croche/SKILL.md) has the recovery code.

### Known limits

- Native Swift and Kotlin SDKs were not included in 0.5.0; they shipped in 0.5.1, with the same
  `Croche.open` API.
