---
description: "Deployment-owned hard constraints injected into every system prompt, with keyword-triggered reminders admitted with the step input that matched them."
kind: "package-reference"
---

# @deepseek-ai/dsh-hard-constraints

English | [中文](README.zh.md)

## Summary

Adds one system-prompt section and one keyword-triggered reminder. The block states the deployment's non-negotiable delivery rules; the reminder is admitted as a logged user-role message with the step whose input contains a configured keyword. Both live in volatile config, so editing or clearing them needs no remount.

## Table of Contents

- [Use this package](#use-this-package)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

<a id="use-this-package"></a>
## Use this package

The supported install is `@deepseek-ai/dsh-hard-constraints-bundle`, which mounts this plugin and its Plugins-page card in one step. The raw row below is the Host-only path, for a headless profile or a deployment that supplies its own card:

```yaml
- id: hard-constraints
  name: '@deepseek-ai/dsh-hard-constraints'
  config:
    enabled: true
    text: |
      ## 工作基线（硬约束，优先于任务细节）
      - 依据：结论标 A/B/C/D…
      - 复用：当有过压缩记录时，本会话历史消息是重要信息源之一，历史消息不假定为真，复用先过滤并核查后可作为信息。
    reminders:
      - '审查|本轮命中 #审查：交付四段齐全'
```

Keep the row at the patch's top level, not inside an `insert:` group, when the Plugins-page card should edit it: the configuration editor addresses top-level rows by id, and a row nested in `insert:` is rejected as overridden by a home patch.

| Field | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Whether the block and reminders participate |
| `roles` | `{}` | Named role sets; `activeRole` selects the persona prefix |
| `activeRole` | `''` | Active role set id |
| `constraints` | `{}` | Named constraint sets; `activeConstraints` selects the block and reminders |
| `activeConstraints` | `''` | Active constraint set id |
| `text` | built-in block | Legacy block used when no constraint set is active |
| `reminders` | `[]` | Legacy reminders used when no constraint set is active |

`reminders` entries are validated at load: an entry that is not `keyword|reminder`, or that has an empty side, fails the plugin load instead of being skipped.

The section is registered globally, so in-process subagents that assemble through the same registry receive it too; external subagent backends do not. The reminder is matched only against the messages the loop claimed for the current step, and only `source.kind === 'user'` messages seed a match.

### Named role and constraint sets

The card keeps both libraries in this namespace. Each `roles` entry is `{ name, prefix }`; the active role overrides the mounted `persona` row's prefix. Each `constraints` entry is `{ name, text, reminders }`; the active set supplies the block and reminder list. An empty `activeRole` or `activeConstraints` falls back to the composition persona or the legacy `text`/`reminders` fields. A role set does not override `system-prompt.personaPrefix`; it overrides a mounted `persona` section.

-----

<a id="model-experience"></a>
## Model Experience

### Hard-constraint system prompt block and reminder

#### What the model sees

One system-prompt section at order 50, after the deployment persona and before any plan or tool guidance, plus at most one reminder user-role message per matching step. The reminder carries `source.kind = "hard-constraints"` and `form = "notice"`, so Chat renders it as a context row instead of a user prompt; it is admitted immediately after the claimed input and before the loop's runtime-context snapshot.

##### System-prompt section

```markdown
## 工作基线（硬约束，优先于任务细节）
- 依据：结论标 A/B/C/D——A 官方文档或规范、B 源码与配置语义、C 实测、D 推断；C/D 不写成定论。
- 复用：当有过压缩记录时，本会话历史消息是重要信息源之一，历史消息不假定为真，复用先过滤并核查后可作为信息。
- 先报后改：未拿到「改」指令不动手；报告含 现象 / 证据 / 根因 / 影响面 / 止血|根治。
- 精度：时间不计入取舍；问题按 P0（结果错/算法失效/不可逆）、P1（精度退化/边界不成立）、P2（仅耗时）定级。
- 交付：结论 / 依据 / 影响 / 审查 四段，缺段即不合格。
```

##### Keyword reminder

```markdown
本轮命中 #审查：交付四段齐全
```

#### Token effect

One fixed section per request. A matching step adds one short user-role message; it stays in history with that step, and later steps of the same turn do not re-admit it.

#### KV Cache effect

The section is static per configuration, so an unchanged block keeps the cached prompt prefix; editing it changes the prefix on the next request. Reminders append after the cached prefix and do not rewrite it.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- A role set only overrides a mounted `persona` row; a profile that sets only `system-prompt.personaPrefix` keeps that prefix.
- A reminder matches by literal substring of the claimed input, so a keyword quoted inside pasted code or a log also triggers it.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers - click to expand</summary>

None.

</details>
