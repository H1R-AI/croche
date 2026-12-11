<!-- Generated Croche skill content. -->

# iOS · Swift project API

Use this guide for the native **0.8** App API: `Croche.open` → `agent()` → `request()`.
Verify Xcode integration,
simulator first turn and release credential exclusion; package publication is not proof of those checks.

## Install the Swift package

Requires iOS 15+ and a Swift 6-capable Xcode. Pin an exact published 0.8 release of
`https://github.com/H1R-AI/croche-swift` in Xcode, add its **CrocheRuntime** product to the
app target, and import `CrocheRuntime`. A Swift package can also use a downloaded
copy of that package by path, for example:

```swift
.package(path: "../supplied-bundle/swift/CrocheRuntime")
// In the app target's dependencies:
.product(name: "CrocheRuntime", package: "CrocheRuntime")
```

The package, directory and product are `CrocheRuntime`; adjust only the path. Keep the complete prebuilt package and its binary together; a source-only
checkout is not a substitute. Do not require the app developer to build Rust. If the distribution
is absent or does not resolve, report that blocker instead of installing an older release.
Preserve the app's existing dependencies.

## One human step; the agent sets up the project

The coding agent installs the CLI with permission. The human signs up at
the Studio that `croche auth whoami --json` names (`studio_url`, or `error.details.studio_url` before login), approves the project in Studio, and
runs **`croche login`** privately. Never ask for a key in chat or run login for them. Reuse a
confirmed login. After the human says done, re-check authentication and the private key file,
then continue setup and the first authorized live turn in the same turn. Capture CLI JSON
privately; emit only success/IDs/file paths, never raw output, prefixes or any part of a key.
For key checks, presence/length only. The agent creates/reuses the project and obtains its **public** project key:

```sh
croche auth whoami --json
croche projects create --name "My app" --json
```

Do not request a public project key or SDK development key from the user. The account key
is only for CLI authentication; it never goes in the app.

## Keep the development key in a private, Debug-only configuration

The CLI can write its `CROCHE_DEVELOPMENT_KEY` assignment directly to an `.xcconfig` file; Xcode does
not load the CLI's default `.env`. The agent creates the `Config` directory first, verifies the
file is not tracked by Git, and runs:

Use the command with an authorized account-key login. With a browser or
device-code login, the user creates the key in Studio and saves it into the
private file for this platform.

```sh
croche development-keys create --project PROJECT_ID --dotenv-file Config/Croche.Debug.xcconfig --json
```

Use the project ID returned above. The CLI prints metadata only and adds the destination to
`.gitignore`; verify the ignore rule and owner-only file permissions without reading or printing
the key. Never use secret-print output or force-overwrite an existing key without consent.

Wire this up in the app's existing Xcode project:

1. Use `Config/Croche.Debug.xcconfig` only as the **Debug** base configuration, or include it
   from the existing Debug-only `.xcconfig`. Preserve existing settings. Do not include it in
   Release or any distribution configuration.
2. Set Debug's **Info.plist File** (`INFOPLIST_FILE`) to a Debug-specific plist preserving the
   app's required entries. Add the following entry inside its `<dict>`. Keep build-setting
   expansion enabled. Release keeps a separate plist **without this entry**.

   ```xml
   <key>CROCHE_DEVELOPMENT_KEY</key>
   <string>$(CROCHE_DEVELOPMENT_KEY)</string>
   ```

3. Keep the private `.xcconfig` outside target resource membership / Copy Bundle Resources.
   Do not copy that file, `.env`, or the CLI credential file into any app bundle. The expanded
   key is permitted only in a local Debug app, never in a Release app/archive.
4. Ensure `DEBUG` is defined only for Debug. Read the plist value only inside `#if DEBUG`.
   Do not rely on a runtime flag to remove a secret already included in a release artifact.

See Apple's [build configuration files](https://developer.apple.com/documentation/xcode/adding-a-build-configuration-file-to-your-project)
and [build settings](https://developer.apple.com/documentation/xcode/build-settings-reference).
Do not log expanded build settings or a Debug plist: those can expose the key.

## First completed reply

Replace `projectKey` with the public key obtained by the agent and `userID` with the app's
stable user ID. Pass the schema-7 `bundledConfig` loaded by the app, and an `agentID`
that it declares. Call this async function from your app; display its returned reply in the UI.
This one-shot check closes its project; a real app keeps one project open for the user session.

```swift
import Foundation
import CrocheRuntime

func firstCrocheReply(projectKey: String, userID: String, bundledConfig: JSON, agentID: String) async throws -> String {
    let developmentKey: String?
    #if DEBUG
    guard let value = Bundle.main.object(forInfoDictionaryKey: "CROCHE_DEVELOPMENT_KEY") as? String,
          !value.isEmpty, !value.contains("$(") else {
        throw NSError(domain: "CrocheSetup", code: 1,
                      userInfo: [NSLocalizedDescriptionKey: "Development key is not loaded."])
    }
    developmentKey = value
    #else
    developmentKey = nil
    #endif

    let croche = try await Croche.open(OpenOptions(
        projectKey: projectKey,
        bundledConfig: bundledConfig,
        user: userID,
        developmentKey: developmentKey
    ))
    do {
        let agent = try await croche.agent(agentID)
        let result = try await agent.request(SendInput(id: UUID().uuidString, input: [.text("Hello!")]))
        let text = result.messages.filter { $0.status == .completed }
            .map(\.text).joined(separator: "\n")
        guard result.status == .answered, !text.isEmpty else {
            throw NSError(domain: "CrocheFirstTurn", code: 2,
                          userInfo: [NSLocalizedDescriptionKey: "No completed reply; inspect the result status."])
        }
        try await croche.close()
        return text
    } catch {
        try? await croche.close()
        throw error
    }
}
```

The SDK supplies app-private storage on iOS; do not pass a Node storage adapter. A `send`
receipt alone is not a completed reply. For new messages use new IDs; preserve the ID and
payload when retrying the same input. Respect the app's usage authorization before a paid turn.

## Options and configuration

| Option | App-visible meaning |
| --- | --- |
| `projectKey` | Public project key returned by CLI project creation |
| `bundledConfig` | Schema-7 bundle declaring agent IDs; choose `project.defaults.model` explicitly |
| `user` | Stable app user ID; do not mix different users in one open project |
| `developmentKey` | The development key, loaded only in Debug; `nil` in Release |
| `language` | User's BCP-47 language; defaults to the device locale when omitted |

`language` selects the supported wording in `bundledConfig.project.languages` and
`agents.<id>.languages`; the authored default must be in the supported set. It does not force
the model's reply language. See [config and language](https://docs.croche.ai/concepts/config.md).

The Cloud supplies a patch over the schema-7 bundle; it does not replace the app's entire
bundle. Development-key installs follow development drafts. Reopen the agent after synchronization
and verify the applied config. Register tools in app code, not config.
Choose a model using [Models](https://docs.croche.ai/models.md).

## Production verification (App Attest)

A release install proves it is your app with Apple App Attest when it first registers with
Croche Cloud. The SDK does this itself; there is no attestation code to write.

1. In Xcode, add the **App Attest** capability to the app target. It adds the
   `com.apple.developer.devicecheck.appattest-environment` entitlement with the value
   `development`. The app needs an App ID registered in your Apple developer account.
2. In Studio, open **Manage → App verification**, choose **Configure iOS**, tick
   **iOS: App Attest**, then fill in:
   - **Team ID**: the 10-character App ID prefix from your Apple developer account.
   - **Bundle ID**: the app's `CFBundleIdentifier`.
   - **Accept the App Attest development environment**: on only for builds run from Xcode.
     TestFlight and App Store builds always use the production environment, whatever the
     entitlement says, so leave it off for them.
3. Save with **Save attestation settings**.

What to expect:
- App Attest needs a real iPhone or iPad on iOS 14 or later. A simulator or a Mac cannot attest.
  Such an install registers as `unverified` while the project allows unverified installs, and is
  refused with `attestation_required` once you choose **Require platform proof**. On the device,
  `lastAttestation` reads `attestation_unavailable`.
- Attest from the app itself, not from an app extension.
- `croche.verification()` reads `attested`, with `lastAttestation` `nil`, after an install
  registers with an accepted proof.
- `attestation_failed` means App Attest returned an error on the device; the detail carries
  Apple's error. A proof Cloud rejects (wrong Team ID or Bundle ID, or
  a development build while the development environment is not accepted) reads `unverified`;
  Studio lists the reason under **Recent iOS proof failures** on **Manage → App verification**.
  Once you choose **Require platform proof**, a rejected proof is refused with
  `attestation_rejected`, and a proof the project has no iOS settings to check is refused with
  `attestation_unverifiable`. Development-key and server-key installs are not affected.
- An install attests only when it registers. One that registered without proof stays
  `unverified` until its app data is erased.

## Verify before shipping

- Verify the resolved CrocheRuntime version, build Debug and run on the
  selected simulator. Confirm a nonempty,
  completed reply; report the real error if it fails. In Studio, inspect **Monitoring → Logs**
  with the development filter. Never paste credentials or private app data into the report.
- Inspect a clean Release archive without printing secrets: no development key in the binary/plist,
  no private `.xcconfig`/`.env` bundled, no CLI credential. Git-ignore alone is not enough.
- Production uses [App Attest](#production-verification-app-attest), set up under
  **Manage → App verification**, not a shipped development key. A simulator run does not prove
  real-device production verification.
