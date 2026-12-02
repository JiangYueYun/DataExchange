---
description: "Settings card that edits or clears the hard-constraints prompt block and keyword reminders."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-settings-hard-constraints

English | [中文](README.zh.md)

## Summary

Adds the **Hard constraints** card to the Plugins page's **Built-in plugin settings** group for `@deepseek-ai/dsh-hard-constraints`. The card appears while the Host serves the `hard-constraints` settings namespace and edits two named libraries: role sets (the persona prefix) and constraint sets (the prompt block and its keyword reminders), plus the global enable toggle. Every edit is staged; one save writes the whole libraries through one revision-fenced mutation.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

-----

<a id="use-this-package"></a>
## Use this package

The card ships with `@deepseek-ai/dsh-hard-constraints-bundle`; install that bundle into the Web profile and the card appears in the Plugins page's **Built-in plugin settings** group. It opens the page. Each library has an active selector, add, duplicate, and delete actions, and the active entry's fields. **Role prompt** overrides the mounted `persona` prefix; **Injected block** and **Keyword reminders** shape the active constraint set. A malformed reminder line blocks the save and says so under the field. Nothing is written until **Save**, and leaving the page drops the draft.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

<details>
<summary>Implementation internals - click to expand</summary>

The Host half is an empty `apply`, present only so the package holds a Loader row that the client module system serves the browser half for. The browser half binds the `hard-constraints` namespace through `ctx.configForms.get`, keeps both draft libraries in `HardConstraintsCardController`, and registers `HardConstraintsCard` into the Plugins page's `plugins.item` slot through `ctx.configForms.whileServed`. A save writes `roles`, `activeRole`, `constraints`, `activeConstraints`, and `enabled` as one mutation. The page's copy lives in this package's `settings.hardConstraints` dictionary.

</details>

-----

<a id="model-experience"></a>
## Model Experience

None, as this browser-side settings surface registers no model surface.

#### KV Cache effect

None; this package neither assembles nor sends a provider request.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Eight locale dictionaries ship with this package; languages outside them fall back to English.
- The card binds the fixed namespace id `hard-constraints`; a deployment that mounts the Host entry under another id shows no card. Widening it to a profile field needs a current consumer that renames the entry.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers - click to expand</summary>

None.

</details>
