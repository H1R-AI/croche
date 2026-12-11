<!-- Generated Croche skill content. -->

# Model selection and known-model tuning

## Which model

- **Default: `deepseek/deepseek-v4.1-flash`.** Cheap and fast; Croche's recommended default.
- **General alternative: `openai/gpt-6-luna`.**
- **For quality: `anthropic/claude-sonnet-5.5` or `anthropic/claude-opus-5.5`.**

Claude prompt caching applies only when the agent's model and all of its `fallbacks` are
`anthropic/*` models; do not mix another provider into a Claude agent's fallbacks.

If a turn fails with `provider_rejected` and the gateway refused the request (404), the model
ID is usually unknown or not allowed: check the ID against the list below.

For image attachments, choose a project-allowed ID marked **reads images** below.
Those labels come from the `modalities.models` rows in `croche/models.json`,
the model data Core uses for input settings.

## Temperature

Configure `temperature` in `project.defaults` or an agent's run settings in the schema-7
bundle. Core validates the value: finite 0–2, or null to omit the parameter. Without it, Core
sends no temperature unless the model's Croche data recommends one, so the provider's default
applies. Do not put run
settings in a language entry. Keep structured-output and model capability constraints in mind;
verify the chosen model on the app's actual workload rather than assuming every parameter works.

The app chooses its model explicitly in `project.defaults.model`. There is no SDK default.
Use only listed models for the slot. The selectable chat catalog is below. For
decision agents and image tools, verify the model offered for that specific use.
A listed model still needs project access and support for the selected input and tier.

- `deepseek/deepseek-v4-flash-0731` — no image input
- `deepseek/deepseek-v4.1-flash` — reads images
- `google/gemini-3.8-flash` — reads images
- `google/gemini-3.5-flash-lite` — reads images
- `z-ai/glm-5.3-flash` — reads images
- `openai/gpt-6-luna` — reads images
- `xiaomi/mimo-v2.6-flash` — reads images
- `qwen/qwen3.7-flash` — reads images
- `google/gemma-4-31b-it` — reads images
- `anthropic/claude-opus-5.5` — reads images
- `anthropic/claude-sonnet-5.5` — reads images
- `openai/gpt-6.1-sol` — reads images
- `openai/gpt-6-astra` — reads images
- `google/gemini-3.1-pro-preview` — reads images
- `x-ai/grok-4.7` — reads images
- `moonshotai/kimi-k3` — reads images
- `deepseek/deepseek-v4-pro-0813` — no image input
- `z-ai/glm-5.3` — no image input
- `deepseek/deepseek-v4.1-flash-1017` — reads images
- `tencent/hy4-flash` — reads images
- `minimax/minimax-m3.1-flash` — reads images
- `moonshotai/kimi-k3.1-pro` — reads images
- `anthropic/claude-haiku-5.5` — reads images
- `deepseek/deepseek-v4-flash` — no image input
- `openai/gpt-6.2-sol` — reads images
- `google/gemini-4-neon` — reads images
- `google/gemini-4-hydrogen` — reads images
- `openai/gpt-6.2-astra` — reads images

## Image models and reference images

`croche.runTool('image.generate', args, {id, references})` takes 1 to 4 reference images, at
most 3 MiB each and 6 MiB together. A model that takes fewer is refused before anything is
bought, with `invalid_input`. Each model's limit and guide below come from the `tool_models`
rows and the `guides` section of Croche's models data, where each line also names its source.
Every guide line is marked stated (the provider or tool documentation says it), measured (a
Croche receipt shows it) or inferred.

### `google/gemini-3.1-flash-image`

- Reference images: the provider takes 14; Croche sends at most 4.
- Keeps up to 4 characters consistent and up to 10 object images in one request. (stated)
- Reference images are billed as prompt tokens; one reference measured about $0.00056. (measured)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `google/gemini-3.1-flash-lite-image`

- Reference images: the provider takes 14; Croche sends at most 4.
- Not optimized for multiple reference inputs; prefer Gemini 3.1 Flash Image when references matter. (stated)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `openai/gpt-5.4-image-2` (withdrawn)

- Reference images: the provider takes 16; Croche sends at most 4.
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `google/gemini-nano-banana-2.1`

- Reference images: the provider takes 14; Croche sends at most 4.
- Keeps up to 4 characters consistent and up to 10 object images in one request. (stated)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `bytedance-seed/seedream-5-0-flash`

- Reference images: the provider takes 14; Croche sends at most 4.
- Reference images are not billed ($0 per input image). (stated)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `google/gemini-2.5-flash-image`

- Reference images: the provider takes 3; Croche sends at most 3.
- Accepts at most 3 reference images; a 4th makes the gateway refuse the whole call before any provider runs it, at no cost. (measured)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `bytedance-seed/seedream-5-5`

- Reference images: the provider takes 10; Croche sends at most 4.
- Each reference image is billed $0.008 on top of the output image. (stated)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `google/gemini-3-pro-image`

- Reference images: the provider takes 14; Croche sends at most 4.
- Keeps up to 5 characters consistent, with up to 6 object images and up to 3 style references in one request. (stated)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `black-forest-labs/flux-3-image-klein`

- Reference images: the provider takes 10; Croche sends at most 4.
- No input-image price is listed; the output image is priced by resolution tier. (stated)
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

### `tencent/hy-image-v3.5-preview`

- Reference images: the provider takes 20; Croche sends at most 4.
- Give each character its own reference image with one person in it: a full-length view and a large face close-up, on a plain light background, lit evenly from the front. (inferred)
- Keep the face large in the reference: a face filling less than about 20% of the frame gives the model little detail to anchor to. (inferred)
- Name each reference by its order and role in the prompt, for example 'the man in image 1' or 'the style of image 4', and say what to ignore in it. (inferred)
- With a face reference attached, describe the action, place and clothes rather than the face; written facial features compete with the image. (inferred)

Use the current [model catalog](https://docs.croche.ai/models.md) when building or releasing a config. For configuration and language behavior,
read [the config skill](../SKILL.md) or the online [Models page](https://docs.croche.ai/models.md).
The [documentation index](https://docs.croche.ai/llms.txt) lists every public Markdown page.
