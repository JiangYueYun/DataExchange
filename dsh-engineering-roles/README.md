# DSH 工程三角色

面向 DeepSeek Harness 的三套长期角色：**系统架构师**、**首席工程师**、**独立技术审查专家**，以及把它们连接起来的委派/交接协议。

## 组成

- 三个 Agent Preset：`role-architect`、`role-lead-engineer`、`role-reviewer`。在 Web/Desktop 的新会话角色选择器中出现，可单独使用，也可作为子代理目标。
- 一个 Host 级委派工具 `delegate_role`：带 `agent_preset` 枚举，可从任意会话把自包含任务交给上述角色；子代理在独立上下文中运行，看不到父对话。
- 一个 Host 级技能提供者：向所有会话提供 `engineering-discipline`（共同判断基线）与 `engineering-team`（协作协议）。
- 每个角色自己的技能目录：`system-architect`、`lead-engineer`、`independent-reviewer`，按需加载，避免把长清单塞进常驻提示。

## 安装

```powershell
# 从本目录安装（已在 web profile 安装过可跳过）
# 使用 DSH 的 plugin_manager: action=install_bundle, target=<本目录绝对路径>
```

安装后检查：

- `plugin_manager list_bundles` 中出现 `@local/dsh-engineering-roles`。
- `plugin_manager list_plugins` 中 `preset-role-architect`、`preset-role-lead-engineer`、`preset-role-reviewer` 为 active。
- 新会话的角色选择器中出现三个 preset；任意会话的工具列表中出现 `delegate_role`。

现有会话保留创建时的 composition；要使用新 preset/工具，请新建会话。若只看到旧工具，重启 DSH 或新开会话。

## 使用

直接使用：新建会话，选择“系统架构师”“首席工程师”或“独立技术审查专家”。

协作使用：在普通工程会话中加载 `engineering-team` 技能，按其中的委派简报格式调用：

```text
delegate_role(
  agent_preset="role-architect",
  description="架构方案与关键未知",
  prompt="<自包含简报：原始需求、约束、工件、问题、期望输出>"
)
```

角色子代理看不到父对话，简报必须自包含。完成结果通过通知返回；可用 `send_message` 追问。

## 设计要点

- **角色不是更长的人格提示**：每个角色先加载共同判断基线，再加载角色方法；知识放在按需读取的 references 里，不常驻上下文。
- **知识激活**：用视角扫描生成候选问题，再按“是否改变决策”裁剪；不是逐条打勾。
- **模式适用性**：先描述结构性问题与作用力，再看模式；必须写适用条件、成本、失效方式和替代基线。
- **证据纪律**：区分事实/约束/意图/推断/假设/未知；结论带依据、范围、推翻条件。
- **认知修正**：新证据推翻假设时明确撤回并重新推导，不包装成“局部优化”。
- **独立性**：审查者先重建问题与验收标准，再看方案理由；一致意见不是证据。
- **权限边界**：架构师与审查者只读（文件写/编辑工具关闭），首席工程师可改代码；工具限制是边界，不是安全沙箱。

## 已知限制

- Preset 不能固定模型；`delegate_role` 支持可选 `provider`/`model`，但是否可选取决于 Host 的 subagent model-selection 设置。
- 子代理共享工作区；文件写入可能冲突。协作协议要求拆分写作用域，但没有强制锁。
- 角色提示不能修复模型底层能力缺陷：它改善知识激活、证据纪律和修正行为，但不能保证领域知识完备或推理正确。
- `delegate_role` 的深度上限为 1，角色不能再委派角色。
- 技能文件必须保持在约 8 KB 以下，否则标准预设的 tool-result pruner 会截断加载结果。
- 这些 preset 不替代项目 `AGENTS.md`；它们加载项目指令，但项目约定仍优先。

## 文件

```
cordis.patch.yml                 三 preset + 委派工具 + 技能提供者
skills/common/engineering-discipline/SKILL.md
skills/common/engineering-team/SKILL.md
skills/architect/system-architect/SKILL.md
skills/architect/system-architect/references/*.md
skills/lead-engineer/lead-engineer/SKILL.md
skills/lead-engineer/lead-engineer/references/*.md
skills/reviewer/independent-reviewer/SKILL.md
skills/reviewer/independent-reviewer/references/*.md
```
