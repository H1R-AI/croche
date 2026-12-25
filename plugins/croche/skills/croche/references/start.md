<!-- Generated Croche skill content. -->

# Build an app with Croche

To start, send your coding agent this one line:

```text
https://github.com/H1R-AI/croche make a chat app with this
```

## For the agent

Build the app the person asked for. Use their existing app when there is one. In an empty folder, a chat app means a small Node backend and a browser page with a text field, Send and a reply. Use this page to build and verify that first reply before opening other references or adding features. Run the commands yourself, whether the person is using a coding agent on the web or in a terminal. Ask for human action only when you reach a step that requires it. Use the person’s language in your messages and in the app. Ask for one action in one short sentence, with the actual link or setting they need. Wait for it, then continue.

### 1. Prepare the workspace

Check network access before setup. If commands are blocked in ChatGPT on the web,
ask the person to turn on **Settings > Data controls > Work network access >
Allow public internet access**. This gives commands access to the public internet.
The change takes effect after the current run finishes. A managed workspace may
need an administrator to allow it.

In environments with host allowlists, check the hosts you need together. Use
`github.com` and `raw.githubusercontent.com` for this guide, `registry.npmjs.org`
for packages, `api.croche.ai` for Croche, and `docs.croche.ai` if you need a reference. Include
the model-call address from [Outbound network access](app-api.md#outbound-network-access). Ask for
all missing hosts in one short sentence. The person opens Studio in their own browser.

For a Node app, use Node 22.13 or later. If `HTTPS_PROXY` is set, use Node 22.21+
on the 22.x line or Node 24.5+. Set `NODE_USE_ENV_PROXY=1` for sign-in, all
subsequent Croche CLI commands, and the Node app process, including the preview.

Keep a working install and its configured Cloud. For a new public app, install the
matching stable CLI and SDK. In an empty folder create `package.json` first.

```sh
npm install @h1r-ai/croche@latest @h1r-ai/croche-cli@latest
npx --no-install croche --version
npm ls @h1r-ai/croche @h1r-ai/croche-cli
```

Use `npx --no-install croche` from that folder in the steps below.

### 2. Sign in when needed

Check `npx --no-install croche auth status --json` privately. If you are running in Croche Code and have `croche_setup`, use it for sign-in, project and key setup. Continue with the public key and the private environment-file path it returns.

If `get_cli_login_code` is available, follow that tool's CLI version and Cloud instructions. Use the challenge printed by your own current `croche login --connector` command. Run the returned command in the same session within two minutes. Keep the connector code out of messages and files.

Otherwise, start device sign-in from your workspace with a 20-second command timeout. On Linux, for example:

```sh
timeout 20s npx --no-install croche login --device
```

Read the link and human approval code as soon as they appear. If your terminal returns output only when the process exits, the timeout gives it back without waiting. Exit 124 after the code appears is expected. Add the displayed code to the CLI’s Studio approval link as the `code` query parameter. Show the person that link and ask them in one sentence to approve. In the same turn, run `npx --no-install croche login --device --resume` with the same home and environment. It waits silently and ends when they approve; run it again if a command timeout stops it. If you cannot wait, say in one sentence that you need their reply after they approve. If Studio asks for another step, pass it on in one sentence. Recheck sign-in before going on. If you are not signed in and the CLI says the code expired or is no longer usable, start a new sign-in.

When there is no keychain, the CLI stores the login in a private file. Keep that workspace home private. Never ask the person to send you a password, email verification code, account key or development key.

### 3. Set up the project and build

Run `npx --no-install croche projects create --name "My chat app" --json` for a new app, or `npx --no-install croche projects link --project PROJECT_ID --json` for the existing project. Capture the JSON privately. Use `data.project.public_key` in your server config and load the file at `data.dotenv_file` with Node's `--env-file`. The file contains `CROCHE_DEVELOPMENT_KEY`; keep it and `.croche/` out of Git and browser bundles. If sign-in lacks development-key access, ask the person to enable it only when that blocks setup.

Put this in the Node backend. Replace the public key placeholder with the value from setup. Set the app language to the person’s language, for example `ko` or `en`. Open once per user; close it when the server shuts down. Use a fixed local user only for the private preview. In `instructions`, state only what this app can do.

```js
import { randomUUID } from 'node:crypto';
import { Croche } from '@h1r-ai/croche';

const language = 'ko'; // Set this to the person’s language.
const croche = await Croche.open({
  projectKey: '<public project key>',
  developmentKey: process.env.CROCHE_DEVELOPMENT_KEY,
  user: 'local-demo-user',
  bundledConfig: {
    schema: 7,
    project: {
      defaults: { model: 'deepseek/deepseek-v4.1-flash' },
      languages: { default: language, supported: [language] },
    },
    agents: { helper: { instructions: 'Answer the user in plain language. You can only chat in this app: you cannot search the web, open links or files, or act elsewhere.' } },
  },
});
const agent = await croche.agent('helper');

async function reply(text) {
  const result = await agent.request({
    id: randomUUID(),
    input: [{ type: 'text', text }],
  });
  // Text shown beside a memory save can be the whole answer. It is linked to no request.
  const answer = result.messages.findLast(m => m.inReplyTo.includes(result.id))
    ?? result.messages.findLast(m => m.status === 'completed' && !m.inReplyTo.length);
  if (result.status !== 'answered' || result.gap || !answer?.text?.trim()) {
    throw new Error(result.error?.message ?? `No complete reply (${result.status}).`);
  }
  return answer.text;
}
```

For a web chat, send a same-origin POST from the browser to a Node handler that
calls `reply`. Return the reply as JSON and render its text. With a development
key, listen on `127.0.0.1` only, for example `server.listen(3000, '127.0.0.1')`,
or use the tool's private preview. A terminal app can call `reply` directly and
close Croche when it finishes.

The same agent instance keeps the conversation across requests. If the app
needs separate conversations, use `await croche.agent('helper', { instance: { id: chatId } })`
with a stable ID per conversation and use that agent for its requests. If the
app needs streaming, call `agent.subscribe({ initialMessages: 0, onEvent })`
before sending the request. Forward `message.delta` text by message ID, use
`request`'s checked result for completion, and close the subscription with
`subscription.close()`. After the person stops their own reply, end the loading state without showing an error.

### 4. Check one real reply

Start the app with the private env file, for example `node --env-file=.env app.mjs`.
Send “Hello, what can you do?” through the app yourself. For web, wait until the
nonempty model reply is visible. Capture the screenshot while that reply is
still on screen, then check that the capture shows both the question and reply.
If the tool has a private preview the person can open, leave it running and
verify the link. A cloud container’s loopback link is only for your own test.
Without a reachable preview, show the real reply and its screenshot when
possible, hand over the finished code, and give one line on how to run it.
Say what blocked the check if no real reply completed. List the pages you opened.

Open only the references you need: [platform setup](https://docs.croche.ai/start/quickstart.md), [CLI errors](https://docs.croche.ai/develop/cli.md), or [production Node server](https://docs.croche.ai/backend/server.md).
