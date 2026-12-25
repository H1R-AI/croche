<!-- Generated Croche skill content. -->

# App actions

A tool is a JSON manifest plus an app handler. Create it with `defineTool`, then
register the returned definition in `Croche.open({tools:[definition]})`. Tools do
not live in the config bundle or Cloud patch.

```ts
import { defineTool, ToolError, type Json } from '@h1r-ai/croche';

export function inventoryTool(load: (sku: string, signal: AbortSignal) => Promise<Json | undefined>) {
  const stock = { key: 'inventory_stock', summary: 'Find stock for one product', reads: true,
    positionals: [{ name: 'sku', type: 'string', required: true }] };
  return defineTool({
    manifestVersion: 1, name: 'inventory', summary: 'Look up product stock',
    commands: [stock],
  }, async (call, ctx) => {
    if (typeof call.args.sku !== 'string') throw new ToolError('A product SKU is required.');
    return (await load(call.args.sku, ctx.signal)) ?? 'no such product';
  });
}
```

- Command keys are unique across registered tools. For multiple commands, all but
  at most one also need a route `name`. Load the same manifest JSON on every SDK.
- What a handler returns decides whether the agent replies after it. Return nothing (`undefined`,
  no return, or `null`) when the agent needs nothing back, as for most saves and changes: when every
  command in a model response returns nothing and the agent wrote text beside them, that text is the
  reply, with no further model call. Return content whenever the agent needs it, including “not
  found” (`return order ?? 'no such order'`): any other JSON (`false`, `0`, `''`, `[]`, `{}` included)
  or a `toolResult`. Content, a `ToolError` or a failure lets the agent answer after the result.
- Set `reads: true` on a command that changes nothing; Core leaves it out of the action record.
- Select registered tools in `agent(id, {tools:[...]})`. Entries are names or
  `{tool, commands?, bind?, guide?}`. Omitted/null/`'all'` selects all; `[]` none.
- A registration may be `{tool:definition, bind:{tenant}}`. An agent's bind
  replaces it as a whole, without merging. Bound arguments are hidden from the
  model; the handler still enforces authorization from the app's trusted session.
- Forward `ctx.signal` to cancellable backend operations. Use `ctx.causedBy` plus
  app transaction/idempotency rules to prevent duplicate business effects.
- Return ordinary JSON, or use `toolResult(...)` for branded text/image content.
  A plain object with `json` or `content` members is still ordinary JSON.
- `ToolError` sends its message to the model verbatim. Other throws produce a
  fixed tool failure; never put credentials/private diagnostics in a `ToolError`.
- Consent is app logic. Only execute a purchase/deletion after the real user's
  approval; a tool description or a model's argument cannot grant permission.
- `setTools(list)` takes effect from the next turn and may select from all
  registered tools. `resetTools()` restores the scope used at agent open.

Croche's built-in tools need no handler: `tools.webSearch` ([web-search.md](web-search.md)) and
`tools.image` ([images-and-decisions.md](images-and-decisions.md)). `croche.runTool(key, args, {id})`
calls `image.generate`, `web.search`, or `web.open_reference` directly from app code. App-defined tools
run through the agent. Core keeps only the last finished call. Reuse its ID with the same command,
arguments, and reference images to replay the result without buying again. Changing those inputs
with that ID returns `idempotency_conflict`. Reusing an older ID starts a new purchase.

Verify one successful action and one denied action against authoritative app
state. Never infer that a business mutation succeeded from the assistant's words.

## Request structured output

App commands usually do not run when the same request asks for a JSON schema.
If you need JSON about an action, make a normal request first and build the JSON
in app code from the handler's recorded result. If the handler fails or no
successful result is recorded, report that outcome even if the assistant says
the action succeeded.

This example uses an app-owned store. Implement `createOnce` so creating the
todo and recording its ID under the input ID happen in the same transaction.
Register `todoTool(store)` at open and select it for the agent. Use a dedicated
action input with an app-generated ID.

```ts
import { defineTool, ToolError, type Agent } from '@h1r-ai/croche';

type TodoReceipt = { id: string };
type TodoStore = {
  createOnce(inputId: string, title: string, signal: AbortSignal): Promise<TodoReceipt>;
  receipt(inputId: string): Promise<TodoReceipt | undefined>;
};

export function todoTool(store: TodoStore) {
  return defineTool({
    manifestVersion: 1, name: 'todo', summary: 'Create a todo',
    commands: [{
      key: 'todo_add', name: 'add', summary: 'Create one todo by title',
      positionals: [{name: 'title', type: 'string', required: true}],
    }],
  }, async ({args}, ctx) => {
    const [inputId] = ctx.causedBy;
    if (!inputId || ctx.causedBy.length !== 1 || typeof args.title !== 'string') {
      throw new ToolError('A todo needs one action input and a title.');
    }
    return store.createOnce(inputId, args.title, ctx.signal);
  });
}

export async function createTodoJson(agent: Agent, store: TodoStore, inputId: string, title: string) {
  await agent.request({id: inputId, input: [{type: 'text', text: `Create a todo titled ${title}`}]}, {wait: 'idle'});
  const receipt = await store.receipt(inputId);
  if (!receipt) throw new Error('No successful todo action was recorded.');
  return JSON.stringify({id: receipt.id});
}
```

A command can commit before the agent finishes its reply. If the request fails
or is interrupted, check the store for the same input ID before trying the
action again.

If the model needs to write the JSON, send a separate structured request with
the recorded receipt in its input. First disable the action with
`await agent.setTools([])`. This changes the whole agent from the next turn, so
serialize other requests to that agent until you restore its prior scope in
`finally`. Use `resetTools()` when the prior scope is the one set at agent open.
Keep the handler idempotent. A schema checks the ID's type, so compare its value
with the stored receipt before using the output.

For a request that only needs structured output, pass `responseFormat` to
`send` or `request`. This example checks the returned JSON before use:

```ts
import type { Agent } from '@h1r-ai/croche';

export async function classify(agent: Agent, text: string): Promise<string[]> {
  const result = await agent.request(text, {responseFormat: {
    type: 'json_schema', json_schema: {
      name: 'classification', strict: true,
      schema: {type: 'object', properties: {label: {type: 'string'}},
        required: ['label'], additionalProperties: false},
    },
  }});
  if (result.error) throw new Error(`${result.error.code}: ${result.error.message}`);
  const replies = result.messages.filter(message => message.inReplyTo.includes(result.id));
  if (result.status !== 'answered' || result.gap || replies.length === 0)
    throw new Error('No complete structured result');
  return replies.map(reply => {
    if (reply.status !== 'completed') throw new Error('Structured reply failed');
    const value = JSON.parse(reply.text);
    if (!value || typeof value.label !== 'string') throw new Error('Invalid classification');
    return value.label;
  });
}
```

A requested schema is not proof of success: handle refusals, failed/empty replies and invalid
JSON. Choose a model/provider that supports the requested response format. Never execute
business effects solely because a response is valid JSON.
