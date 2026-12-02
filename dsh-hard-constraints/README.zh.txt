---
description: "向每个系统提示注入部署自有的硬约束，并把关键词提醒随命中的那一步输入一起送入请求。"
kind: "package-reference"
---

# @deepseek-ai/dsh-hard-constraints

[English](README.md) | 中文

## 概述

注册一个系统提示段落和一个按关键词触发的提醒。段落承载部署不可让步的交付规则；提醒作为一条记入日志的用户角色消息，随命中关键词的那一步输入一起进入请求。两者都在 volatile 配置里，修改或清空无需重新挂载。

## 目录

- [使用本包](#use-this-package)
- [模型体验](#model-experience)
- [已知限制与延期工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用本包

推荐的安装方式是 `@deepseek-ai/dsh-hard-constraints-bundle`，它一步挂载本插件及其插件页卡片。下面的裸行是仅 Host 的路径，适用于 headless profile 或自带卡片的部署：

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

要让插件页卡片能编辑该行，必须把它写成顶层行而不是放在 `insert:` 组里：设置编辑器按 id 定位顶层行，嵌在 `insert:` 里的行会被当作 home patch 覆盖而拒绝写入。

| 字段 | 默认值 | 含义 |
|---|---|---|
| `enabled` | `true` | 段落与提醒是否参与 |
| `roles` | `{}` | 命名角色组；`activeRole` 选择 persona 前缀 |
| `activeRole` | `''` | 活动角色组 id |
| `constraints` | `{}` | 命名硬约束组；`activeConstraints` 选择段落与提醒 |
| `activeConstraints` | `''` | 活动硬约束组 id |
| `text` | 内置段落 | 没有活动硬约束组时使用的旧版段落 |
| `reminders` | `[]` | 没有活动硬约束组时使用的旧版提醒 |

`reminders` 在加载时校验：不是 `关键词|提醒`，或某一侧为空的条目会让插件加载失败，而不是被静默跳过。

段落注册为全局贡献，因此走同一注册表的进程内 subagent 同样可见；外部 subagent 后端看不到。提醒只匹配循环为当前步 claim 到的消息，且只有 `source.kind === 'user'` 的消息参与匹配。

-----

### 角色组与硬约束组

卡片把两套库保存在同一命名空间里。`roles` 的每个条目是 `{ name, prefix }`；挂载了 `persona` 行时，活动角色覆盖它的 prefix。`constraints` 的每个条目是 `{ name, text, reminders }`；活动组提供段落和提醒列表。`activeRole`/`activeConstraints` 为空时分别回退到组合 persona 与旧版 `text`/`reminders` 字段。角色组不会覆盖 `system-prompt.personaPrefix`；它覆盖的是已挂载的 `persona` section。

-----

<a id="model-experience"></a>
## 模型体验

### 硬约束系统提示段落与提醒

#### 模型看到什么

系统提示里多一个 order 50 的段落（在部署人设之后、计划与工具指引之前），以及每个命中步骤至多一条提醒用户消息。提醒带 `source.kind = "hard-constraints"` 与 `form = "notice"`，Chat 以上下文行呈现，不作为用户提示；它插在 claim 到的输入之后、循环的运行上下文快照之前。

##### 系统提示段落

```markdown
## 工作基线（硬约束，优先于任务细节）
- 依据：结论标 A/B/C/D——A 官方文档或规范、B 源码与配置语义、C 实测、D 推断；C/D 不写成定论。
- 复用：当有过压缩记录时，本会话历史消息是重要信息源之一，历史消息不假定为真，复用先过滤并核查后可作为信息。
- 先报后改：未拿到「改」指令不动手；报告含 现象 / 证据 / 根因 / 影响面 / 止血|根治。
- 精度：时间不计入取舍；问题按 P0（结果错/算法失效/不可逆）、P1（精度退化/边界不成立）、P2（仅耗时）定级。
- 交付：结论 / 依据 / 影响 / 审查 四段，缺段即不合格。
```

##### 关键词提醒

```markdown
本轮命中 #审查：交付四段齐全
```

#### Token 影响

每个请求固定多一个段落。命中步骤多一条简短的用户角色消息；它随该步留在历史里，同一轮后续步骤不会重复加入。

#### KV 缓存影响

段落按配置固定，未修改时保持缓存前缀；修改会在下一个请求改变前缀。提醒追加在缓存前缀之后，不重写前缀。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- Web 设置页在 `@deepseek-ai/dsh-client-ui-settings-hard-constraints`，不在本包；字段仍是 volatile 的，也可通过 Settings 服务编辑。
- 提醒按字面子串匹配 claim 到的输入，粘贴的代码或日志里出现关键词也会触发。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者上下文 - 点击展开</summary>

无。

</details>
