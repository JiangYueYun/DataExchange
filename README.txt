硬约束插件（多角色 / 多硬约束库）
================================

DeepSeek Harness 硬约束插件：向每次模型请求注入部署方提示段落、按关键词准入提醒，
并提供插件页卡片管理多套「角色组」与「硬约束组」，可随时切换活动组，无需重挂载。

目录
----
dsh-hard-constraints/                    Host 实现包（提示段落 + 提醒准入 + 角色变量）
  src/index.ts                           插件源码（Config / 段落 / pre-step 提醒 / deployment_role 变量）
  package.json
  README.txt / README.zh.txt             英文 / 中文文档（原文为 .md，本机 DLP 加密，此处存明文 .txt）

dsh-client-ui-settings-hard-constraints/ Web 设置卡片（插件页 → 内置插件配置 → 硬约束）
  src/client/                            卡片、控制器、样式、词典（8 语言）
  tsconfig.json / tsdown.config.ts
  README.txt / README.zh.txt

dsh-hard-constraints-bundle/             组合包：一条 patch 同时挂载 Host 行与卡片行
  cordis.patch.yml
  package.json
  src/index.ts
  README.txt / README.zh.txt

配套改动（本仓库 dsh 主干，随插件一起用）
----------------------------------------
1. packages/preset/persona：前缀 section 改为组装时求值的 provider——
   读 system-prompt 变量 deployment_role；有值且非空则用角色 prefix，否则回退 config.prefix。
   未注册该变量时行为与旧版完全一致。
2. packages/core/system-prompt：新增 variableValue(name, context)——
   沿作用域链读取单个变量 provider，不组装段落；scoped provider 遮蔽全局。
3. 移除 system-prompt SECTION_ORDERS 的 HARD_CONSTRAINTS 常量（改用包内 order 50）。

安装（目标机，DSH 同版本 0.2.2-rc.x）
--------------------------------------
方式 A：三个包都发到 npm / 私有 registry 后
  dsh plugin --profile web add @deepseek-ai/dsh-hard-constraints-bundle

方式 B：离线（三个 tarball 同目录）
  profile 的 package.json dependencies 写三个 file: 依赖：
    @deepseek-ai/dsh-hard-constraints            file:.../deepseek-ai-dsh-hard-constraints-<v>.tgz
    @deepseek-ai/dsh-client-ui-settings-hard-constraints file:.../deepseek-ai-dsh-client-ui-settings-hard-constraints-<v>.tgz
    @deepseek-ai/dsh-hard-constraints-bundle     file:.../deepseek-ai-dsh-hard-constraints-bundle-<v>.tgz
  同时 profile 的 pnpm-workspace.yaml 写 overrides，把 bundle 的两个实现依赖指向同目录 tarball：
    overrides:
      '@deepseek-ai/dsh-hard-constraints': 'file:...'
      '@deepseek-ai/dsh-client-ui-settings-hard-constraints': 'file:...'
  dsh.profile.bundles 追加 @deepseek-ai/dsh-hard-constraints-bundle；pnpm install；重启 dsh web。

方式 C：从本仓库目录直接 link（与 dsh 主干同一 checkout 时不需要，主干已包含全部源码）

配置示例（profile patch 顶层行，不要放进 insert: 组）
------------------------------------------------------
- id: hard-constraints
  name: '@deepseek-ai/dsh-hard-constraints'
  config:
    enabled: true
    roles:
      architect:
        name: Architect
        prefix: You are a blunt senior embedded systems architect.
    activeRole: architect
    constraints:
      baseline:
        name: 工作基线
        text: |
          ## 工作基线（硬约束，优先于任务细节）
          - ...
    reminders 旧字段 / text 旧字段仅在没有活动组时生效
    activeConstraints: baseline

关键事实（实测核对过）
----------------------
* 卡片要能编辑该行，行必须是 profile patch 的顶层行；放在 insert: 组里
  会被 settings 保存路径以 home patch 覆盖为由拒绝（settings/rejected）。
* 角色组覆盖的是已挂载的 persona 行（standard preset 内），不是根
  system-prompt.personaPrefix——后者在 root scope 注册，会被 preset 的
  persona 在 agent scope 遮蔽。
* 段落顺序为包内常量 50（部署 persona 之后、计划/工具指引之前），
  不依赖核心的具名 order，stock system-prompt 也能挂。
* 提醒匹配只看当前步 claim 到的 source.kind === 'user' 消息，字面子串。
* 提醒是 user/message（form: notice），Chat 渲染为上下文行；可从 Session 日志重建。

版本
----
0.2.2-rc.3  多套角色/硬约束库 + 活动组切换 + deployment_role 变量 + persona provider 化