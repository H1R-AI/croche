<!-- Generated Croche skill content. -->

# Croche App API

The public App API for every SDK. TS is the reference; Swift, Kotlin and RN have the same shape in native syntax.
The `@h1r-ai/croche` JavaScript package supports Node.js 22.13 or later and workerd only; browsers, Edge and Deno are not supported hosts. React Native uses its separate native package.

**One rule:** every value the app gives below is passed to Core unchanged as JSON. Core validates it.

## Supported versions

Support for Croche 0.7 ends January 6, 2027. Update to Croche 0.8 before
that date. A protocol version is retired only after at least two weeks’ public
notice.

## Outbound network access

Croche may send data to the following addresses.

| Address | Who connects and when | What is sent |
| --- | --- | --- |
| `api.croche.ai` | The running app when it registers, refreshes, syncs configuration or reports usage. The CLI also connects for sign-in and project commands. | Project and installation IDs, app-access proof when used, configuration requests, usage reports and CLI command data. |
| `openrouter.ai` | The running app during model calls, including on mobile. | Model input and relevant context, such as conversation messages, app data and images. |
| `studio.croche.ai` | The person's browser when they use Studio or approve CLI sign-in. | Studio requests and CLI approval details. |
| `accounts.croche.ai` | The person's browser during Croche sign-in. | Sign-in and account authorization data. |
| `croche.ai` | The person's browser when they visit the Croche website. | Web page requests. |
| `docs.croche.ai` | The person's browser when they read Croche docs. | Documentation page requests. |
| `registry.npmjs.org` | The package manager when it installs the JavaScript SDK, React Native SDK, CLI or adapters. | Package metadata and download requests. |
| `maven.croche.ai` | Gradle when it installs Croche for Android. Swift Package Manager or Xcode also connects to download the Croche Swift binary. | Android artifact and Swift XCFramework download requests. |
| `github.com` | Swift Package Manager or Xcode when it fetches the Croche Swift package from `H1R-AI/croche-swift`. | Git requests for the package and its selected version. |

Your app also connects to any image URL or MCP server you give it.

## The contract

Use the [generated TypeScript reference](https://docs.croche.ai/reference/) for signatures and types. The SDK's own declarations match the installed package. The rules below apply across bindings.

### Values, tools and wiki

- JSON integers must fit within ±(2^53−1). Pass larger IDs as strings. An undefined value inside config, scope or a bind is refused with `invalid_configuration`; it is never silently dropped.
- `defineTool` passes the manifest to Core for validation. Manifest version is 1. Command keys are unique across registered tools. Command routes match `[A-Za-z0-9_-]{1,80}`; routes and aliases are unique within a tool, and at most one command can omit the route and act as the default. Argument names are unique within a command. Opening with an invalid manifest fails with `invalid_tool` and a path.
- The handler receives bound arguments and a call ID matching the agent tool event. It can use `causedBy` to identify the input IDs it serves. Its attachment reader returns a base64 original from the calling instance; a missing attachment is `unknown_id`. Attachment arguments are resolved within that instance before dispatch and cannot be bound.
- On TypeScript and React Native, use `toolResult()` to return a branded result. A plain object is JSON even if it has `json` or `content` keys. Swift uses the tagged `.content` and `.json` cases. Null, undefined and nil are empty results. A `ToolError` message is passed through to the model. Other exceptions give the model fixed `tool_failed` text while the app can see the details.
- Cancel, agent close and runtime teardown signal the handler. A cancelled handler is a cancelled call. Core enforces the configured timeout; SDK teardown fails pending handlers with `tool_unavailable`.
- Tool result images can use base64 bytes or a native file URI. The native host reads file URIs without passing image bytes through JavaScript. Use `attach: true` to retain an original on the final message; omit it for model-only input. Any other explicit value is `invalid_tool_result`. A fitting original can be stored without an image codec.
- Built-in paid tools such as web search are available as `tools.webSearch` in TypeScript and RN and `CrocheTools.webSearch` in Swift and Kotlin. Registration makes the tool available to agents whose scope is all registered tools. Wiki access follows the wiki scope. Tool and wiki scope can be changed for the next turn; reset restores the scope supplied to `agent()`.
- Scope recognizes stable command keys. Unknown tool names, unknown bound arguments, and bind values outside the argument's type or enum give `invalid_configuration`. An agent bind replaces the whole registration bind when present. Tool guidance is ordered manifest, agent config, then tool entry. Wiki guidance is ordered document description, agent config, then every matching scope entry in list order.
- Wiki paths are unique. Each loaded document can contain up to `wikiDocumentMaxBytes` of Markdown (default 64 KiB). A larger document is refused, so split it in your app before registration. The whole wiki is held in memory, never saved: inline bodies, plus file bodies once read. It holds up to `wikiMaxBytes` (default 8 MiB, at most 1 GiB), counting each document's markdown, path and description bytes. Both are `Croche.open` options; `wikiDocumentMaxBytes` is at most `wikiMaxBytes`. The number of documents is not limited. File-backed content is read on demand. Supply the wiki again on each open; mutations are in memory until close and are visible to open agents with matching scope.

### Lists

- `listAttachments` (on Croche and on an agent), `memory.list` and `wiki.list` take `{limit?, cursor?}` and return `{items, cursor?}`. They page as `StateStore.list` does, with the same 128-item bound and an opaque cursor, under their own field names: `items` and `cursor` here, `entries` and `nextCursor` on a store page. A page holds at most 128 items. An omitted `limit` is 128 and a larger one is cut to 128; `limit` must be a positive integer.
- The order is stable: attachments newest first, memory facts by fact id, wiki documents by path. The list is exhausted when the reply has no `cursor`.
- Pass a reply's `cursor` back to the same list on the same owner (the same Croche, or the same agent instance) to continue strictly past that page. An item added or removed between two pages neither repeats nor hides another item.
- A cursor is opaque. A malformed cursor, or one from a different kind of list (attachments, memory, wiki), is refused with `invalid_input`. A cursor is a position, not a capability: Core does not detect an attachment cursor taken from another owner's attachment list, and the reply still holds only the caller's own attachments.
- History positions (`history({before})` and an event's `seq`) are safe non-negative integers. Swift and Kotlin take them as integers.

### Opening, closing and deleting

- In `Croche.open`, `projectKey` identifies the Croche Cloud project. Use a `serverKey` on a trusted backend and a `developmentKey` for customer development. The host also controls the two [History budgets](#history-archive-policy).
- On Node and Workers, a normal open without a `serverKey` or `developmentKey` returns `invalid_configuration` at open. Deletion-only recovery can open without either key.
- A Croche represents one authenticated user. Within one process, opens for the same project and user share a Core session. Close the existing handles before changing the proof options for that session. The last close releases it. Close stops new work and bounded final delivery can continue.
- Open a configured agent with `croche.agent(id)`. Keep the IDs for an agent picker in the app.
- A named instance has its own conversation and memory. Pass its app config again when opening it. Reopening a live instance with the same config or no config returns a handle; changing the config of a live instance is `invalid_configuration`. The default instance takes no app config. An open contending with identity creation can wait about a second before returning `store_busy`. Other same-user admission can also briefly wait. If deletion holds the user when admission reaches it, open gives `store_busy`.
- The bundle provides the base config and Croche Cloud can patch it. An omitted language uses the device locale or the bundle's default on a server. Server keys are for servers. An Android release build refuses a development key.
- A normal `deleteData()` with `agent` deletes all instances of that agent. Pass both `agent` and `instance` for one instance. An instance without an agent is `invalid_configuration`. Omit the scope or pass `{}` to erase the user's declared stores, background enrolment, all registered instances and Croche-owned tool runtime attachments. The installation, other users and undeclared main stores stay. A user-wide delete sends the user's unsent usage reports to Croche Cloud before it resolves, so usage stays billable after the user is gone. This send never makes the delete fail: it stops at the first report Croche Cloud does not accept, or after about 10 seconds. Reports still unsent afterwards are kept, together with the allowance debits Croche Cloud has not yet acknowledged, the user's allowance count for the day and the app's limit, so deletion never makes reported usage unbillable or resets the user's allowance. These rows hold billing facts only, no conversation or app content, and stay until Croche Cloud accepts them or refuses them for good (for example, a revoked runtime or a non-retryable rejection); a later background delivery in the same app can still send them.
- Deletion closes in-scope agents across this user's open handles. A conflicting open, delivery or held store can refuse with `store_busy` before any deletion. If erasure fails partway, enrolment stays until retry completes. Deletion is idempotent. The Croche stays open for fresh work; calling deletion on a closed handle gives `closed`.
- Use the recovery open with `recover: 'delete'` for `store_too_new`, `corrupt_store`, `store_full` or `store_refused`. It avoids decoding the project record, registering credentials, enrolling background work or registering tools. Only `deleteData()`, `deleteData({})` and `close()` are available; other calls give `invalid_request`.
- Recovery deletion discovers stores by user prefix. It refuses with `store_busy` before erasure if an open, delivery or factory is in flight in the process. It can erase the stores it acquires and return `store_busy` for a store held by another process; retry finishes. It removes background enrolment, closes in-scope agents and leaves unparseable project entries alone. An unusable store identity can give `corrupt_store`.
- Both paths delete the user's local content from the SDK's stores. Local SQLite deletion may leave bytes in unused pages. Croche Cloud records have their own lifecycle.

### Background delivery, allowance and debugging

- Register background work at app launch, before the iOS launch callback returns or from Android's `Application.onCreate`. The OS task identifier is `ai.croche.background`. Open enrols the user and config; user-wide deletion removes enrolment. Recorded background events are durable and delivered at least once to the next live sink. A background event's `at` is an ISO 8601 timestamp.
- `wakeTimes` opens no project and omits owners with no scheduled wake. Its wake times, bounds and cursor are in epoch milliseconds. The `after` bound is inclusive; pass `next` as `after`. `deliverDue` opens due instances one at a time for reporting and config delivery. It starts no model turn or app tool and defers work it cannot finish by the deadline.
- `croche.allowance.set(limit)` sets this user's allowance: the most credits the runtime lets this user spend per UTC day; the count resets at 00:00 UTC. `limit` is an absolute value of 0 or more, with at most six decimal places (one micro-credit); a negative or non-finite value, or one with seven or more decimal places, is refused with `invalid_input`. A stored limit with more than six decimal places refuses every paid call with `invalid_input`, naming the stored limit, until `allowance.set` sets it again; set it again, never delete the store. It replaces the earlier value and does not add to it. `null` returns the user to Studio's default. Croche stores the value for this user, so it survives close and reopen. All agent instances for this user share one daily total. The runtime counts this user's spending in its own storage; Croche Cloud keeps no per-user ledger, so a user with two installations has the limit on each. The runtime enforces the smaller of this value and Studio's maximum, so a value above the maximum is kept and capped, not refused, and a later higher maximum applies it in full. When Studio's switch ("Let the app set each user's allowance") is off, the call is refused with `user_allowance_disabled` and nothing is stored; Studio's default then limits every user, and a value stored earlier is not used. The call reads the switch from Croche Cloud when the runtime holds no current copy, so it can be refused with `offline`, or with `invalid_cloud_response` if Croche Cloud sends no credit policy; it never resolves without knowing the switch. Swift and Kotlin take the same value, with `nil`/`null` for the default.
- A debugger attaches over loopback, including forwarded USB loopback, or LAN with a development key. iOS and Android require a debuggable app. Last Croche close detaches it; closing an agent updates the debugger's agent list.
- **Android attestation:** `Croche.open({cloudProjectNumber})` (Kotlin `OpenOptions.cloudProjectNumber: Long?`) is the Google Cloud project number linked to the app in Play Console. With it, an Android installation attests with Play Integrity (classic request) when it registers. On Android, `lastAttestation` reading `attestation_unsupported` means `cloudProjectNumber` is not set. Pass the same value to `registerBackground`: a background wake registers again when Cloud no longer knows the installation's credential, and that registration attests too. iOS attests with App Attest and needs no number, so React Native iOS and the other hosts accept the option and ignore it. A value that is not a positive integer is `invalid_configuration` at open. The number is never part of the store's options. A Play error maps to `attestation_unavailable` when this device cannot attest (no Play Store or Play services, or they are outdated) and to `attestation_failed` otherwise. For Play's own number, check Logcat under the tag `Croche`. An invalid project number (`play_integrity_-16`) is logged at error level, because with `attestation: off` every installation then registers without proof. An installation attests only when it registers, so one that registered without proof stays `unverified` until its app data is erased.
- `croche.verification()` tells the app how Croche Cloud verified this installation, so it can show that state or explain a withheld key. It is read-only and returns `{ status, lastAttestation }`. `status` is `attested` (an App Attest or Play Integrity proof), `server` (a server key), `development` (a development key), `unverified` (no accepted proof) or `unknown` (not registered yet, or Cloud did not say). It follows each check-in. Verification is not access: an attested installation still reads `attested` when its key is withheld for credit or budget, and an unverified one reads `unverified` when a project that requires attested apps withholds its key. `lastAttestation` is the code from the last attestor attempt that gave no usable proof (`attestation_unavailable`, `attestation_unsupported`, `attestation_failed`, `attestation_timeout` or `attestation_unusable`). `null` means no device-side failure was recorded. It does not mean Cloud accepted a proof; read `status` for that. Swift and Kotlin return a `Verification` with the same strings. If the store opened with a configuration that cannot use its existing registration proof, `croche.verification()` returns the setup error `registration_proof_mismatch`. The handle stays open for History and outstanding report delivery. New paid work fails with the same error until the configured and stored proofs agree. Close Croche while online to attempt delivery and confirm the outstanding usage in Studio before erasing app data and reopening with the intended key. You can revoke the old installation in Studio before opening a fresh store.

### App tools outside conversations

`croche.runTool(name, args, {id})` takes a required ID. Croche keeps only the last call per instance. The same ID and arguments as the last call return its result without buying again; other arguments under that ID give `idempotency_conflict`. Any earlier ID is a new call and is bought again. If the process stopped while a call was running, that ID returns `lost` (`outcome_unknown`) without buying again. The registry must open the command to the app or the call fails with `tool_unauthorized`; no agent tool registration is needed. After handoff, aborting detaches the caller while Core continues receiving, settling and storing the result. Swift and Kotlin take the ID directly as a method argument.

If `image.generate` times out before an image arrives, `runTool()` returns `lost` (`outcome_unknown`) without an image or a credit charge. Calling again with the same ID returns this result. Use a new ID to start a new image.

The `runTool()` result type is listed here.

```ts
export type RunToolResult =
  | { id: string; status: 'ok'; output: Json; attachments: Attachment[]; cost: number | null; costStatus: 'reported' | 'unknown' | 'none' | (string & {}); replayed?: true }
  | { id: string; status: 'failed'; code: string; category: ErrorCategory; message: string; cost: number | null; costStatus: 'reported' | 'unknown' | 'none' | (string & {}); replayed?: true }
  | { id: string; status: 'lost'; code: 'outcome_unknown'; category: 'closed'; message: string; replayed?: true }
  | { id: string; status: 'unknown'; originalStatus: string; fields: Json }
```

`cost` is in credits: `reported` is final and `none` carries a zero cost. `unknown` means a charge report is missing. A numeric `cost` is the credit count Croche recorded, and `null` means no credit count is available. A failed purchase that Croche Cloud may still bill has no count yet and reads `unknown` with a null cost. A call settled before 0.8 has no credit count: it reads `unknown` with a null cost, or `none` with zero if it was settled as `none` at zero. The first result and every same-ID replay carry the same `cost` and `costStatus`.

`replayed: true` means your app already received this ID's result; do not bill it again. Bill `cost` only from a result without it; `costStatus` says whether that amount is known. Each ID reaches the app exactly once without `replayed`:
- Concurrent calls with the same ID share one purchase. The first caller to read the finished result gets it without `replayed`; every other caller gets `replayed: true`.
- If no caller received the result (every caller aborted after handoff, or the process stopped and the next open recovered the call), the next call with that ID gets it without `replayed`. Later calls get `replayed: true`.
- Cancelling a call never loses that delivery. If the process stops while Core is storing a result no caller received, or after Core hands out the one unmarked result but before your app receives it, that delivery can be lost. So an app may under-bill a call, but it never bills one twice.

Swift and Kotlin expose `replayed` as a `Bool` that is `false` when Core does not send it.

### Sending, observing and retaining inputs

- `send` resolves on acceptance. An abort before acceptance queues nothing. After a Swift or Kotlin send is accepted, cancelling the waiting task or coroutine stops that wait with `aborted`; use `cancel(id)` to cancel the input. Explicit cancel can cross handles and resolves once recorded durably. With no unfinished input by that id, `cancel(id)` resolves and does nothing, for a finished id and a never-seen id alike.
- Croche keeps only the last accepted input ID per instance. Inputs are accepted in the order the sends were made: a send made while an earlier one is still starting is accepted after it. Sending an unfinished input's ID or the last accepted ID again with the same content joins it while it is unfinished and, once it has finished, returns its result with no new turn; if its events were already pruned, that result has no messages and `gap: true`. The same ID with other content gives `idempotency_conflict`. Any earlier finished ID is a new input.
- `request` rejects before acceptance with `CrocheError`. After acceptance it waits for a terminal result, or for idle as well with `wait: 'idle'`. An accepted failure carries its reason in `result.error` and may have no messages. Failed input events always carry an error. Retained failures with no recorded reason use `failure_unrecorded`; queued, seen, answered, no-reply and cancelled inputs do not carry an error.
- After reopen, a send held when the app stopped is terminal. It emits `input.dropped` with reason `reopened`, or a failed input event when there are retained photos to list. Re-send the input with a new ID.
- After reopen, an accepted input whose request was cut short is terminal: `status: 'failed'` with `error.code: 'interrupted'`. While it is still the last accepted input, resending the same ID and content returns that terminal result without starting another turn. To make a new attempt, use a new ID.
- After a cancel, an error or a close, a request that ends without an answer keeps its question, finished tool rounds and the text that was shown, followed by a short note that the reply was stopped. The user can then write “continue”. If the same text fails several times in a row, the model sees it once. If no text was shown, a question is left out when the request itself can be the cause: `provider_rejected`, `context_limit`, `input_too_large`, `image_unsupported`, `structured_output_unsupported` and `output_invalid`. Tool rounds that had finished still stay.
- After a crash, the question and the finished tool rounds stay in the same way, with the same note, so the user can still write “continue”. Unfinished reply text is not kept. A question and rounds that Core had not saved in full yet are limited to 256 KiB as JSON. Over that, for example after one very large command result, the next message carries none of them. Rounds already saved, such as those whose results your app gave back to a passive agent, have no such limit. A round with a call that had no result yet is left out; if Core had started an app command, the model reads that its effect is unknown. An image from that request stays only as its description.
- Assistant text strips channel delimiter tokens outside fenced code, including an unmatched closing tag. Fence literal examples to preserve them. Structured output is unchanged.
- Croche may lower `maxOutputTokens` to fit the available project budget and user allowance. If the model stops at the reduced cap (finish reason `length`), the turn reports `output_limit`. If the request cannot fit at the minimum, the budget or allowance error states how many credits it needs.
- On structured turns (`responseFormat`), most providers allow no tool calls, so app commands with side effects don't run there. To return JSON for an app action, follow Request structured output in App actions. Memory saves are carried in the reply instead. When memory commands are on and the `json_schema` root is an object with its own `properties`, Core adds a required `croche_memory_saves` array of up to 16 strings to the schema it sends. It saves each line as a fact of this turn, then removes the property before checking the reply. `output`, the message text and history never carry it; when Core took it out, the message text is the checked JSON re-serialized compactly, so whitespace and number spelling can differ from what the model wrote. The name is reserved: `json_object`, any other root, a root `enum` or `const`, a `$ref` to the root, or a schema that already uses the name is sent unchanged.
- Subscription events run serially, on the UI thread where the SDK provides one. On JavaScript and RN, an async handler's next event waits for its promise. A throw or rejection ends that subscription with `handler_failed`; accepted work continues. A second subscription replaces the first.
- Initial replay defaults to 50 messages. Replay and older pages include both sides of the conversation. Render user text from input events with `kind: 'user'` and final agent text from `message.end`. Resume with the log ID and last sequence, or use `subscription.history()` to receive a `page` on the same callback. Core batches React Native text deltas at 50 ms and delivers them immediately on other hosts. Swift's subscription type is nested under `CrocheAgent`.
- History retention is bounded by bytes. An input can fail with `store_full` if the instance cannot fit the new work within its byte budget. `clearHistory()` publishes `cleared`; empty the displayed conversation. It takes no options (see [History archive policy](#history-archive-policy)).
- Memory deletion, clearing and enabling resolve once recorded durably. During a turn they apply at its end, including edits from a tool in that turn. The tool need not wait for the turn to finish. `list()` reflects the result as soon as the edit resolves; a memory event marks when it took effect.

### Attachment ownership

- Croche app holds belong to the project and user. Read attachments from direct `croche.runTool` results with `croche.attachment(id)`. Agent attachments belong to a single instance. Read an attachment from an agent tool event with `agent.attachment(id)` on the generating instance. Deleting an agent leaves Croche app holds in place; deleting the instance erases its own blobs. Attachment reads return the base64 original or give `unknown_id`. Listings return app holds, newest first.
- On a chat send, set `attach: true` on each user `ImageInput` whose original the app wants to keep. Omit it for an ordinary image input. Core strips image metadata and retains the originals in the instance's BlobStore as app holds. `SendReceipt.attachments` and the History input event list them in input order with `origin: 'user'`. The `alt` text stays on the input image. A same-ID retry returns the original IDs. Passive `respond()` refuses this option.
- If a marked photo exceeds the per-file limit, the send is refused with `image_unsupported`. An instance stops accepting new photos when it reaches the attachment index limit (about 50 photos) or `maxAppHoldBytes`, whichever comes first. Generated images in the same chat also count toward the index limit, so about 36 can leave no room for user photos. If the attachment store cannot hold all the marked photos, the send is refused with `attachment_storage_full`. A refused send leaves no app holds. An accepted send keeps its photos even if the turn fails, is cancelled, is interrupted by a restart, or History is cleared. The app releases or deletes them when finished.
- Releasing an instance app hold leaves message holds. Deleting an attachment removes all holds and succeeds when it is already absent. History clear releases message holds. Old message-only originals can be evicted; the current turn's originals stay. Past attachment rows show deletion status at read time while the durable log stays unchanged. Copy out content the app must retain.
- Attachment copy reads from the live source owner within the same Croche and user. It creates no turn or usage charge.
- Store image media types only. Saved originals are verified and metadata-stripped. Generated originals are stored without resizing and have no pixel-side cap at rest. Decode refuses headers above 50 million pixels. Model renditions count toward the conversation budget and obey the model's limits.

### The answer to a request

`request()` returns the messages of that request. `answeredBy` is the id of the one that answered it.
The field is there only when `status` is `answered` and that message is in `messages`.

```ts
const result = await agent.request(input);
const answer = result.messages.find(m => m.id === result.answeredBy);
```

### Failed requests

A retained-turn-cap failure can resolve with `status: 'failed'`, `error.code: 'store_full'`
and an empty `messages` array. Read `result.error` first for the code and guidance.
Reply errors describe individual replies.

```ts
const result = await agent.request(input);
if (result.status === 'failed' && result.error?.code === 'store_full') {
  showError(result.error.message);
}
```

## Attachment storage limits

The schema-7 bundle may set `project.attachments` with `maxFileBytes`, `maxTotalBytes`, `maxTurnBytes` and `maxAppHoldBytes`. This is one project policy used by every instance store and this user's Croche-owned store; it is not an agent override. Exact-base Cloud patches may set or unset the individual `/project/attachments/<field>` paths. A selected policy takes effect when Croche is next opened; it does not mutate a live owner's limits.

Each supplied value is a positive integer byte count. Unknown keys are refused with `invalid_configuration`. `maxFileBytes` is at most 16 MiB; each other field is at most 1 GiB. These fixed Core load ceilings may only increase. Omitted limits use the storage defaults: 16 MiB per file, 128 MiB per owner, 64 MiB per turn, and 64 MiB of app holds per instance (128 MiB for a Croche owner). An image that Croche generates (`image.generate`) may be up to 64 MiB when the project leaves `maxFileBytes` unset; a set `maxFileBytes` caps generated images too. Storage limits never refuse open/apply based on a model reader limit or a missing image PAL. Limits constrain new writes and capacity reservations; lowering a limit never deletes existing files or prevents their read, listing, release or explicit deletion. At model view time, actual images are checked against that model's documented limits; an unknown limit adds no Croche reader cap. Without a PAL, fitting originals are sent unchanged after privacy stripping; a PAL may derive a smaller view. A failed or oversized view keeps its id and description, reports the existing typed error in `turn.viewErrors`, and does not fail the turn or delete the original. A model never receives an image over 16 MiB: a generated original above that size stays stored and readable through the attachment method on its owning handle, and its view reports `image_unsupported` in `turn.viewErrors`; Core does not shrink it. A documented request-body cap keeps the newest fitting images and the older id+alt text. Fresh app image intake retains 3 MiB per image and 6 MiB together; fitting inputs need no codec, and above-budget inputs need successful shrinking. These intake budgets do not cap generated-image views.

## Memory policy and summaries

Set `agents.helper.memory.policy` to tell the summarizer what should survive
when Croche shortens a conversation. For example, set
`memory: { policy: "Keep decisions, deadlines and unresolved questions." }`
on `helper`. With `memory.enabled: false`, Croche skips automatic summaries,
so the policy has no effect on them.

대화가 길어져 자동으로 요약될 때 남길 내용을 `agents.helper.memory.policy`로
정할 수 있습니다. 예를 들어 `helper`에
`memory: { policy: "결정 사항, 마감일, 해결되지 않은 질문을 남겨 주세요." }`를
설정하세요. `memory.enabled: false`이면 자동 요약을 하지 않으므로 이 설정은
요약에 적용되지 않습니다.

## Input and scheduling limits

`Croche.open({limits: {userTextChars, appStateChars, toolResultChars, turnImages, pendingSchedules}})` sets app-wide guards for every agent and instance. Limits are guards against abnormal usage, so they are code-owned: a Cloud-delivered bundle or patch cannot raise them, and a bundle that carries `limits` is refused with `invalid_configuration`. Each field is optional. An omitted field uses Core's default. An unknown key or an out-of-range value is `invalid_configuration` at open, before any effect.

| Field | Default | Range |
|---|---|---|
| `userTextChars` | 32,000 | 1,000–200,000 UTF-16 units: total user and app-event text of one send |
| Serialized input JSON | 256 KiB | Fixed UTF-8 byte limit for one input, including JSON structure |
| `appStateChars` | 32,000 | 1,000–200,000: total app-state text of one send |
| `toolResultChars` | 200,000 | 1,000–1,000,000: one tool result's value as compact JSON |
| `turnImages` | 4 | 1–16: images in one message or tool result. The per-image size, the 6 MiB per-turn image total and one model request's image bytes stay fixed. |
| `pendingSchedules` | 20 | 1–20: schedule notes waiting at once. Over it, a new note fails with `schedule_full`. |

Inputs over either the character or serialized byte limits are refused with `input_too_large` and never truncated.

## Events (`subscribe`)

On SDK 0.8, numeric `turn.cost` is in credits. On SDK 0.7, numeric `turn.cost` is in USD, even after the account switches to credits. A reported value is final for that turn. A model or summary call with a missing charge report has `unknown` status, including after cancellation, preemption or interruption. On SDK 0.8, a numeric `cost` is the credit count Croche recorded. If `cost` is null, no credit count is available. An `estimated` cost, when present, is provisional. The status `none` carries a zero cost. When read by SDK 0.8, a turn recorded by an earlier runtime has no credit count: it reads `unknown` with a null cost, or `none` with zero if it was recorded as `none` at zero. Agent `tool` events follow the same rules. Later balance reconciliation does not rewrite the History event. `TurnEvent.provider` and `DecisionResult.provider` are deprecated: they are always absent since 0.8.1 and will be removed in the next breaking version.

Tool events represent agent calls. Each agent tool call uses the same Core-assigned `turnId:iteration:n` in `ToolEvent.id`, `ToolContext.callId`, and attachment `callId`. Here `n` is the zero-based index in the model response. Updates keep that ID and the first sequence. Core keeps provider IDs in the model messages stored with History. Model memory calls stay private. Ignore or log unknown event types.

| `type` | When |
|---|---|
| `input` | An input was accepted or changed status. App events are `input` with `kind: 'app_event'`. An `answered` input names the `message.end` that answered it in `answeredBy`. When text shown beside commands became the reply, it names the latest such text in the turn. |
| `message.start` / `message.delta` / `message.end` | The agent's reply: its start, its text as it is written (always, because Core always streams), and the END of the reply with its `status`. `message.end.inReplyTo` lists the inputs the reply answers. Text written beside commands ("Turning on the lamp.") is a preface: it ends `completed` with `inReplyTo: []` as it streams. When every one of those commands returns nothing, that text is the reply: no further model call is made, and the `answered` input event names it in `answeredBy`. Otherwise its input is answered by the reply after the results, or ends `no_reply`, `failed` or `cancelled` with the turn. `message.end.markers` lists the registered markers (agent config `markers: {name: description}`) in reply order; `message.end.raw` is always present: the reply before marker removal, equal to `text` when markers did not change it. A stored reply counts `raw` with `text` against the 256 KiB message cap, so a long marker reply has about half the room. Marker registry bounds: at most 32 names, each name 1-32 characters (ASCII letters, digits, `_`, `-`), each description 1-500 characters; `markerGuide` is refused. There is no `turn.completed`. |
| `turn` | One recorded model call with usage, cost, model, and `causedBy`. `purpose: 'summary'` marks a context summary. A summary made for a request carries the same input IDs in `causedBy` as the call that needed it. A background summary, often made right after a reply, has `causedBy: []`. Include its cost only in the conversation or user total. Count each `turn` once by its `id`. |
| `state` | `idle` / `running` / `waiting`, the queue length, typing, and the current activity. |
| `snapshot` | The current log id, state and the message being streamed. On attach it comes after the replayed messages and inputs (first only when there are none), then live events follow. |
| `page` | An older page of messages, after `subscription.history()`. |
| `cleared` | Full `clearHistory()` took effect. Empty the list. |
| `gap` | Events were missed (`afterSeq`..`throughSeq`): redraw from a `page`. |
| `error` / `replaced` | The subscription ended. |

## Error codes (`CrocheError.code`, with `category`)

When Core identifies an invalid field, `CrocheError.path` carries its JSON Pointer,
for example `/manifestVersion` on a rejected tool manifest. The field is optional.

`retryAfter` is an integer number of seconds, present only on the hourly app-paid-unit `rate_limited` refusal. It is carried by `CrocheError` for `runTool` and by `EventError` in the terminal `RequestResult` for an accepted send. Send receipts remain immediate; terminal handling follows the existing paused-category path (including budget refusal).
Codes come from Core, the SDK and the Cloud codes Core forwards verbatim.
- **Category:** what the app does about it.
- **Money refusals:** Core asks Croche Cloud for the current balances before it refuses, at most once a minute. After a top-up, a new attempt works within about a minute.
- **Same everywhere:** Swift, Kotlin and RN surface the same codes.
- **New codes are safe:** Core attaches the category to every code, and a code outside this table is `internal`. An app switches on `category` and may special-case a `code`.
- **`message` is for the developer:** with a development or server key, a `network_error` can name the address that did not answer. For your users, choose your own words by `error.code`.

| Category | What the app does | Codes |
|---|---|---|
| `offline` | Retry later; the input is kept | `offline`, `network_error`, `request_timeout`, `gateway_unavailable`, `invalid_cloud_response`, `stale_control`, `http_<status>` (a Cloud error without a valid code) |
| `allowance` | Tell the user that credit or allowance ran out; retry after a top-up (see below for `gateway_key_exhausted`) | `account_credit_exhausted`, `project_budget_exhausted`, `user_allowance_exhausted`, `development_allowance_exhausted`, `unverified_allowance_exhausted`, `gateway_key_exhausted`, `provider_credit_unavailable` |
| `paused` | Usage is stopped by the project, an account or a rate limit; wait or contact | `usage_paused`, `runtime_blocked`, `project_access_disabled`, `account_disabled`, `server_key_revoked`, `development_key_revoked`, `rate_limited`, `provider_rate_limited`, `paid_calls_busy` (256 paid calls in flight for one user in this store, retry when one finishes), `development_device_limit` (HTTP 409) |
| `setup` | A developer fix: key, config, model or device identity | `invalid_configuration`, `model_missing`, `model_withdrawn`, `model_unavailable`, `service_tier_unsupported`, `project_key_unknown`, `server_key_invalid`, `development_key_invalid`, `registration_proof_mismatch`, `user_required`, `user_allowance_disabled`, `gateway_key_rejected`, `gateway_unsupported`, `schema_unsupported`, `unsupported_protocol`, `capability_unsupported`, `kind_unsupported`, `invalid_snapshot`, `snapshot_mismatch`, `invalid_tool`, `invalid_wiki`, `installation_unverified`, `attestation_required`, `attestation_rejected`, `attestation_unverifiable`, `attestation_failed`, `attestation_unavailable`, `attestation_unsupported`, `attestation_timeout`, `recovery_required`, `host_unavailable`, `core_unavailable` |
| `closed` | The work stopped; nothing to fix | `closed`, `target_closed`, `runtime_detached`, `cancelled`, `interrupted`, `preempted`, `aborted` (the wait stopped; the input continues), `observation_lost`, `store_busy`, `instance_busy` |
| `invalid` | The app's request cannot run as given | `invalid_input`, `input_too_large`, `invalid_memory`, `invalid_response_format`, `invalid_request`, `tool_unauthorized`, `agent_conflict`, `attachment_storage_full`, `unknown_id`, `idempotency_conflict`, `identity_conflict`, `busy`, `queue_full`, `cursor_reset`, `context_limit`, `output_limit`, `iteration_limit`, `structured_output_unsupported` |
| `internal` | Report it; the turn failed for a reason outside the app | `asset_read_failed`, `stream_incomplete` (distinct from `provider_error`), `provider_error`, `provider_rejected`, `invalid_provider_response`, `invalid_response`, `output_too_large`, `output_invalid`, `empty_response`, `unexpected_tool_call`, `storage_error`, `store_refused`, `store_full`, `corrupt_store`, `store_too_new`, `fresh_reservation_lost`, `archive_unavailable`, `archive_error`, `host_error`, `host_unresponsive`, `thread_unavailable`, `core_error`, `invalid_abi`, `no_lock`, `handler_failed`, `subscriber_overflow` |

| Error | Meaning and action |
| --- | --- |
| `unsupported_protocol` | Cloud does not accept this SDK’s protocol. Update the SDK to a supported release. |
| `gateway_key_exhausted` | Stop automatic retries. For development calls, open Plan in Studio and check the weekly plan allowance. If it ran out, wait for the reset shown there. For production calls, check the credit balance on the Credits page and the project's Budget & limits page, including the daily user limits and the unverified app spending limit. Add credits or raise the limit that ran out. If the error persists with room left, contact support with the error code and time. |

**Coordinated state conflicts (reserved; not emitted until coordinated state publication is available).**
`state_conflict` (category `closed`) means state changed elsewhere and this instance stopped: **the pending step did not run; open again to continue; it is safe to redo the step.** Core selects it only when no paid call, app tool handler, or other side-effecting dispatch began in the whole pending operation. If any such dispatch began, or Core cannot establish that it did not, the error is `outcome_unknown` (category `closed`): **do not assume it did not happen**, and do not blindly redo it. Reopening is not a retry of that operation. SDKs pass these errors through; they do not retry, reopen, merge, or resubmit automatically. Storage I/O failures remain `storage_error`; an owned store remains `store_busy` or `instance_busy`, as before.

**Tool failures** are seen on tool events and results, not thrown:
- `tool_failed`, `tool_unavailable`, `no_slot`, `invalid_tool_result`, `tool_timeout`, `tool_limit`, `tool_model_not_allowed`, `invalid_tool_input`, `tool_reference_unavailable`, `tool_privacy_policy_unavailable`;
- a `ToolError`'s own code passes through when it is `[a-z0-9_]{1,80}`.

**Not app errors:**
- **What the model sees as a tool result:** `invalid_arguments`, `not_found`, `read_limit`, `not_run`.
- **Debug and telemetry:** `telemetry_rejected`, `currency_unsupported`, `tool_models_invalid`, `invalid_acknowledgement`, `control_error`, `runtime_error`.
- **Memory-compaction outcomes:** `collapsed`, `unusable_memory`, `empty_memory`.
- **Cloud codes only other Cloud clients see.**

## Service tier (`serviceTier`)

A chat agent runs at a price tier: `"standard"` (the default) or `"fast"`. Fast prioritizes speed and bills each call at the model's fast price.

```jsonc
"agents": {
  "main":   { "serviceTier": "fast" },   // this agent's calls run and bill at fast
  "helper": { }                          // absent = standard
}
```

- **Where it goes:** project defaults, a chat agent, or a named instance's `instance.config`. It resolves like `model`: defaults, then the agent, then `instance.config`. Language layers and decision agents refuse it with `invalid_configuration`; decision agents are always standard.
- **Write standard by leaving the key out.** An explicit `"standard"` makes Croche Cloud treat the project as tier-aware, and apps built on an older Croche then stop receiving its patches. `croche config save` drops an explicit `"standard"` at `/project/defaults/serviceTier` or a chat agent's `/agents/<id>/serviceTier` when neither the bundle nor the patch otherwise sets a tier.
- **Every model call the agent makes uses its tier,** turns and memory compaction alike.
- **Availability is per model and checked per call, never at open.** If the agent's model doesn't offer fast, the turn fails with `service_tier_unsupported` (category `setup`) before any model call, and nothing is charged. Pick a model that offers fast or remove the key. When a model starts offering fast, a fast agent on it starts working with no app release.
- **A Croche Cloud patch can set it.** An app built on a Croche without service tiers never receives a patch that sets `serviceTier`.
- `serviceTier` is Croche's price tier setting and is never passed to a provider.

## Passive agents

On Node, workerd, Swift, Kotlin and React Native, configure an agent with `type: "passive"` and a `nativeTools` array of function definitions. Open it with the same `app.agent(id)` used for chat and decision agents. The project configuration selects the kind. Use `send` or `request` for chat, `decide` for decisions and `respond` for passive agents. Calling the wrong family gives `invalid_request` before any model call.

Declare 1–128 functions with distinct names, nonempty descriptions and object parameters. For example, this entry lets the model ask your app for an order status.

```json
{
  "name": "order_status",
  "description": "Look up one order for the signed-in user.",
  "parameters": {
    "type": "object",
    "properties": { "orderId": { "type": "string", "maxLength": 64 } },
    "required": ["orderId"]
  }
}
```

Core closes objects to extra properties. Use objects with properties and required fields, arrays with bounded items, strings with length bounds or an enum, booleans and numbers or integers with minimum and maximum bounds. Unsupported keywords fail at open. Definitions share 256 KiB and 2,048 schema nodes up to depth 12.

Keep user text within 256 KiB and each result within 128 KiB. Split result batches that exceed 24 MiB of serialized request JSON, including escaping. Inline base64 images count toward that request limit.

After a crash, Core discards unfinished reply text. Reopening does not continue an interrupted request, buy another model call or repeat settled tools. Retrying the last interrupted input with the same ID and content returns `status: 'failed'` with `error.code: 'interrupted'`.

- If the process stopped during the first model call, the next new message carries the original question and a note that the reply was stopped. Send the question again with a new ID to try again.
- If a tool round had settled, even if the next model call was in progress, the next new message carries the original question, completed calls and their results in order, then the same note. [The limits after a crash](#sending-observing-and-retaining-inputs), normal history folding and context limits apply. The results also remain in History.

### Node

```ts
const app = await Croche.open(options)
try {
  const agent = await app.agent('assistant')
  const reply = await agent.respond({
    id: requestId,
    input: [{ type: 'message', content: 'Look up my order' }],
  }, { signal, onEvent })
  for (const item of reply.output) {
    if (item.type === 'message') show(item.text)
    else queueTool(item.callId, item.name, item.arguments)
  }
} finally {
  await app.close()
}
```

A `RespondRequest` carries only new messages or only tool results. Give each batch a fresh id. Retrying the latest id with identical input returns the saved result. Changed input gives `idempotency_conflict`. To replace a parked round, send a new message with `interrupt: true`. A refused message leaves the round intact. Before the next `respond()`, wait until the earlier one has settled, even after a `cancel()`, and await that `cancel()` too. The last streamed text is not the end of the request, and a call made too early rejects with `busy`.

A `RespondResult` includes `id`, `output` and `turns` even without a subscription. A message in `output` contains only the text from this round. The final reply omits text already returned alongside earlier tool calls, including after a restart. For `requires_tool_results`, record each `RespondToolCall` before running its side effects. Return a `RespondToolResult` with `type: 'tool_result'`, the same `callId`, string `output` and optional `isError`. Results may arrive in batches. The final batch resumes the model. After reconnecting, reconcile `await agent.pendingToolCalls()` with your records before executing any call again. A terminal result has status `completed`, `cancelled` or `failed`. Inspect `error.code` and `error.message` on failure. Invalid input, a busy agent, a closed handle, storage errors and cancellation before acceptance reject the call.

Use `await agent.models()` to list available models. Pass `modelTiers` in `Croche.open(options)` to restrict the list and selection to the tiers your development key can use. Omit it for all project models. Set `model`, `reasoning` or a lower `maxOutputTokens` in a request.

All agent kinds support `subscribe`, `memory.list()`, `cancel(id?)` and `close()`. In JavaScript, a passive request’s `onEvent` leaves the subscription in place. Passive cancellation stops the running request or, when idle, closes the parked round. An id limits cancellation to that request. Closing the agent leaves its app open.

### Workers (workerd)

Keep the app open through the request. Use the same user and durable storage on the next invocation.

```ts
const app = await Croche.open(options)
try {
  const agent = await app.agent('assistant')
  const result = await agent.respond({ id, input: [{ type: 'message', content: prompt }] })
  return Response.json(result)
} finally {
  await app.close()
}
```

### React Native

On reconnect, check your app’s records before running a pending tool. In these examples, `runOnce` saves each outcome by call id and returns it on retry. Only run tools the user has authorized. Save each batch and its id before sending it.

```ts
const app = await Croche.open(options)
try {
  const agent = await app.agent('assistant')
  const calls = await agent.pendingToolCalls()
  if (calls.length) {
    const input = await Promise.all(calls.map(async call => ({
      type: 'tool_result' as const, callId: call.callId, output: await runOnce(call),
    })))
    show(await agent.respond({ id: batchId, input }, { signal, onEvent }))
  }
} finally {
  await app.close()
}
```

### Swift

The Swift and Kotlin methods run blocking Core calls off the UI thread. Use `subscribe` for live events. Cancelling the Swift task or Kotlin coroutine signals its own request. Use `agent.cancel()` to stop an active request or abandon a parked round.

```swift
let app = try await Croche.open(options)
do {
    let agent = try await app.agent("assistant")
    var reply = try await agent.respond(RespondRequest(id: requestId, input: [.message([.text(prompt)])]))
    while reply.status == "requires_tool_results" {
        var results: [RespondInput] = []
        for call in try await agent.pendingToolCalls() {
            let output = try await runOnce(call)
            results.append(.toolResult(.init(callId: call.callId, output: output)))
        }
        reply = try await agent.respond(RespondRequest(id: saveBatch(results), input: results))
    }
    show(reply)
} catch {
    try? await app.close()
    throw error
}
try await app.close()
```

### Kotlin (Android)

```kotlin
val app = Croche.open(options)
try {
    val agent = app.agent("assistant")
    var reply = agent.respond(RespondRequest(requestId, listOf(RespondMessage(listOf(TextInput(prompt))))))
    while (reply.status == "requires_tool_results") {
        val results = agent.pendingToolCalls().map { call ->
            RespondToolResult(call.callId, runOnce(call))
        }
        reply = agent.respond(RespondRequest(saveBatch(results), results))
    }
    show(reply)
} finally {
    withContext(NonCancellable) { app.close() }
}
```

## Decision agents

Call `agent.decide(input)` on Node, the serverless runtime on Workers, React Native,
Swift or Kotlin. Pass an `AbortSignal` in TypeScript. Swift and Kotlin use task
and coroutine cancellation, respectively. Select a named or inline question with
`DecisionQuestionRef.named` or `.inline` in Swift, and `Named` or `Inline` in Kotlin.

The generated reference describes `DecideInput`, `DecisionResult`, `DecisionQuestion`, `DecisionAnswer` and `DecisionConfidence`.

A decision agent evaluates the supplied state without retaining a conversation or answers. Croche Cloud supplies decision model availability. The first call from a fresh store can perform registration. The SDK checks model compatibility before dispatch.

Configure it in `bundledConfig.agents` with `"type": "decision"`:

```jsonc
"judge": {
  "type": "decision",                     // omitted or "chat" = a chat agent; no layer can patch type
  "model": "typesafe/jev-1.13",           // must be a decision model; tunable in Croche Cloud
  "questions": {
    "safety": { "type": "choice", "instructions": "How should this message be routed?",
                "criteria": [ { "id": "allow" }, { "id": "redirect" }, { "id": "block", "description": "…" } ] },
    "warmth": { "type": "score", "instructions": "How warm is the user's last line?", "criteria": ["cold", "neutral", "warm"] },
    "asks":   { "type": "noul", "instructions": "Is the user asking something?" }
  },
  "languages": { "ko": { "questions": { "safety": { "instructions": "…" } } } }
}
```

- A decision agent takes only `type`, `model`, `questions`, `languages` and `defaultLanguage`; any other field is `invalid_configuration`. Language selection is the chat agents' rule.
- It ignores registered tools and wiki: in `agent()`, `tools`/`wiki` may be omitted, `null`, `'all'` or `[]`; a non-empty list is `invalid_configuration`.
- Question and option ids are 1-64 characters of `A-Z a-z 0-9 _ . : -`. At most 64 configured questions; with none, every `decide` must pass inline questions.
- `instructions` (required) and every description are 1-4000 characters. `choice`: an ordered list of 2-255 options with distinct ids. `score`: 2-10 levels, lowest first. `noul`: optional `{true?, false?}` descriptions (Swift/Kotlin: `trueDescription`/`falseDescription`).
- A Croche Cloud patch, a language layer or `instance.config` may change `model` (not a language layer) and the text of instructions and descriptions. None may add, remove, rename or reorder a question or option id, or change a level count: app code branches on them.
- The model must support every configured question type; otherwise `decide` refuses with `model_unavailable` (setup) before any call. Inline questions are checked only at `decide`, so a later model patch can make an inline score question fail; configure the questions you depend on.

**`DecisionResult.model` is the model that served the call**, which may be a dated snapshot of the configured id: `typesafe/jev-1.13-20260917` for `typesafe/jev-1.13`. To check that a result came from the configured model, test `model === configured || model.startsWith(configured + '-')`. Keep thresholds keyed by the full `result.model`, so a new snapshot shows up as a new key instead of silently reusing values calibrated on the old one.

**`DecideInput.id` is a correlation id, not a replay key: reusing it after settlement buys a NEW decision.** Reuse while the first call is in flight rejects with `idempotency_conflict`. At most eight decisions may be in flight per agent; the ninth rejects with `busy`. Every call also holds its estimate against the shared allowance while it is in flight.

`cancel(id)` acts only on a decision in flight with that id. With none in flight it is a no-op, for a finished id and a never-seen id alike: Croche keeps no record of past decision ids.

An abort before HTTP handoff rejects with `cancelled` and buys nothing. After handoff it rejects with `outcome_unknown`; a late reported cost still settles, while answers are discarded. `close()` does not wait for a provider reply. Do not retry blindly. A DNS or connection failure after handoff also returns `outcome_unknown`. A malformed successful provider response rejects with an `internal` error; whether it is charged is settled later by Croche Cloud from the provider's own record. Croche Cloud bills the observed cost of a generation that completed normally or was cancelled by the app (including one whose response was malformed), and does not charge a provider-confirmed error. The balance the app sees is reconciled at the next check-in.

## Adapters

`Croche.open({..., adapters?: Adapter[]})` selects app-provided kinds. An omitted kind uses its host default. Duplicate or unknown kinds are refused with `invalid_configuration` before effects.

| SDK host | StateStore | BlobStore | ImageAdapter |
| --- | --- | --- | --- |
| Node.js | Built-in `LocalStateStore` (SQLite at `./.croche/state.db`), or supply one | Built-in `LocalBlobStore` (files under `./.croche/blobs/`), or supply one | Optional, supplied by the app |
| Serverless runtime (workerd) | Supply one, such as a SQLite Durable Object adapter | Supply one, such as an R2 adapter | Optional, supplied by the app |
| Swift on iOS | Built-in platform SQLite, or supply one | Built-in app-private files | Built-in OS image support, or supply one |
| Kotlin on Android | Built-in platform SQLite, or supply one | Built-in app-private files | Built-in OS image support, or supply one |
| React Native on iOS or Android | Built-in platform SQLite, or supply one | Built-in app-private files, or supply one | Built-in OS image support, or supply one |

On workerd, pass both stores to `Croche.open`, `Croche.wakeTimes` and `Croche.registerBackground`. A missing store gives `invalid_configuration` before StateStore access. On a Node deployment with ephemeral disk, supply durable stores explicitly.

Kotlin apps use the `dev.croche` SDK. The generated `dev.croche.ffi` bindings are unsupported and carry no compatibility promise.

A `StateStore` uses `kind: 'state'` and stores Agent State, crash flags, and the archive index. `commit` checks one key's version (null means absent) and applies the entire batch atomically. Empty batches and repeated keys are refused. Deleting an absent key succeeds. A committed result carries the guard key's resulting version. A conflict applies no writes. Do not retry or merge a conflicting batch in the store.

`StateStore.list(prefix, options)` returns key/value entries within the prefix at or above the inclusive `start` bound, even when `reverse` is set. Use ascending UTF-8 key order by default and descending order for `reverse`. Each page must fit the requested `limit`, up to 128 entries. Core refuses oversized or invalid pages.

A short page can still have a `nextCursor`. A page with a cursor must contain at least one entry. Use the opaque cursor with the same prefix, start and direction to continue strictly past the previous page. The range is exhausted when the cursor is absent.

Croche owns credential storage. Mobile uses Keychain or Keystore. Node and Workers store credentials in an encrypted slot in the selected StateStore, sealed with the server or development key supplied at open. A rotated key starts a new registration. A `secret` adapter is refused with `invalid_configuration`. Pass the same adapters to background registration as to open.

A `BlobStore` is required and holds raw object bytes. There is no fallback into `StateStore`. Sealed History uses BlobStore. Node exports `LocalBlobStore(dir)` and defaults to plain files under `./.croche/blobs/`. Swift and RN on Apple use the app's Application Support `croche/blobs/` directory. Kotlin and RN on Android use `noBackupFilesDir/croche-pal-v1/blobs/`. Workers and custom hosts without a default must pass a BlobStore in `adapters`, such as one backed by an R2 bucket, or open fails with `invalid_configuration`. Core owns key allocation, budgets and cleanup. Put replaces any bytes at the same key. Get returns null for a missing object, and deleting an absent key succeeds. List orders entries by UTF-8 key and returns an opaque cursor to resume the same prefix.

An `ImageAdapter` uses `kind: 'image'` and declares immutable supported media types and pixel limits. Its `info` describes the encoded media type and orientation-applied first frame, and `resize` uses that same geometry. Unknown alpha stays unknown. Work with owned encoded bytes, keep the result upright and honor cancellation. Resize must preserve alpha, stay within the limits and avoid upscaling. Core verifies the result independently. Optional operations return a typed unsupported result by default.

Image adapters are optional. iOS/Android provide the OS implementation automatically; an app image adapter overrides it. Node and Workers may register any implementation; our Node implementation is a separate optional package, using exactly this interface. No image adapter is bundled into the Node SDK. The optional `@h1r-ai/croche-image-node` package exports `createImageAdapter(): ImageAdapter`; register it with `Croche.open({adapters:[createImageAdapter()]})`. Missing/failed/timed-out derivation falls back to a fitting privacy-stripped original, otherwise id+alt plus viewErrors; it never refuses image tools at open/apply or fails a turn. App intake limits remain separate from model-reader limits. Without an image adapter, app inputs that exceed the intake budget or need orientation/size conversion refuse with `image_unsupported`; a model view that cannot fit the original keeps id+alt and reports `viewErrors` instead of sending an oversized image.

## History archive policy

The app-wide `Croche.open({archive: {maxBytes, notesMaxBytes}})` host option sets budgets separately for each agent instance. `maxBytes` bounds History and defaults to 8 MiB. `notesMaxBytes` bounds the shared archive for retired summary pieces and saved memory facts and defaults to 4 MiB. Both take integer bytes from 64 KiB to 1 GiB. Older archive records can be evicted to honor the budgets. Retired notes are read on demand.

`retentionBytes` sets the live stream log budget per instance. The default is 4 MiB, and the range is 2 MiB to 1 GiB, inclusive. Core removes the oldest eligible records when the log reaches its budget. `instanceMaxBytes` defaults to 32 MiB and sets the total budget for the user's named instances. It is also each instance's budget for finished turns still held in State before History seals them; a send past it gives `store_full`. It takes integer bytes up to 1 GiB. At `Croche.open`, the instance limit must be at least the sum of `retentionBytes`, `archive.maxBytes` and `archive.notesMaxBytes`, including for the main instance. Invalid sizes return `invalid_configuration`. All SDKs pass the options to Core. The options are app-wide host policy.

Physical limits stay fixed: 60 KiB per StateStore key and value, 256 KiB per stored message, and 2 MiB per log record.

The built-in stores also accept larger rows. If your own StateStore refuses them, a chat can list about 35 generated images. The next one is refused before its paid call with `attachment_storage_full`. In a chat, `clearHistory()` or releasing kept photos makes room. For images made with `croche.runTool`, `croche.deleteAttachment(id)` does.

History is bounded by bytes. `clearHistory()` takes no options and clears the whole conversation. Passing an option is `invalid_input`; a configuration that sets `history` is `invalid_configuration`.

Read archive size from the existing subscription snapshot's `state.archiveBytes`: committed logical record bytes, in the same unit as the archive byte budget. It excludes manifests, piece overhead, orphan pieces and other stores; it is not physical disk usage. A measured empty archive is zero; an external or unreadable archive that Core cannot measure is null. Archive-only changes publish a fresh snapshot to existing subscribers.
