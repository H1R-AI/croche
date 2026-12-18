<!-- Generated Croche skill content. -->

# Upgrade an app from Croche 0.7 to 0.8

Read this guide before approving the SDK upgrade. The 0.7.2 CLI still works. An
existing app needs no new key, plugin install, or config step for the upgrade.
Keep the app's ability to fix forward. Once 0.8 writes the store, 0.7 refuses it
with `store_too_new`. Preserve the user's store and fix forward on 0.8.

## App code and cost display

- Kotlin `RuntimeEvent.Turn.cost` is now `Double?`. Handle `null` as unavailable
  and keep it out of known spend totals. Node, Workers, React Native, and Swift
  retain their public API shapes.
- With SDK 0.8, public `cost` on `turn` and `tool` events and `decide()` and
  `runTool()` results is in credits. Relabel the UI and convert app-owned
  thresholds once at the migration rate of 1,500 credits per USD. A 0.7 runtime
  still emits its legacy `turn.cost` after the account switches. Do not show it
  as credits. Upgrade to 0.8 to read credit amounts, or check the charge in Studio.
  Historical costs without a credit amount read
  `costStatus: 'unknown'` and `cost: null`. Recorded no-charge zeroes still read
  `none` and `0`. For new operations, a numeric `cost` can coexist with an unknown
  cost status. Read `cost` for the amount and display `null` as unavailable.
- In 0.8, `croche.allowance.set(limit)` takes credits per UTC day. For example,
  `allowance.set(7500)` sets a daily limit of 7,500 credits. A 0.7 binary still
  interprets that parameter in its legacy unit. Stored app-set limits convert
  when the app upgrades. The limit accepts at most six decimal places. Excess
  precision gives `invalid_input`. A stored limit with seven or more decimal
  places refuses paid calls until the app calls `allowance.set` with a valid
  limit. Spend counted earlier that UTC day does not carry over to the first
  credit day. The first paid call may need sync.
- In debugger `runtime.state`, use `reportedCredits` and `estimatedCredits` in
  place of `reportedUsd` and `estimatedUsd`. In host usage events, read `cost`
  in place of `costUsd`. The new fields carry credits and can be `null` when a
  credit count is unavailable. `estimatedCalls` is unchanged. The inspected
  budget’s `unreportedCost` also reports credits and can be `null`.

## Studio limits and configuration

- New credit projects default to a 100,000-credit monthly budget, a 5,000-credit
  daily allowance per user, and a 200,000-credit per-user maximum. These are
  credit-project defaults. At the switch, Cloud maps the legacy standard
  project budget and per-user maximum to their new defaults. Other stored
  amounts convert once at 1,500 credits per USD, rounded up to 0.1 credit.
  Zero stays zero. The stored per-user allowance converts and stays capped
  by its maximum. Verify the resulting values in Studio. Leave at least 10 credits of
  project budget when a new production key is needed. For unverified access,
  also leave at least 15 credits in its separate monthly limit.
- Writes using `_usd` budget or allowance fields on a credit project
  return HTTP 400. Write credit values using the current Studio API contract.
  Fields marked `_micro` hold integer micro-credits.
- `routing.providers` no longer influences routing, including for 0.7 apps.
  Remove it to silence the CLI warning. Use listed model IDs in defaults,
  agents, fallbacks, and decision model slots.
- Retired settings such as `memoryRecall` and `timeContext` are ignored with a
  warning. Remove those settings from bundles and patches.
- `maxIterations: N` allows up to N−1 tool rounds and one tool-free answer. Check
  the limit on tool-heavy flows. A paid call rounds up to a tenth of a credit,
  and `web.search` needs a 30-credit hold before it runs.
- Leave `serviceTier` absent for standard. An explicit tier stops 0.7
  installations from receiving subsequent project patches. Verify model support
  and coordinate tier rollout with those installations.

Run a stored-conversation reopen, a metered reply, a low-credit refusal, and a
tool-heavy turn before rolling out. Verify each charge or refusal in Studio Logs.
