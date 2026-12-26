**Coding agents: [build and verify the first Croche reply](plugins/croche/skills/croche/references/start.md) before opening other guides.**

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/croche-logo-dark.svg">
    <img src="assets/croche-logo.svg" alt="Croche" width="320">
  </picture>
  <p><strong>AI agents that stream replies, remember conversations, and call your app’s tools.</strong></p>
  <p>
    <a href="https://www.npmjs.com/package/@h1r-ai/croche"><img src="https://img.shields.io/npm/v/%40h1r-ai%2Fcroche?style=flat-square&amp;color=6c3fc4" alt="npm version: @h1r-ai/croche"></a>
    <a href="docs/SDK-LICENSE.md"><img src="https://img.shields.io/badge/SDK_license-Croche_(beta)-6c3fc4?style=flat-square" alt="Croche SDK License (beta)"></a>
    <a href="https://docs.croche.ai"><img src="https://img.shields.io/badge/docs-online-6c3fc4?style=flat-square" alt="Online documentation"></a>
  </p>
  <p>
    <a href="https://croche.ai">Website</a> ·
    <a href="https://docs.croche.ai">Docs</a> ·
    <a href="https://studio.croche.ai">Studio</a> ·
    <a href="https://croche.ai/hackathon">Hackathon</a>
  </p>
</div>

**Early Access:** Croche is in Early Access. Studio and the Cloud are open to
invited developers; [request access](https://croche.ai/en#waitlist)
([Korean](https://croche.ai/#waitlist)).

This is Croche’s developer home and coding-agent marketplace. Croche 0.8.3 supports
TypeScript web backends, React Native, Swift and Kotlin/Android.

**Upgrading from 0.7?** Croche 0.8 reports costs in credits. Update cost labels
and pass per-user allowances in credits. Limits already stored by your app carry
over automatically. See [Upgrading from 0.7](CHANGELOG.md#upgrading-from-07).

## Start with one line

Send this to your coding agent, for example Claude Code or Codex. It installs
what it needs, builds the app and shows you a link to approve the sign-in.

```text
https://github.com/H1R-AI/croche make a chat app with this
```

## Install in 3 steps

1. **Install the plugin for your coding agent.**

   ```sh
   # Claude Code
   claude plugin marketplace add H1R-AI/croche
   claude plugin install croche@croche

   # Codex
   codex plugin marketplace add H1R-AI/croche
   codex plugin add croche@croche
   ```

   Claude Code installs to user scope by default. To install for the current app
   project instead, run `claude plugin install croche@croche --scope project` in
   that project’s directory. Codex’s verified `plugin add` command has no scope
   flag; use the project skill-copy option below for project-only guidance.

   Without plugins, copy all five folders from [the skills directory](plugins/croche/skills/)
   into your project’s `.claude/skills/` or `.agents/skills/`.

2. **Install your platform’s SDK and the CLI, then sign in.** Use Node 22.13 or later
   for the CLI, the Node SDK and these examples. Choose the SDK for your app:

   ```sh
   npm install @h1r-ai/croche@0.8.3
   # React Native apps install both:
   npm install @h1r-ai/croche@0.8.3 @h1r-ai/croche-react-native@0.8.3
   npm install --global @h1r-ai/croche-cli@0.8.3
   ```

   Without a global CLI install, run
   `npx --package @h1r-ai/croche-cli@0.8.3 croche <command>` instead. For example,
   the user can run `npx --package @h1r-ai/croche-cli@0.8.3 croche login`.
   In Windows PowerShell, run this once, then use plain `croche` and `npx`:

   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```

   Native Swift: choose **Up to Next Minor Version** from **0.8.3** in Xcode,
   or add this dependency in `Package.swift`:

   ```swift
   .package(url: "https://github.com/H1R-AI/croche-swift", .upToNextMinor(from: "0.8.3"))
   ```

   Native Kotlin: add the Maven repository to the existing
   `dependencyResolutionManagement` block in `settings.gradle.kts`, then add the
   library in `app/build.gradle.kts`:

   ```kotlin
   // settings.gradle.kts
   dependencyResolutionManagement {
       repositories {
           google()
           mavenCentral()
           maven { url = uri("https://maven.croche.ai") }
       }
   }
   // app/build.gradle.kts
   dependencies {
       implementation("ai.croche:croche-android:0.8.3")
   }
   ```

   Enable AndroidX in the project's `gradle.properties`:

   ```properties
   android.useAndroidX=true
   ```

   Commit your project’s lockfiles to pin the resolved dependencies.

   With an invite, sign in to [Studio](https://studio.croche.ai) and create a
   project or select one you already have. Run `croche login` in your terminal and
   follow the prompts. If you use an account key, enter it at the hidden prompt.
   Keep keys out of chat. Set `CROCHE_ACCOUNT_KEY` for automation that uses an
   account key. For React Native on iOS, also run
   `cd ios && pod install`.

3. **Ask your coding agent to build the feature.** For example: “Add a Croche agent
   that can read and update the user’s tasks.” The plugin guides project setup,
   tool handlers, a development key, and a first live check. Keep secrets out of Git and
   development keys out of release builds.

## Croche Code (beta)

[Croche Code](https://github.com/H1R-AI/croche-code) is a terminal coding agent built on Pi.

```sh
curl -fsSL https://github.com/H1R-AI/croche-code/releases/latest/download/install.sh | sh
```

**Permissions.** Croche Code has no built-in sandbox and does not ask before it edits files or runs commands. It runs with the permissions of the user who started it, so it can reach your files, credentials and network. If you need stronger limits, run it in a container or a virtual machine.

## What’s in this repo

| Path | Contents |
| --- | --- |
| [plugins/](plugins/) | Claude Code and Codex marketplace, skills, SDK and CLI references |
| [examples/](examples/) | [To-do CLI](examples/todo-cli/), [Node web chat](examples/web-chat/) and [React Native chat](examples/react-native-chat/) |
| [docs/](docs/) | Platform guides pointing to the release’s bundled references |
| [Issues](https://github.com/H1R-AI/croche/issues) | Bugs, questions, developer experience, cost/quality, and feature requests |

Read the bundled [platform guides](plugins/croche/skills/croche-platforms/SKILL.md),
[CLI reference](plugins/croche/skills/croche-cli/SKILL.md), or
[release notes](CHANGELOG.md). These docs ship with the plugin.

## Get help

[Open an issue](https://github.com/H1R-AI/croche/issues/new/choose) and choose the
matching [template](.github/ISSUE_TEMPLATE/). Include your SDK version, platform,
and reproduction steps; never post credentials or other users’ data.

Report security issues privately to [security@h1r.ai](mailto:security@h1r.ai),
or use GitHub’s private vulnerability reporting. See [SECURITY.md](SECURITY.md).
