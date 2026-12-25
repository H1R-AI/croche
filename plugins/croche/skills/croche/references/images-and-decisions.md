<!-- Generated Croche skill content. -->

# Image generation and decision agents

Both are built into Croche and billed in credits. Register the built-in tools and use your
Croche app credentials. Full guides: [Image generation](https://docs.croche.ai/guides/images/)
and [Decision agents](https://docs.croche.ai/concepts/decisions/).

## Image generation

Add Croche's built-in image tool to the app's existing `tools` list at open. `tools` replaces the
whole registration, so keep the app's own handlers in it:

```ts
import { Croche, tools, type OpenOptions } from '@h1r-ai/croche';

export async function openWithImages(options: OpenOptions) {
  return Croche.open({ ...options, tools: [...(options.tools ?? []), tools.image] });
}
```

Swift and Kotlin use `CrocheTools.image`. To fix the model or size, register
`{ tool: tools.image, bind: { model, size } }` instead. Bound arguments are hidden from the
model. Without a bound `model`, Croche uses its default image model. Take model IDs and their
`size` values from the guide's table; a `size` the model doesn't offer is refused before
anything is bought.

### Image prices

Image output prices in credits per generated image:

| Model ID | `small` (1K) | `medium` (2K) |
| --- | ---: | ---: |
| `google/gemini-3.1-flash-image` | 110 | 165 |
| `google/gemini-nano-banana-2.1` | 75 | 100 |
| `bytedance-seed/seedream-5-0-flash` | 30 | 30 |
| `bytedance-seed/seedream-5-5` | 35 | 60 |
| `google/gemini-3-pro-image` | 220 | 220 |
| `black-forest-labs/flux-3-image-klein` | 15 | 25 |
| `tencent/hy-image-v3.5-preview` | 40 | 40 |

For `google/gemini-3.1-flash-lite-image` and `google/gemini-2.5-flash-image`,
omit `size`. They charge **47,925 credits per million image output tokens**,
without a fixed price per image. A 1K image using about 1,120 output tokens
works out to about 54 credits, before text charges.

The table gives image output prices. Input and other priced tokens can add to
the total. Seedream 5.5 adds 15 credits per reference image. For example, a
1K Gemini 3.1 Flash Image call with a short prompt cost 110.1 credits.
Check the call's `cost` in credits and treat `null` as unavailable.

**From an app button**, call `runTool` with the command key `image.generate` and an ID:

```ts
import type { Croche } from '@h1r-ai/croche';

export async function generatePoster(croche: Croche, orderId: string, prompt: string) {
  const result = await croche.runTool('image.generate', { prompt, aspect: '3:4' }, { id: `poster-${orderId}` });
  if (result.status !== 'ok') throw new Error(`Image generation ended ${result.status}`);
  const [image] = result.attachments;
  const { mediaType, data } = await croche.attachment(image.id); // data is base64
  return { mediaType, data, cost: result.cost };
}
```

- `runTool` keeps only the last call. The same ID with the same arguments returns that stored
  image with no new charge, also after a restart. An older ID generates and charges a new image.
  The last ID with different arguments is `idempotency_conflict`.
- A failure during generation returns `status: 'failed'` with its code and any charged cost.
  `status: 'lost'` with `outcome_unknown` means the outcome couldn't be confirmed: check before
  calling again with a new ID.
- Generation takes a few seconds to about twenty. Keep it off the request path or show progress.

**Reference images.** Pass up to four images the app holds, such as its own character cards, in
`references` to keep a character's look across scenes. The model uses them in order:

```ts
import type { Croche } from '@h1r-ai/croche';

export async function drawScene(croche: Croche, sceneId: string, prompt: string, cards: string[]) {
  const references = cards.map(data => ({ type: 'image' as const, mediaType: 'image/webp', data }));
  return croche.runTool('image.generate', { prompt, aspect: '3:4' }, { id: `scene-${sceneId}`, references });
}
```

- Each reference is base64 `data` (PNG, JPEG, WebP or GIF), at most 3 MiB, and at most 6 MiB
  together. A `uri` reference, a fifth reference or any other command is refused with
  `invalid_input` before anything is bought.
- References count in the ID's identity: the same ID with other, reordered or no references is
  `idempotency_conflict`. After `interrupted` or `outcome_unknown`, call again with a new ID.
- References are used for that call. Applicable charges depend on the model;
  Croche does not store them. Send only images the app may share.
- Every offered model accepts references. Gemini 2.5 Flash Image accepts at most three.
- Swift: `runTool(_:args:id:references:)`. Kotlin: `runTool(name, args, id, references)`. Each takes
  `ImageInput`s made from bytes, in order; a URI `ImageInput` is refused with `invalid_input`.

**From the agent**, the image arrives on the `tool` event. When `status` is `completed`,
`outputs.attachments` lists the image IDs, and `cost` is that call's charge. Call this handler from
the app's existing `onEvent`: a second `agent.subscribe()` ends the first subscription, chat
events included. Load originals outside the subscription's serial wait, and handle
read failures so a missing image cannot end the subscription.

```ts
import type { Agent, AgentEvent } from '@h1r-ai/croche';

export function handleImageEvent(
  agent: Agent,
  event: AgentEvent,
  show: (image: { mediaType: string; data: string }) => void,
  unavailable: (attachmentId: string, error: unknown) => void,
) {
  if (event.type === 'tool' && event.key === 'image.generate' && event.status === 'completed') {
    const outputs = event.outputs as { attachments?: { id: string }[] } | undefined;
    for (const image of outputs?.attachments ?? []) {
      void agent.attachment(image.id).then(show).catch(error => unavailable(image.id, error));
    }
  }
}
```

Use the generating agent's instance, including the same named instance ID
when you reopen it for the same project and user. Keep the agent and instance
IDs alongside the attachment ID. `croche.attachment(id)` reads app-held results
from direct `croche.runTool` calls. It returns `unknown_id` for an attachment
owned by an agent instance, as does a different instance's `agent.attachment(id)`.
Handle `unknown_id` when replayed history refers to an image that is no longer
available. To let an agent look at a generated image later, send it as a
`{type:'image', mediaType, data}` input element to an agent whose model reads images.

### Compare the cost of image inputs

A `turn` event reports one model call's token totals and credit cost. Images
sent to the model can contribute to the reported `usage.prompt` total. The
public receipt has no separate image-input token count or image-input cost.

To compare model calls attributed to one input, collect `turn` events whose
`causedBy` includes that input ID. Count each `turn.id` once, including when
subscription history replays it. Compare reported credits and mark missing or
provisional costs.

Some context summaries run after the turn. They have `purpose: 'summary'`
and an empty `causedBy`, so their costs cannot be attributed to one input.
For a conversation-level comparison, start fresh instances for the image and
text-only runs, use the same model and task, and compare all model-call credits
from each run, including summary calls. The difference includes changes in
replies and the number of calls. A generated image's charge is separate, in
its `image.generate` tool event or direct `runTool` result.

## Decision agents

A decision agent answers named questions about state the app supplies: route a request,
moderate a message, pick a next action. It keeps no conversation and no answers between calls,
and it takes no tools or wiki. Declare it in the bundle with `"type": "decision"` and a
decision model from the guide's catalogue:

```jsonc
"agents": {
  "judge": {
    "type": "decision",
    "model": "typesafe/jev-1.13",
    "questions": {
      "desk": { "type": "choice", "instructions": "Which shop desk should help with this request?",
                "criteria": [{ "id": "returns" }, { "id": "shipping" }] }
    }
  }
}
```

A decision agent takes only `type`, `model`, `questions`, `languages` and `defaultLanguage`;
anything else is `invalid_configuration`. Question types are `choice` (option IDs), `score`
(2-10 levels, lowest first) and `noul` (yes/no). Studio can change the model and the wording,
never the question or option IDs, so app code can branch on them.

```ts
import type { Croche } from '@h1r-ai/croche';

export async function routeRequest(croche: Croche, request: string): Promise<'returns' | 'shipping' | null> {
  const judge = await croche.agent('judge');
  const result = await judge.decide({ state: { request }, questions: ['desk'] });
  const answer = result.answers.desk;
  if (answer?.type !== 'choice') return null;            // refusal or an unfamiliar answer type
  return answer.value === 'returns' || answer.value === 'shipping' ? answer.value : null;
}
```

- Validate every answer against the IDs your app accepts. Handle `refusal` and `unknown` types.
- `DecideInput.id` is only a correlation ID. Calling `decide` again after it settles is a new,
  charged decision. Reusing an ID while that call is in flight is `idempotency_conflict`; at most
  eight decisions run per agent at once (the ninth is `busy`).
- A model that can't answer a configured question type refuses with `model_unavailable` before any
  call. `outcome_unknown` after handoff means don't retry blindly. `cost: null` is unknown, not zero.
- Swift and Kotlin: `agent.decide(...)` with `DecisionQuestionRef.named`/`.inline` (Swift) or
  `Named`/`Inline` (Kotlin). See [app-api.md](app-api.md#decision-agents) for the full rules.
