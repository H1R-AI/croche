<!-- Generated Croche skill content. -->

# React Native

Requirements: React Native 0.76+ with New Architecture, iOS 15.1+ / Android API 26+.
Install both packages at the same exact version, preserving the app's package manager. With permission:

```sh
npm install @h1r-ai/croche-react-native@latest
npm install "@h1r-ai/croche@$(npm view @h1r-ai/croche-react-native@latest 'peerDependencies.@h1r-ai/croche')"
```

On the iOS build host, run `pod install` from the app's `ios` directory. No manual native SDK
build is required. Import `Croche` from the RN package. The SDK supplies storage: do not pass
Node `LocalStateStore`, `storage`, `secretStorage`, or a server key to the RN integration.

```ts
import { Croche } from '@h1r-ai/croche-react-native';

// developmentKey is provided by this app's debug-only build config, not automatic process.env.
if (__DEV__ && !developmentKey) throw new Error('Load the private debug-only app configuration.');
const croche = await Croche.open({
  projectKey: publicProjectKey,
  developmentKey: __DEV__ ? developmentKey : undefined,
  user: appUserId,
  language: userLocale,
  bundledConfig: {
    schema: 7,
    project: {defaults: {model: 'deepseek/deepseek-v4.1-flash'}, languages: {default: 'en', supported: ['en']}},
    agents: {helper: {instructions: 'You are a helpful guide. Be concise.'}},
  },
});
const agent = await croche.agent('helper');
const result = await agent.request({ id: messageId, input: [{ type: 'text', text: 'Hello!' }] });
// Check result.status and final message.status before displaying success.
// At app-session teardown: await croche.close();
```

The variables above are app inputs, not new SDK helpers. You obtain the public project key
from project setup. Use `croche projects create --platform react-native` for a new project
or `croche projects link --platform react-native --project PROJECT_ID` for an existing one.
Neither the CLI-created `.env` nor
`process.env.CROCHE_DEVELOPMENT_KEY` automatically populates a React Native app. Inspect the existing
build configuration and use the [dependency-free Development key recipe](rn-development-key.md):
a generated, ignored module plus a Babel Release swap, not a loader dependency.
The recipe includes the complete app script, Babel addition, npm hooks and artifact checks.

The guard above refuses a missing debug-build key without displaying it. Exclude the value **at build time**
from every Release artifact. The recipe's `--check` scans the built artifact, including Hermes bytecode;
`__DEV__` gating alone is not evidence that a bundled secret was removed. Its format guard expects
the CLI's `cdt_` plus 64 lowercase hex digits. Never commit a literal secret or embed the CLI
account credential. Release uses the normal production credential path (App Attest / Play Integrity,
or the unverified-install allowance when attestation is unavailable), not a missing-development-key error.
Do not launch Release against Cloud to prove stripping; inspect the artifact instead.

Pass the app user's BCP-47 locale explicitly and verify locale behavior on the target RN runtime. Use the core skill's messages/tools references for the shared project/agent surface.
Test a simulator or emulator first; real-device release verification is a separate step.

For release verification, set up App Attest and Play Integrity as in the
[iOS](ios.md#production-verification-app-attest) and
[Android](android.md#production-verification-play-integrity) guides, and pass
`cloudProjectNumber` to `Croche.open` and `registerBackground`. iOS ignores it, so one value
serves both platforms.
