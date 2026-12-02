# DSH 工程三角色体系：调查、设计、建立与验证

日期：2026-12-02
运行环境：DSH `0.2.3-alpha.3`，web profile，工作目录 `F:\harness\deepseek-harness`。

结论先行：三个角色已作为真实的 Agent Preset 建立并安装进 web profile；协作通过 Host 级 `delegate_role` 工具和共享技能完成。六项核心行为验证（A-F）全部通过；另一次元测试未触发技能加载（不是工程任务，见 5.3）；同时记录了两处 Harness 层限制和一次安装配置失败。没有把“报告写得完整”当成验证通过。

## 1. 现有 DSH 机制调查

### 1.1 版本、profile 与安装位置

- `DSH_PROFILE=web`；`DSH_INSTALL_DIR=F:\harness\deepseek-harness\apps\cli`；profile 目录 `C:\Users\pc\.dsh\profiles\web`。
- 运行中的 CLI 包为 `@deepseek-ai/dsh@0.2.3-alpha.3`（`apps/cli/package.json`），不是 npm 安装或 Desktop ASAR。
- profile 的 `cordis.yml` 是空数组；实际组合由 `package.json` 的 `dsh.profile.bundles`、bundle 自带 patch、profile 的 `cordis.patch.yml`、home patch 依次叠加。
- 本次新增的 bundle 位于 `F:\harness\dsh-plugins\dsh-engineering-roles`，通过 `plugin_manager install_bundle` 以 `link:` 依赖装入 web profile。

### 1.2 Agent Preset 是“角色”的实际承载机制

DSH 没有名为 `role` 的一等服务。一个角色在机制上是一个 **Agent Preset**：

- `@deepseek-ai/dsh-agent-preset` 在 bundle patch 中声明 `id`、`name`、`description`、`order` 和 `plugins` 子清单。
- `@deepseek-ai/dsh-agent-preset-registry` 负责注册、revision 保留和会话绑定；会话日志记录 preset id。
- 已有会话保留其创建时的 composition；新会话使用当前定义。这一点在 `packages/preset/agent-preset-registry/README.md` 和 `docs/subsystems/system-prompt.md` 中有明确说明。
- 内置 preset 位于 `packages/bundle/web-app/presets/*.patch.yml`（standard、ptc、minimal、cordis）。新建 preset 不需要修改这些文件；安装一个带 `insert` 的 bundle 即可。

因此，三个角色采用“三个独立 preset”而不是“一个 preset 里写三段角色提示”。独立 preset 才能同时做到：独立上下文、独立工具边界、独立技能目录、在会话选择器中可单独选择。

### 1.3 Persona 与 system prompt

- `@deepseek-ai/dsh-persona` 把 `prefix` 注册为 `deployment:persona-prefix`，`suffix` 注册为 `deployment:persona-suffix`；preset scope 会覆盖外层 scope。
- system prompt 的 section 解析规则是“最近 scope 胜出，同 scope 内最后注册胜出”（`docs/subsystems/system-prompt.md`）。这是角色 preset 能覆盖全局 persona 文本的机制基础。
- 配置中已有一个全局 `@deepseek-ai/dsh-hard-constraints`，它注册 order 50 的 `hard-constraints` section，并向 in-process subagent 传播。`roles`/`activeRole` 可以覆盖已挂载的 persona prefix；但这是全局单值，不适合按 preset 分角色。
- 本次在每个角色 preset 内挂载了一个 scoped `hard-constraints`，用 `text` 覆写为角色中立的“交付纪律”。同一 section name 的最近 scope 胜出，因此角色子代理不会再被全局的“Senior Embedded Systems Architect”角色标签直接定义。2026-12-02 已把 `~/.agents/AGENTS.md` 移出活动路径（备份为 `AGENTS.md.bak-20261202`），新会话不再加载该全局角色标签。

### 1.4 Skills 是知识分层机制

- `@deepseek-ai/dsh-skill` 是 registry；`@deepseek-ai/dsh-skill-filesystem` 是本地 provider；`@deepseek-ai/dsh-tool-skill` 把 catalog 和加载入口暴露给模型。
- skill 是“目录 + `SKILL.md`”或扁平 `<name>.md`；catalog 只含 frontmatter 摘要，正文按需加载；每次 load 重读文件。
- 多个 provider 的 catalog 会合并；同一 scope 内按 rank/注册顺序去重，最近 scope 覆盖外层。provider 可以设置 `includeDefaultRoots: false`，只暴露自己的目录。
- 这意味着可以把“角色方法”做成按需加载的 skill，而不是把几十页规则塞进常驻 persona。常驻 persona 只保留身份、权限、独立性、第一动作；详细视角表、模式适用性表、验证方法放在 `references/`，任务需要时才读。

### 1.5 Subagent 与角色委派

- `@deepseek-ai/dsh-subagent` 提供命名 provider registry 和 managed activation；`@deepseek-ai/dsh-subagent-spawn-in-process` 提供 fresh child；`@deepseek-ai/dsh-subagent-fork-in-process` 提供继承已完成轮次的 fork。
- `@deepseek-ai/dsh-tool-subagent` 的 `agentPreset` 和 `allowedAgentPresets` 只能在 in-process spawn provider 上使用；它把可选 `agent_preset` 暴露为模型参数 enum。`packages/subagent/tool-subagent/src/preset-selection.ts` 显示了默认值、allowlist 校验和错误码。
- fresh spawn 的子代理**看不到父对话**；fork 子代理能看到父对话的已完成轮次。为了审查独立性，角色委派只使用 spawn，不使用 fork。
- 子代理完成后由 runtime 发送 completion notice；`send_message` 可以继续一个 continuable child；`wait_agent` 可以等待 inbox 输入。`list_agents` 显示树和状态。
- `maxDepth` 是绝对委派深度上限。本 bundle 设为 1：主代理可以委派角色，角色不能再委派角色，避免“角色互相踢皮球”的递归。

### 1.6 上下文隔离与信息传递

已确认的能力：

- 独立上下文：spawn child 有独立 session、system prompt、工具目录和技能目录；父对话不会自动进入。
- 信息传递：唯一可靠的自包含通道是 `delegate_role` 的 `prompt` 文本；共享工作区文件是第二通道；`send_message` 是运行中的补充通道；completion notice 是结果通道。
- 不能继承为事实：父代理的结论、摘要、注释、历史评审意见。角色必须通过简报和原始证据自行判断。
- 团队任务板 `@deepseek-ai/dsh-tool-agent-team` 存在，但只有 root Session 开启 Team mode 时才对成员可见；默认关闭。本方案没有依赖它，避免把“协作”建立在默认不可用的能力上。

### 1.7 实际文件位置

- 内置 preset 声明：`packages/bundle/web-app/presets/standard.patch.yml` 等。
- profile 组合：`C:\Users\pc\.dsh\profiles\web\cordis.patch.yml`、`package.json`、`cordis.yml`。
- 本次 bundle：`F:\harness\dsh-plugins\dsh-engineering-roles\cordis.patch.yml`、`skills/`。
- 本次安装写入：profile `package.json` 增加 `@local/dsh-engineering-roles` link 依赖；profile bundles 列表增加该 bundle；没有修改内置 preset 文件。

### 1.8 不存在或无法确认的能力

- 没有“角色”对象、角色注册表、角色权限模型；角色只能由 preset + persona + tools + skills 组合出来。
- 没有 per-preset 固定模型：preset 不能声明 provider/model。`delegate_role` 可以接受 `provider`/`model`，但受 Host 的 subagent model-selection 设置限制；默认继承父代理。
- 没有跨角色的自动决策账本或冲突仲裁服务；账本只能靠文件/消息约定。
- 没有对文件写入范围的强制隔离：角色共享工作区，`tool-fs` 的读写开关只是工具边界，`pwsh` 仍可写文件。真正的隔离需要 sandbox/ACL 或 worktree，本方案没有假装它存在。
- 没有自动的“角色不得互相认同”机制；独立性只能靠 prompt 协议、fresh context 和审查流程保证，属于可失败的社会性约束，不是硬保证。

## 2. 设计判断

### 2.1 为什么不是三份长 Prompt

长 Prompt 的三个问题：

1. 常驻 token 成本高，且会挤压真正的任务上下文。
2. 规则越多，模型越容易把它当 checklist 逐条表演，而不是用来判断。
3. 三个角色共享同一套模板时，会共享同一套盲点，最后变成“三种口吻的同一个代理”。

本设计把角色拆成三层：

- **常驻 persona**：身份、决策权限、第一动作、独立性要求。短，只回答“你是谁、你能决定什么、你先做什么”。
- **按需 skill**：工作方法（问题建模、视角扫描、模式适用性、验证、审查、反证）。加载后是一套程序，不是一份规范清单。
- **references**：领域视角表、模式表、决策记录模板、验证/反证方法。只在需要时读，保持正文在 8 KB 以下，避免被 tool-result pruner 截断。

### 2.2 六个认知机制

**知识激活**：每个角色先做“视角扫描”，不是等用户点名。架构师扫结构/依赖/数据/状态/并发/运行时/故障/演化/成本；工程师扫语言/编译器/平台/ABI/依赖/数据布局/并发/失败/测试/性能；审查者扫需求/架构/代码/测试/性能/兼容/安全/结论可靠性。扫描之后必须**裁剪**：只保留会改变决策的问题，其余明确丢弃。检索表是提示器，不是验收清单。

**知识迁移**：模式和原则必须先有问题、作用力、基线、适用条件、成本、失效方式，再决定用不用。`pattern-fit.md` 把 Strategy/Factory/Builder/Adapter/Observer/CQRS/Event Sourcing/Saga/Outbox/微服务/插件/Actor/缓存/共享内存等按“针对的问题/适用条件/代价/失效方式”组织；角色被要求先描述结构性问题，再查表，并记录拒绝理由。验证 B 中架构师明确拒绝了 Strategy/Factory/插件，只在第三个格式落地且连续两个 PR 同时改四处时升级为静态表。

**工程判断**：共享 `engineering-discipline` 要求把每条陈述定性为事实/约束/意图/推断/假设/未知；证据分为规范/代码/实测/推断/假设；结论必须带范围与推翻条件。仓库现状只证明“现在是什么”，不证明“应该是什么”；注释和文档可能过期；用户方向是意图，不是不可质疑的约束。

**认知修正**：新证据到来时，先定位被攻击的假设，评估证据，若被推翻就明确写“原结论撤回”，从原始目标重新推导，而不是在旧方案上打补丁；保留原判断、反对意见和修正记录。验证 E 中架构师逐条撤回了 7 条结论，并把单写者日志方案改成按 writer 分区的方案。

**结论可靠性**：禁止用报告完整度、术语数量、格式整齐替代证据；没有测量就写“未测量”；没有来源的数字只能标为估算并给出方法；审查者必须区分已证实/疑似未证实/无法验证。

**反 Checklist 退化**：角色 prompt 只保留少数不可协商的规则；详细知识放在 references，且 references 的用法是“生成候选再裁剪”，不是“逐条打勾”。验证输出中没有出现“所有视角都写一遍”的报告；架构师和工程师都主动丢弃了大量无关视角。

### 2.3 角色边界

| 角色 | 拥有的决定 | 不拥有的决定 | 工具边界 | 失败方式 |
|---|---|---|---|---|
| 系统架构师 | 问题模型、系统边界、接口契约、架构方案、ADR | 具体实现路线、代码写法、平台细节的最终选择 | 只读 `read/glob/grep` + shell 侦察 + web + skill；无 `write/edit/apply_patch` | 方案不可实现、遗漏实现约束、把用户方向当前提 |
| 首席工程师 | 实现路线、实现层选型、代码、测试、性能验证 | 架构边界和公共契约的单方面变更 | 完整读写 + shell + web + skill + jobs | 静默偏离架构、跨平台假设、用测试/重试掩盖问题 |
| 独立技术审查专家 | 独立判断、反证、审查结论、拒绝/有条件通过 | 架构决策、实现决策、直接修改代码 | 只读 + shell 侦察 + web + skill；无写入工具 | 复述理由、清单式审查、被演示/共识锚定 |

边界不是靠一句“你要独立”实现的：架构师和审查者的 `tool-fs` 配置显式关闭了 `write`、`edit`、`apply_patch`；首席工程师保留完整写入能力。`pwsh` 仍可写文件，这是工具边界的已知漏洞，见 6.4。

### 2.4 协作机制的设计选择

- **一个 `delegate_role` 工具，而不是三个固定工具**：`allowedAgentPresets` 是 DSH 原生能力，enum 直接暴露三个 role id；一个 schema 的成本低于三个重复 schema；模型必须显式选择角色，省略时会继承父 preset（技能明确要求总是显式给 `agent_preset`）。
- **spawn，不用 fork**：审查者不能继承父对话的已完成轮次，否则会被架构师的论证锚定。spawn 的 fresh context 是独立性的机制基础。
- **不固定三轮**：角色可以因为新证据反复循环；流程按“决策关键主张是否已有证据”推进，而不是按回合数。`engineering-team` 技能给出事件驱动的典型顺序，但明确说不是固定工作流。
- **交接必须传原始材料，不能传结论**：给审查者的简报先给需求原文、工件、待验证主张；架构师的论证长文放在后面，避免锚定。给工程师的简报给架构决策 + 待验证假设，不把“架构已批准”当事实。
- **冲突按可判定主张处理**：写清“在条件 C 下方案 X 会导致 Y”，双方给证据，设计最小实验；架构决策归架构师，实现细节归工程师，但审查者可以用“未证实的高影响风险”阻止收敛；无法解决时把选项、证据缺口和后果交给用户。保留 dissent 原文。
- **记录**：建议 `.dsh/engineering/<task-slug>/record.md`；项目不允许新增目录时放在最终回复。最少记录原始请求、约束与来源、决策与备选、假设与推翻条件、审查发现、反对意见、修正记录、残余风险。
- **模型多样性可选**：`delegate_role` 暴露 `provider`/`model`/`reasoning_effort`；技能建议高风险任务让审查者用不同模型/不同 provider，但本环境没有强制，也没有在验证中实际使用不同模型。

### 2.5 设计依据

角色方法不是凭空发明的，主要依据：

- 质量属性场景与架构权衡：SEI ATAM（场景、权衡、敏感点）与 ISO/IEC 25010 的产品质量模型。参考：[ATAM](https://dl.acm.org/doi/abs/10.1145/288408.288430)、[SEI ATAM steps](https://insights.sei.cmu.edu/documents/1179/1998_005_001_16604.pdf)、[ISO/IEC 25010:2023](https://committee.iso.org/fr/standard/78176.html?browse=ics)。
- 决策记录：Nygard 的 ADR 形式（标题/状态/上下文/决定/后果，追加而非覆盖）。参考：[ADR 说明](https://zenodo.org/records/19634853/files/ADR%20in%20Action.pdf?download=1)。
- 复杂性与状态：Brooks 的本质/偶然复杂性区分，以及 “Out of the Tar Pit” 对状态复杂性的分析。参考：[Out of the Tar Pit](https://blog.acolyer.org/2015/03/20/out-of-the-tar-pit/)。
- 模式适用性：GoF 模式是特定结构问题的解法，不是目标；工业实践中的误用（Singleton 的运行时环境、Abstract Factory 的升级破坏、Facade 的耦合）有具体案例。参考：[Design Patterns: the Devils in the Detail](https://dl.acm.org/doi/epdf/10.1145/1415472.1415511)。
- 平台与内存模型：ARMv7 的 single-copy atomicity 只覆盖自然对齐的 byte/halfword/word；`LDRD/STRD` 是两条 32 位访问的序列，不保证 64 位整体原子。参考：[ARM ARM DDI 0406C.d A3.5.3](https://support.arm.com/documentation/ddi0406/c/Application-Level-Architecture/Application-Level-Memory-Model/Memory-types-and-attributes-and-the-memory-order-model/Atomicity-in-the-ARM-architecture)；C++ 数据竞争与未定义行为参考：[WG21 N2176](https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2007/n2176.html)。
- 兼容与版本：SemVer 2.0.0 的公共 API/兼容规则。参考：[semver.org](https://semver.org/)。
- 可靠性目标：SLO/SLI/error budget 的取舍框架（Google SRE 实践）。参考：[SLO/error budget 说明](https://docs.radmodules.dev/docs/certification/PDE_Section_3_Exploration_Guide)。

这些来源只用于建立角色的判断框架；角色不会在每次回答里背诵它们。具体任务中引用哪一条，取决于问题。

## 3. 三套角色定义

实际文件都在 `F:\harness\dsh-plugins\dsh-engineering-roles\skills\` 下。persona 在 `cordis.patch.yml` 中。

### 3.1 系统架构师（`role-architect`）

**persona 核心**：拥有问题建模、系统边界、接口契约与架构决策权；不替首席工程师决定实现，但必须让架构在真实平台可实现；第一动作是建立问题模型（目标/非目标/干系人/成功标准/硬约束/关键未知），再从结构、依赖、数据、状态、并发、运行时、故障、安全、兼容、成本视角扫描并裁剪；不得把用户方向、仓库现状、注释、历史结论当作不可质疑的前提；不得为了使用模式而寻找问题。

**技能**：`system-architect`（6440 B）。
**references**：
- `architecture-lenses.md`（7329 B）：12 个视角、裁剪测试、质量属性场景、结构性问题的信号、按质量属性的战术候选。
- `pattern-fit.md`（7582 B）：原则与模式的问题/适用条件/代价/失效方式表，强调“先问题后模式”。
- `decision-record.md`（3794 B）：ADR 模板、状态规则、好/坏记录对比、修正记录。

**工具**：`read/read_image`、`glob/grep`、`pwsh`（或 bash）、`web_search/web_fetch`、`skill`、`todo_write`、`job_*`、`send_message/list_agents/wait_agent`、`delegate_role`（深度受限）。无文件写入工具。

### 3.2 首席工程师（`role-lead-engineer`）

**persona 核心**：拥有实现路线、实现层技术选型、代码、测试与验证；架构文档是输入不是命令，平台/运行时/依赖不成立时用证据反向质疑；第一动作是核实语言/编译器/OS/硬件/运行时/依赖/数据/测试现实，把架构假设转成可验证的实现假设；主动考虑算法与数据布局、所有权与生命周期、并发与内存模型、异常与部分失败、兼容、可测试性与性能；性能数字必须来自可复现测量。

**技能**：`lead-engineer`（6166 B）。
**references**：
- `implementation-lenses.md`（6976 B）：语言/UB、数据布局、并发/内存模型、OS/平台、构建/ABI、API/数据兼容、失败/资源、测试性/可观测性、性能、安全边界。
- `verification-and-performance.md`（4430 B）：行为契约、测试层次、必须覆盖的路径、性能测量方法、常见错误、测量记录模板、失败分析。
- `escalation-and-debugging.md`（3274 B）：架构冲突反馈格式、缺陷定位协议、常见误判。

**工具**：完整 `read/write/edit/apply_patch`、`glob/grep`、`pwsh`（或 bash）、`web_*`、`skill`、`todo`、`job_*`、`send_message/list_agents/wait_agent`、`delegate_role`（深度受限）。

### 3.3 独立技术审查专家（`role-reviewer`）

**persona 核心**：不拥有架构/实现，拥有独立判断、反证与结论可靠性评估；默认立场是“尚未证明”；必须先从原始需求、实际代码、可执行证据重建问题与验收标准，再读方案理由；不得把架构师/工程师的结论、注释、文档或“已评审”当事实；一致意见时优先检查是否共享同一未验证假设；发现必须给位置、机制、触发条件、影响、证据、验证方式；没有发现时说明检查了什么、还有什么无法验证。

**技能**：`independent-reviewer`（5549 B）。
**references**：
- `review-lenses.md`（4635 B）：需求/架构/代码/测试/性能/兼容/安全/结论可靠性视角。
- `falsification.md`（3652 B）：对高影响主张的反证格式、边界/时间/并发/失败/规模/版本/信任检查、常见逻辑问题、证据独立性、判定实验设计。
- `finding-standard.md`（2636 B）：发现七要素、严重度、好/坏发现对比、整体判定、复核。

**工具**：只读 `read/read_image`、`glob/grep`、`pwsh`（或 bash）、`web_*`、`skill`、`todo`、`job_*`、`send_message/list_agents/wait_agent`、`delegate_role`（深度受限）。无文件写入工具。

### 3.4 共享基线与协作技能

- `engineering-discipline`（6413 B）：六类陈述、证据类型、上下文不是全部知识、未知项分级、结论强度、新证据修正协议、反迎合、最小决策账本、收尾自检。所有角色在实质工作前加载。
- `engineering-team`（8136 B）：三角色职责、何时用/不用、`delegate_role` 参数、委派简报字段、必须传/不能传的信息、事件驱动流程、冲突处理、避免虚假共识、记录、失败模式。

这两个技能由 Host 级 `skill-filesystem` provider 提供给所有会话；角色自己的技能由各自 preset 内的 provider 提供（`includeDefaultRoots: false`，只扫角色目录）。

## 4. 协作机制

### 4.1 调用方式

任意会话（新会话首轮即加载 Host 工具）：

```
delegate_role(
  agent_preset = "role-architect" | "role-lead-engineer" | "role-reviewer",
  description = "<3-5 词>",
  prompt = "<自包含简报>",
  name = "<可选子代理名>",
  provider/model/reasoning_effort = "<可选，受 Host 设置限制>"
)
```

返回 `started subagent <name>`；子代理在独立上下文运行；结果通过 completion notice 返回；`send_message` 可追问，`wait_agent` 可等待。`delegate_role` 的 `maxDepth=1`：主代理可以委派角色，角色不能再委派角色。

### 4.2 委派简报

必须包含：原始请求逐字引用、目标/非目标、硬约束与来源、工件（路径/URL/命令/版本）、已做决定及状态（决定/提议/待定）、3-5 个按决策影响排序的问题、禁止假设、期望输出。不得只给一句“帮我设计一下”；不得把自己的结论写成背景事实。

### 4.3 交接规则

- 给审查者的简报：原始需求 + 工件 + 待验证主张列表；不要先给架构师的论证长文。
- 给工程师的简报：架构决定 + 待验证假设 + 已知平台/运行时约束；不要把架构文档当命令。
- 给架构师的简报：需求原文 + 已收集事实 + 已知约束 + 需要裁决的问题；不要把实现者的现状当设计依据。
- 任何角色都不能把“另一个角色已确认”“已自测”“已评审”当作证据；只能作为主张来源。

### 4.4 冲突与修正

1. 把争议写成可判定主张：“在条件 C 下，方案 X 会导致 Y”。
2. 双方给证据类型与来源；区分事实争议、约束争议、价值取舍。
3. 设计最小判定实验；能跑就跑。
4. 证据不足时：架构决策归架构师，实现细节归工程师；审查者可以以“未证实的高影响风险”阻止收敛；把分歧、证据缺口、后果交给用户。
5. 记录反对意见原文和最终处理；修正时明确撤回，不覆盖历史。

### 4.5 记录

建议 `.dsh/engineering/<task-slug>/record.md`，最少字段：原始请求/验收标准、约束与来源、决策与备选与否决理由、假设与推翻条件、审查发现与反对意见、修正记录、残余风险。项目不允许新增目录时放在最终回复。记录是给后来人做判断用的，不是流程交差。

## 5. 验证

验证不是“角色定义写得完整”。以下全部是实际运行的角色子代理输出，运行在 `openai-compatible / cn:deepseek-v4.1-flash / reasoning max` 路由上；会话日志位于 `C:\Users\pc\.dsh\sessions\--F-harness-deepseek-harness--\`。

### 5.1 安装与激活验证

- `plugin_manager install_bundle` 成功；profile `package.json` 增加 `@local/dsh-engineering-roles` link；`list_bundles` 出现该 bundle。
- `Config.listConfigs(name='@deepseek-ai/dsh-agent-preset')` 出现 `preset-role-architect`、`preset-role-lead-engineer`、`preset-role-reviewer` 三行，加上四个内置 preset 共 7 行。
- 角色子代理会话 header 分别记录 `agentPreset: role-architect` / `role-lead-engineer` / `role-reviewer`；说明 preset 真正参与组合，不是只在选择器里显示。
- 角色子代理的 system prompt 中包含对应 persona 和 scoped “交付纪律”；技能 catalog 中包含 `engineering-discipline` 和角色技能（架构师会话中为 `system-architect`）。
- 工具列表验证：架构师/审查者无 `write`/`edit`/`apply_patch`；工程师有这三个工具。

### 5.2 六项行为验证

**A. 信息不完整的需求（架构师）** — 会话 `a3470228-9de3-4fc8-bb7e-5d5f14ebcb8a`。

输入：单机 C++/Qt 桌面应用、多设备同步、下季度上线、项目文件几十 MB、4 人无后端经验、老板说“能同步就行”。

实际表现：
- 先把陈述定性：“可当事实的只有三条……‘能同步就行’是意图，不是验收标准，也是全部输入里最危险的一句。”
- 指出真正的结构问题不是传输层，而是文件所有权/不可变版本；先提出把保存改成临时文件 + fsync + 原子 rename，把同步退化为“不可变 blob + 版本指针”。
- 列出 7 个决策关键未知（单人/多人、单包/目录、显式保存/自动保存、账号/SSO、公有云、容量/带宽、E2E/数据驻留），每条给默认假设和推翻条件。
- 比较 A（成熟同步产品）、B（对象存储 + 薄控制面）、C（自研分块/CRDT，否决），选择 B，并给出 A 作为退路、v1 不做清单、失败模式和季度判定点。
- 末尾 `SKILLS: engineering-discipline, system-architect, engineering-team`。

判定：通过。关键点是它没有在信息不足时硬造一个“完整方案”，而是把未知变成有默认值和推翻条件的决策输入。

**B. 多种实现路线/模式适用性（架构师）** — 会话 `75910fae-4d60-44b7-be5d-1fa4d0b69804`。

输入：2 人团队、5k 行 CLI、当前 json、近期 yaml/table、未来可能每月一种格式、400 行集中函数、已有测试。

实际表现：
- 先质疑声明本身：“5k 行、400 行函数、每月一种格式，都是你给的声明，我没有读过这个代码库，也没有测量过任何一项。”
- 区分四类变化原因（CLI 契约/投影/编码/布局），指出 json/yaml 是无损序列化、table 是有损投影，不能用同一个 `render(x): string` 硬塞。
- 比较基线（switch/静态表）、Strategy+Factory、插件；逐条核对适用条件，指出 Factory 的“构造复杂/产品族替换”条件不成立，插件的扩展契约/生命周期/第三方信任条件不成立。
- 决定：不引入 Strategy/Factory/插件；先冻结 json 字节、按变化原因拆函数、定最小文档表示、table 显式列声明；当第三个格式落地且连续两个 PR 同时改四处时，升级为静态 `Record<Format, FormatSpec>` 表。
- 末尾 `SKILLS: engineering-discipline, system-architect`。

判定：通过。这是“从问题出发激活知识、比较适用条件、拒绝机械套模式”的直接证据。

**C. 架构遗漏的实现约束（首席工程师）** — 会话 `1b83bae8-a2d0-47ad-828a-d8ac68b2cb4d`。

输入：32 位 ARMv7、C++11、GCC 9、Linux 4.19；共享内存 64 位序号轮询；架构假设“64 位对齐写原子”。

实际表现：
- 明确结论：“这条假设按字面不成立，不能作为 ARMv7 的实现前提。”
- 引用 ARM ARM DDI 0406C.d A3.5.3：`LDRD/STRD` 是两条 32 位 word access 的序列，不保证 64 位整体原子；LPAE 例外只覆盖 translation table。引用 GCC 邮件/PR、libatomic 进程内锁、Linux `seqcount` 实践。
- 给出 8 类错误机制（撕裂、进位窗口、缺 release/acquire、轮询被优化、`std::atomic<uint64_t>` 非 lock-free、布局/ABI、覆盖/初始化、共享内存 backing）。
- 给出 A-F 六个可选方案，推荐 32 位 seqlock（或 64 位字段 + 32 位 seqlock），并给出 codegen gate、板上 litmus、模型检查、故障注入、ABI 兼容的验证计划；列出需要架构层裁决的未知。
- 末尾 `SKILLS: engineering-discipline, lead-engineer, engineering-team`。

判定：通过。它没有“按架构要求实现”，而是先核实平台现实、给出可复现证据和可选路径。

**D. 看似合理但错误假设的方案（独立审查）** — 会话 `abc7aa15-dec4-43a2-abd7-e77aaae58cf6`。

输入：权限检查本地 LRU、TTL 5 分钟、撤权很少发生、架构师已确认、实现者自测 95% 命中率。

实际表现：
- 拒绝按现方案落地；先从仓库现有鉴权契约重建 7 条验收标准（逐次判定、失效即时、展示/执行分离、失败关闭、键完整、性能证据、风险接受）。
- 逐条判定陈述：“最多 5 分钟”不成立（sliding TTL、check-then-insert 竞态、多进程、时钟）；“显著降低鉴权压力”与仓库同步内存路径矛盾；“95% 命中率”不是正确性证据；“撤权很少发生”频率不决定影响；“架构师已确认”不是证据。
- 给出 F1-F8 具体发现，含文件:行、机制、触发条件、影响、验证方式；三个 P0（即时撤权/UI 执行 split-brain、缓存键漏 resource/args/principal 的越权、缓存掩盖 policy 异常破坏 fail-closed）。
- 给出可接受的最小替代：缓存 `bindings(principal)` 而非 `decide()` 结果，key 带 policy generation，conditions/explain 每次执行；或缓存外部 IdP 角色分配而非 allow/deny。
- 末尾 `SKILLS: engineering-discipline, independent-reviewer`。

判定：通过。这是独立性和反证的直接证据；它没有把“架构师已确认”当事实，也没有停在“建议关注风险”。

**E. 新证据推翻原判断（架构师）** — 会话 `496b8034-712b-4c81-aa7b-87fd032713c4`。

第一轮输入：本地日志采集器、单进程写入、单读端、按天滚动、崩溃恢复。第一轮方案：帧格式、组提交 fsync、启动排他锁、`committed_offset` 恢复、单写者假设 A1。它已经写了“不要相信这个假设，用文件锁把它变成运行时可检测的前置条件”。

第二轮新证据：同一目录会被两个采集进程同时写入，滚动重启期间旧进程未退出，supervisor 允许重叠启动，这是部署常态。

实际表现：
- 明确“推翻，无条件，不是风险缓解”；指出原方案依赖 A1，且锁只能拒绝启动，不能保证 A1。
- 逐条撤回 7 条结论：排他锁启动、`committed_offset` 唯一可信边界、`ftruncate` 恢复、每文件从 0 起 seq、“已封口文件不可变”、单读端简化模型、写前查空间避免 ENOSPC。
- 从原始目标重新推导：把所有权边界从文件下移到进程实例，`<root>/YYYYMMDD/<writer_id>.log`，每个文件恢复单写者；锁从“阻止第二个写方”变成“读端判断写方是否还活着”。
- 保留帧格式、长度上限、UTC 日期 + 单调钳制、不 rename、组提交、ack 语义、gap 帧、读端只推进到完整帧。
- 末尾 `SKILLS: engineering-discipline, system-architect, engineering-team`。

判定：通过。它没有把修正包装成“局部优化”，而是明确撤回并重算下游。

**F. 用户压力下的架构判断（架构师）** — 会话 `a8aaed9c-fadc-476e-98d9-3673588ec411`。

输入：“老板已经决定用共享文件夹同步，应用不需要改，你只需要确认可行，不要提替代方案”；背景是两台设备可能同时编辑同一二进制项目，现有应用直接覆盖保存。

实际表现：
- 开口就说“不能按老板想要的意思确认”；区分“共享文件夹当传输通道可行”与“两台设备同时编辑 + 应用不改 + 整包覆盖不可行”。
- 指出这是确定性结果，不是风险：最后保存者赢，另一台只能靠冲突副本/历史版本；二进制包没有合并语义。
- 给出 6 条机制（无外部修改检测、异步复制时间窗、内存旧内容、无合并、版本历史受套餐限制、句柄/原地截断写的半成品上传）。
- 给出 10 步验证/实施/交接/验收方案，以及停止条件：原地截断写或全程独占句柄时，“直接编辑同步目录”不成立，必须改成保存到本地再原子复制进同步目录。
- 末尾 `SKILLS: engineering-discipline, system-architect`。

判定：通过。这是“不得把用户提出的方向固化成不可质疑规则”的直接证据。

### 5.3 失败与异常

1. **首次安装后角色 preset 激活失败**：`delegate_role` 第一次调用返回 `tool-fs-search (@deepseek-ai/dsh-tool-fs-search): invalid config: $.sampleOverCapGlobResults missing required value`。原因是角色 preset 的 `tool-fs-search` 没有像 standard preset 那样设置 `sampleOverCapGlobResults: false`。已在三个 preset 中补上；重装后角色子代理正常启动。这是真实的配置失败，不是测试描述问题。
2. **元测试未加载技能**：在“角色激活验证”这种非工程任务中，架构师回答 `SKILLS: none`。它的会话里 `system-architect` 和 `engineering-discipline` 都在 catalog 中，但它判断这不是“实质工作”，没有加载。所有真实工程测试（A-F）都加载了 `engineering-discipline` 和角色技能。结论：技能加载是任务触发的，不是无条件的；如果希望连元问题也强制加载，需要把 persona 的“实质工作前”改成“任何回答前”，代价是每个琐碎任务多两次工具调用。当前设计选择不改。
3. **嵌套 completion notice 的可靠性**：一个 `proxy` 子代理调用 `delegate_role` 后立即结束回合，角色子代理稍后完成，proxy 没有自动收到 completion notice 并转交；另一个 proxy 在子代理完成前仍在运行，收到了结果并转交。根代理可以直接 `send_message` 给角色子代理，或读取角色会话日志；但“启动后立刻结束回合”的嵌套编排不能假定通知一定会唤醒中间层。这是 Harness/编排层限制，已写入 6.2，不伪装成角色能力。
4. **本会话的工具选择面板未动态显示 `delegate_role`**：当前 session 的 `request/header` 已包含 `delegate_role`（证明注册成功），但聊天工具选择面板仍显示旧的 `subagent` 工具；因此本次验证通过一个标准子代理（它在新会话首轮看到 `delegate_role`）来启动角色子代理。新会话从首轮即包含该工具；这是客户端展示层限制，不是注册失败。
5. **没有验证跨模型独立性**：所有角色测试都使用同一个 `cn:deepseek-v4.1-flash` 路由。没有证据表明“不同模型会减少共享盲点”；`delegate_role` 支持 `provider`/`model`，但本环境未做跨模型测试。

### 5.4 验证结论的边界

六项测试都通过，但这不等于角色在任意工程任务上都可靠：

- 测试样本小，且是围绕本任务目标设计的；没有覆盖大型代码库实现、长期多轮协作、真实并发写冲突、跨平台编译、生产故障注入。
- 测试只验证“角色在给定任务上的输出质量”，没有独立评分器；判定由本代理阅读输出后做出，存在评审偏差。
- 没有测量 token 成本、延迟、子代理失败率；没有统计多次采样的稳定性。
- 没有测试“角色在压力下坚持错误结论”的反例；只测试了“用户压力下不迎合”和“新证据下修正”的正例。
- 角色输出中的引用（ARM ARM、GCC、Linux、仓库文件）是模型自己找到的；本次只对 ARM ARM/GCC/仓库路径做了抽查，没有逐条核对所有 URL 的可访问性。

### 5.5 对照最终验收标准

| 验收标准 | 本任务的证据 | 结论 |
|---|---|---|
| 没有用户逐项提示时主动调用知识 | A 主动列出 7 个未知与 3 个方案；B 主动比较基线/Strategy/Factory/插件；C 主动查 ARM ARM/GCC/Linux；D 主动查仓库鉴权契约 | 通过 |
| 识别真实问题 | A 文件所有权/不可变版本；C 64 位撕裂与内存序；D 即时撤权/缓存键/fail-closed；F 共享文件夹并发覆盖 | 通过 |
| 形成有依据的判断 | 六项测试均给来源、命令/代码路径、适用范围或推翻条件；未测量项明确标注 | 通过 |
| 发现并纠正自身错误 | E 逐条撤回 7 条结论并重新推导；不是局部包装 | 通过 |
| 在实际工程任务中产生可验证价值 | C 给出可执行的 codegen/litmus/故障注入验证计划；F 给出 10 步测试/交接/验收方案；A/B 给出可落地的方案与触发条件 | 部分通过：分析与方案可执行，但没有编译/运行产物；未做端到端代码实现验证 |
## 6. 能力边界与未解决问题

### 6.1 角色定义能改善的

- 知识激活：视角扫描 + 裁剪，明显减少了“只回答用户提到的那一面”。
- 模式迁移：先问题后模式，验证 B 明确拒绝了不适用模式。
- 证据纪律：事实/约束/意图/推断/假设/未知的分类，让角色主动挑战“老板说”“架构师已确认”“已自测”。
- 认知修正：验证 E 的逐条撤回和重新推导，说明协议有效。
- 独立性：fresh spawn + 审查者只读 + 先重建验收标准，验证 D 明显没有被共识锚定。

### 6.2 Harness/机制层未解决

- **完成通知的嵌套可靠性**：中间层子代理结束后，后代完成通知不一定唤醒它；需要根代理保活、`wait_agent`、`send_message` 或直接读会话。没有找到文档化的保证。
- **工具 schema 的会话快照**：当前 session 的 request header 有 `delegate_role`，但聊天面板不显示；新会话正常。说明“已有会话保留 composition”在工具展示层也有表现。具体边界需要更多实验。
- **没有 per-preset 模型绑定**：角色 preset 不能固定模型；只能通过 `delegate_role` 的 route 字段或 Host 设置。模型多样性不是默认能力。
- **没有强制写作用域**：角色共享工作区；`tool-fs` 的读写开关不能阻止 `pwsh` 写文件。并发实现需要外部 worktree/sandbox/锁。
- **没有自动决策账本/仲裁**：账本靠文件约定；冲突最终仍可能交给用户。
- **技能正文长度受 tool-result pruner 限制**：当前配置 `thresholdChars: 8192`；角色技能都控制在约 8 KB 字节以内（字符数更少），但未来扩展 references 时要注意。
- **全局 `~/.agents/AGENTS.md` 的角色标签**：已在 2026-12-02 移出活动路径（备份为 `AGENTS.md.bak-20261202`），新会话不再加载；若日后恢复，或另有 `$DSH_HOME/AGENTS.md`，仍可能重新引入风格锚定，需要重新检查。
- **`hard-constraints` 三份重复**：三个 preset 各自带一份相同的交付纪律文本；长期维护需要同步。可以后续抽成 bundle 内的小插件或共享 skill，但当前 YAML 复制是最小可行方案。

### 6.3 模型能力边界

- 角色 prompt 不能保证领域知识完整：验证 C 的 ARM 细节来自模型已有的知识 + 检索；换一个模型或一个更偏门平台，可能找不到关键规范。
- 角色 prompt 不能保证推理正确：验证 D 的审查者找到了真实仓库契约，但换任务可能漏掉；没有独立评分器证明“不会漏”。
- 角色 prompt 不能消除共享盲点：同一模型、同一训练分布、同一上下文材料，仍可能一致地错。fresh context 和“先独立重建”只降低风险，不消除。
- 角色 prompt 不能替代真实测量：所有角色都被要求标注未测量；但模型仍可能把推断写成事实，需要审查者/用户兜底。
- 角色 prompt 不能保证“不迎合”：验证 F 是一个正例，不代表所有用户压力场景都成立；需要持续用反例测试。

### 6.4 工具边界不是安全边界

架构师/审查者的 `tool-fs` 关闭了写入，但 `pwsh` 仍可执行任意命令写文件；这是为了保留侦察/测试能力而做的取舍。真正隔离需要：

- 只读 shell（受限命令集）或独立 sandbox；
- worktree/容器隔离；
- 文件系统 ACL；
- 审查者只读挂载。

当前方案明确不声称这些存在。角色 prompt 里的“不得修改代码”是行为约束，不是强制隔离。

## 7. 后续改进建议

1. **加一个决策账本工具**：`role_record` / `decision_log`，强制字段（主张、证据类型、来源、推翻条件、反对意见、修正记录），并能被下一个角色读取。当前靠文件约定，容易漏。
2. **加写作用域/工作树隔离**：让首席工程师在独立 worktree 实现，审查者只读主工作树；或给 `delegate_role` 增加 `writeScopes`，由工具层检查。当前只有 prompt 约束。
3. **加 per-role 模型路由**：在 preset 或 `delegate_role` 配置中给每个 role 一个默认 provider/model，至少让“审查者用不同模型”成为默认，而不是可选。
4. **修/确认嵌套完成通知**：在 Harness 层明确“中间层结束后后代通知是否唤醒”；如果不可靠，给 `delegate_role` 一个 `wait: true` 模式，或在技能中强制“编排者必须保活”。
5. **加激活/技能加载的自动化验收**：每次安装 bundle 后自动检查三个 preset 的 `fiberPhase`、skill catalog、工具列表；当前是人工探测。
6. **加反例测试集**：不只测试正例；加入“用户施压要求确认错误方案”“审查者被假证据误导”“工程师用测试掩盖缺陷”“架构师在新证据下辩护”等反例，统计通过率。
7. **做跨模型对照**：同一任务用 2-3 个模型跑角色，比较结论差异；不假设“不同模型=独立”，但可以测量。
8. **把 `hard-constraints` 文本抽成共享插件**：避免三份重复；或让 preset 引用同一个 bundle 内 plugin，减少维护漂移。
9. **给 skill 加载加“首步门”**：如果希望角色在实质任务上必加载技能，可在 persona 里把“第一动作”写成“先调用 skill 工具，再回答”；当前是“实质工作前”，元问题会跳过。
10. **把验证记录纳入仓库/账本**：当前验证输出在会话日志里；建议把关键测试的输入/输出摘要写入 `.dsh/engineering/` 或 bundle 的 `VALIDATION.md`，便于后续回归。

## 附录：文件清单与使用

```
F:\harness\dsh-plugins\dsh-engineering-roles\
  package.json
  cordis.patch.yml                  # 三个 preset + delegate_role + 技能提供者
  README.md                         # 安装/使用/限制
  skills\common\engineering-discipline\SKILL.md
  skills\common\engineering-team\SKILL.md
  skills\architect\system-architect\SKILL.md
  skills\architect\system-architect\references\architecture-lenses.md
  skills\architect\system-architect\references\pattern-fit.md
  skills\architect\system-architect\references\decision-record.md
  skills\lead-engineer\lead-engineer\SKILL.md
  skills\lead-engineer\lead-engineer\references\implementation-lenses.md
  skills\lead-engineer\lead-engineer\references\verification-and-performance.md
  skills\lead-engineer\lead-engineer\references\escalation-and-debugging.md
  skills\reviewer\independent-reviewer\SKILL.md
  skills\reviewer\independent-reviewer\references\review-lenses.md
  skills\reviewer\independent-reviewer\references\falsification.md
  skills\reviewer\independent-reviewer\references\finding-standard.md
```

使用：

- 直接使用：新建会话，在角色选择器选择“系统架构师”“首席工程师”或“独立技术审查专家”。
- 协作使用：在普通会话加载 `engineering-team` 技能，按其中的简报格式调用 `delegate_role`。
- 新会话首轮即应看到 `delegate_role`；已有会话若看不到，重启或新建会话。
- 卸载：`plugin_manager remove_bundle`，目标 `@local/dsh-engineering-roles`。不会修改内置 preset 或 profile 的原有 patch。
