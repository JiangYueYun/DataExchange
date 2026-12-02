---
description: "编辑或清空 hard-constraints 提示段落与关键词提醒的设置卡片。"
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-settings-hard-constraints

[English](README.md) | 中文

## 概述

为 `@deepseek-ai/dsh-hard-constraints` 在插件页的 **内置插件配置** 分组增加 **硬约束** 卡片。当 Host 提供 `hard-constraints` 设置命名空间时卡片出现，管理两套命名库：角色组（persona 前缀）与硬约束组（系统提示段落及其关键词提醒），外加全局开关。所有编辑先暂存；一次保存通过一条带 revision 栅栏的 mutation 写入整套库。

## 目录

- [使用本包](#use-this-package)
- [理解实现](#understand-the-implementation)
- [模型体验](#model-experience)
- [已知限制与延期工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用本包

卡片随 `@deepseek-ai/dsh-hard-constraints-bundle` 发布；把该组合包安装进 Web profile 后，卡片出现在插件页的 **内置插件配置** 分组。它打开该页。每套库都有活动选择器、新增/复制/删除动作，以及当前条目的字段。**角色提示词** 覆盖已挂载的 `persona` 前缀；**注入文本** 与 **关键词提醒** 构成当前硬约束组。格式错误的提醒行会阻止保存并在字段下方说明。保存之前不会写入任何内容，离开页面即丢弃草稿。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现细节 - 点击展开</summary>

Host 半部是一个空 `apply`，只为让该包持有 Loader 行，客户端模块系统才会为浏览器半部提供入口。浏览器半部通过 `ctx.configForms.get` 绑定 `hard-constraints` 命名空间，在 `HardConstraintsCardController` 中维护两套暂存库，并通过 `ctx.configForms.whileServed` 把 `HardConstraintsCard` 注册到 Plugins 页面的 `plugins.item` 槽位。一次保存把 `roles`、`activeRole`、`constraints`、`activeConstraints` 与 `enabled` 作为一条 mutation 写入。页面文案位于本包的 `settings.hardConstraints` 词典。

</details>

-----

<a id="model-experience"></a>
## 模型体验

无，因为这是一个浏览器侧设置界面，不注册任何模型侧内容。

#### KV 缓存影响

无；本包既不组装也不发送 provider 请求。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- 本包随附 8 种语言词典；其余语言回退到英文。
- 卡片绑定固定命名空间 `hard-constraints`；若部署用别的 entry id 挂载 host 条目，卡片不会出现。要放宽为 profile 字段，需要先有确实会改名的使用方。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者上下文 - 点击展开</summary>

无。

</details>
