---
description: "按需启用的 profile 组合包：挂载部署方自有的硬约束提示段落及其插件页设置卡片，供需要常驻指令层的 Web profile 使用。"
kind: "package-bundle"
---

# @deepseek-ai/dsh-hard-constraints-bundle

[English](README.md) | 中文

## 概述

本组合包是硬约束插件的单包安装入口。一个 patch 层同时插入两行：负责注入部署方提示段落并按关键词准入提醒的 Host 行，以及负责在 **插件 → 内置插件配置** 中渲染可编辑卡片的客户端行。组合包本身不承载行为：`@deepseek-ai/dsh-hard-constraints` 拥有提示段落与提醒准入，`@deepseek-ai/dsh-client-ui-settings-hard-constraints` 拥有设置表单。随发行版交付的 profile 都不挂载本包，由部署方按 profile 选择启用。卡片保存多套角色组与硬约束组，并可在不重挂载的情况下切换活动组。

## 目录

- [使用本包](#use-this-package)
- [理解实现](#understand-the-implementation)
- [进一步探索](#further-exploration)
- [模型体验](#model-experience)
- [已知限制与延期工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用本包

把它装进需要携带该段落的 Web profile：

```sh
dsh plugin --profile web add @deepseek-ai/dsh-hard-constraints-bundle
```

离线机器上，把同一版本发布的三个 tarball（`dsh-hard-constraints`、`dsh-client-ui-settings-hard-constraints`、`dsh-hard-constraints-bundle`）拷到同一目录，把组合包加为 profile 的 `file:` 依赖：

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

再在 profile 的 `pnpm-workspace.yaml` 里把它的两个实现依赖指向同目录的 tarball：

```yaml
overrides:
  '@deepseek-ai/dsh-hard-constraints': 'file:F:/path/deepseek-ai-dsh-hard-constraints-0.2.2-rc.3.tgz'
  '@deepseek-ai/dsh-client-ui-settings-hard-constraints': 'file:F:/path/deepseek-ai-dsh-client-ui-settings-hard-constraints-0.2.2-rc.3.tgz'
```

在 profile 目录执行 `pnpm install`。

重启 `dsh web` 并刷新页面。Host 行按插件默认值挂载：`enabled: true`、默认段落、无提醒。可以在卡片里改，也可以在 profile patch 中按 id 覆盖：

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

patch 条目会替换整份 config，想保留的字段必须一并写出。该覆盖必须写成顶层行，不要放进 `insert:` 组，否则卡片无法编辑。本包是一个普通 profile 层：手写 `dsh.profile.bundles` 时把它放在 `@deepseek-ai/dsh-web-app` 之后，或让 `dsh plugin add` 追加。卡片依赖 Web 的 slots 与 settings 服务，因此本包只用于 Web profile；headless profile 只需段落、不需要卡片时，直接挂载 `@deepseek-ai/dsh-hard-constraints`。

### 挂载后得到什么

每次模型请求都会在 system prompt 靠前位置（order 50，位于部署 persona 之后、工具指引之前）携带配置好的段落；用户文本命中某条提醒模式时，该轮会在提交消息之后、runtime context 之前多一条 user 角色的通知。卡片把 `enabled`、`text`、`reminders` 暴露为 volatile 字段，编辑后同一 Session 的下一次请求即生效，无需重启。该段落可由 Session 日志重建：提醒是一条带 `hard-constraints` source 的普通 `user/message` 事件，静态段落则属于 prompt section。

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内幕——点击展开</summary>

本包是一份静态 patch 文档。`src/index.ts` 不承载运行时 API；profile 组合器从 manifest 读取 `dsh.bundle.patch`，把 [`cordis.patch.yml`](cordis.patch.yml) 叠加到此前列出的层之上。patch 只有一个 `insert`，包含两行：Host 插件与其客户端卡片。后续组合层和用户 profile patch 都可按 id 覆盖任一行，同一行以最后写入者为准。

Host 行的段落顺序是包内常量（50），不是中心分配的具名位置，因此本包可以挂载在 stock `system-prompt` 服务上，不要求 Harness 核心改动。客户端行通过插件页的 `plugins.item` slot 注册，并在 Host 提供 `hard-constraints` 设置命名空间之前保持隐藏，所以未挂载 Host 行时不会留下空卡片。

| 文件 | 作用 |
|---|---|
| [`cordis.patch.yml`](cordis.patch.yml) | 组合包的实质：Host 行与客户端卡片行 |
| [`src/index.ts`](src/index.ts) | 包入口；不承载运行时 API |
| [`package.json`](package.json) | 组合包 manifest；声明 `dsh.bundle.patch`，并把两个实现包列为依赖 |

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [Host 插件 README](../../context/hard-constraints/README.zh.md)——提示段落、提醒准入与 config schema。
- [客户端卡片 README](../../client/ui-settings-hard-constraints/README.zh.md)——插件页卡片及其表单字段。
- [Profile 插件组合包说明](../../../.agents/notes/implemented/architecture/2026-08-05-profile-plugin-bundles.zh.md)——profile 层如何组合。

-----

<a id="model-experience"></a>
## 模型体验

间接触达：由挂载的 `@deepseek-ai/dsh-hard-constraints` 行拥有注入段落及其关键词提醒。

#### KV 缓存影响

组合包本身不添加任何请求前缀；挂载行的段落是按配置稳定的块，提醒只在命中的轮次追加在缓存前缀之后。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- **仅限 Web profile**——客户端卡片依赖 Web 的 slots 与 settings 服务；headless profile 应直接挂载 Host 插件，而不是本包。
- **按设计为按需启用**——随发行版交付的 profile 都不包含本包，全新安装在没有启用前不会出现硬约束段落。
- **组合包不设置 config**——Host 行按插件默认值挂载；部署专属的文本与提醒应写在 profile patch 或卡片里。
- **不跨 profile 同步**——段落与提醒保存在该 profile 的设置文档中，另一个 profile 或另一台机器从自己的值开始。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

客户端行原先放在 `@deepseek-ai/dsh-web-app` 里，导致每个 Web profile 无论是否安装 Host 插件都带着这张卡片。把它移到这里后，卡片与插件同属一个包，一次 `dsh plugin add` 就能装齐两半，web-app 组合包也不再携带可选产品面。段落顺序使用包内常量也是同一原因：外部安装的组合包不能依赖只有本仓库定义的核心常量。

</details>