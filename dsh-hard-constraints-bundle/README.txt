---
description: "The opt-in profile bundle that mounts the deployment-owned hard-constraints prompt block and its Plugins-page settings card, for Web profiles that need a standing instruction layer."
kind: "package-bundle"
---

# @deepseek-ai/dsh-hard-constraints-bundle

English | [中文](README.zh.md)

## Summary

This bundle is the single-package install for the hard-constraints plugin. One patch layer inserts the Host row that injects a deployment-owned prompt block and admits keyword reminders, plus the client row that renders the editable card under **Plugins → Built-in plugin settings**. The bundle owns no behavior of its own: `@deepseek-ai/dsh-hard-constraints` owns the prompt section and reminder admission, and `@deepseek-ai/dsh-client-ui-settings-hard-constraints` owns the settings form. No shipped profile mounts this bundle; a deployment opts in per profile. The card keeps named role and constraint libraries and switches the active set without a remount.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Further Exploration](#further-exploration)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

-----

<a id="use-this-package"></a>
## Use this package

Install it into the Web profile that should carry the block:

```sh
dsh plugin --profile web add @deepseek-ai/dsh-hard-constraints-bundle
```

For an offline machine, copy the three tarballs from the same release — `dsh-hard-constraints`, `dsh-client-ui-settings-hard-constraints`, and `dsh-hard-constraints-bundle` — into one directory, then add the bundle as a `file:` dependency of the profile:

```json
{
  "dependencies": {
    "@deepseek-ai/dsh-hard-constraints": "file:F:/path/deepseek-ai-dsh-hard-constraints-0.2.2-rc.3.tgz",
    "@deepseek-ai/dsh-client-ui-settings-hard-constraints": "file:F:/path/deepseek-ai-dsh-client-ui-settings-hard-constraints-0.2.2-rc.3.tgz",
    "@deepseek-ai/dsh-hard-constraints-bundle": "file:F:/path/deepseek-ai-dsh-hard-constraints-bundle-0.2.2-rc.3.tgz"
  },
  "dsh": { "profile": { "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "@deepseek-ai/dsh-hard-constraints-bundle"] } }
}
```

Point its two implementation dependencies at the sibling tarballs in the profile's `pnpm-workspace.yaml`:

```yaml
overrides:
  '@deepseek-ai/dsh-hard-constraints': 'file:F:/path/deepseek-ai-dsh-hard-constraints-0.2.2-rc.3.tgz'
  '@deepseek-ai/dsh-client-ui-settings-hard-constraints': 'file:F:/path/deepseek-ai-dsh-client-ui-settings-hard-constraints-0.2.2-rc.3.tgz'
```

Run `pnpm install` in the profile directory.

Restart `dsh web` and refresh the page. The Host row mounts with the plugin defaults: `enabled: true`, the default block, and no reminders. Edit those values in the card, or override the row by id in the profile patch:

```yaml
- id: hard-constraints
  name: '@deepseek-ai/dsh-hard-constraints'
  config:
    enabled: true
    text: |
      ## 工作基线（硬约束，优先于任务细节）
      - 依据：结论标 A/B/C/D；C/D 不写成定论。
    reminders:
      - '审查|本轮命中 #审查：交付四段齐全'
```

A patch entry replaces the whole config, so restate every field you want to keep. Keep this override at the top level, not inside an `insert:` group, so the card can edit it. The bundle is a normal profile layer: name it after `@deepseek-ai/dsh-web-app` in a hand-written `dsh.profile.bundles` list, or let `dsh plugin add` append it. The card needs the Web slots and settings services, so use this bundle only on Web profiles; a headless profile mounts `@deepseek-ai/dsh-hard-constraints` directly when it needs the block without the card.

### What you get

With the bundle mounted, every model request carries the configured block near the front of the system prompt (order 50, after the deployment persona and before tool guidance), and a turn whose user text matches a reminder pattern gets one extra user-role notice after the submitted message and before runtime context. The card exposes `enabled`, `text`, and `reminders` as volatile fields, so edits reach the next request in the same Session without a restart. The block is reconstructable from the Session log: the reminder is an ordinary `user/message` event with a `hard-constraints` source, and the static block lives in the prompt section.

## Understand the implementation

<details>
<summary>Implementation internals — click to expand</summary>

The package is a static patch document. `src/index.ts` carries no runtime API; the profile composer reads `dsh.bundle.patch` from the manifest and applies [`cordis.patch.yml`](cordis.patch.yml) over the layers named before it. The patch contains one `insert` with two rows: the Host plugin and its client card. Later bundle layers and the user's profile patch override either row by id, with the last write winning per row.

The Host row's section order is a package-local constant (50), not a centrally allocated name, so the bundle mounts on a stock `system-prompt` service without requiring a Harness core change. The client row registers through the Plugins page's `plugins.item` slot and stays hidden until the Host serves the `hard-constraints` settings namespace, so an unmounted Host row leaves no empty card behind.

| File | Role |
|---|---|
| [`cordis.patch.yml`](cordis.patch.yml) | The bundle substance: the Host row and the client card row |
| [`src/index.ts`](src/index.ts) | Package entry; carries no runtime API |
| [`package.json`](package.json) | Bundle manifest; declares `dsh.bundle.patch` and both implementation packages as dependencies |

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [Host plugin README](../../context/hard-constraints/README.md) — the prompt section, reminder admission, and config schema.
- [Client card README](../../client/ui-settings-hard-constraints/README.md) — the Plugins-page card and its form fields.
- [Profile plugin bundles note](../../../.agents/notes/implemented/architecture/2026-08-05-profile-plugin-bundles.md) — how profile layers compose.

-----

<a id="model-experience"></a>
## Model Experience

Indirectly, through the mounted `@deepseek-ai/dsh-hard-constraints` row, which owns the injected block and its keyword reminder.

#### KV Cache effect

The bundle adds no request prefix; the mounted row's section is a stable block per configuration, and its reminder appends after the cached prefix only on matching turns.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- **Web profiles only** — the client card needs the Web slots and settings services; a headless profile should mount the Host plugin directly instead of this bundle.
- **Opt-in by design** — no shipped profile includes the bundle, so a fresh installation shows no hard-constraints block until the profile enables it.
- **The bundle sets no config** — the Host row mounts with the plugin defaults; deployment-specific text and reminders belong in the profile patch or the card.
- **No cross-profile sync** — the block and reminders live in the profile's settings document; another profile or machine starts from its own values.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

The client row used to sit in `@deepseek-ai/dsh-web-app`, which made every Web profile carry the card whether or not the Host plugin was installed. Moving it here keeps the card with the plugin, lets one `dsh plugin add` install both halves, and leaves the web-app bundle free of optional product surface. The section order is local for the same reason: an externally installed bundle cannot depend on a core constant that only this checkout defines.

</details>