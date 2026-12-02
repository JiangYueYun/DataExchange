/**
 * Injects deployment-owned hard constraints into every assembled system prompt
 * and admits a keyword-triggered reminder with the step input that matched it.
 * Both are volatile config, so a deployment can edit or clear them without
 * remounting the plugin.
 * @module @deepseek-ai/dsh-hard-constraints
 */

import type { Context, Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { PreStepDecision } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-agent'
import { boundContextSummary, createUserMessage } from '@deepseek-ai/dsh-llm'
import type { ContextFormed, UserMessage } from '@deepseek-ai/dsh-llm'

declare module '@deepseek-ai/dsh-llm' {
  interface MessageSourceMap {
    'hard-constraints': { kind: 'hard-constraints' } & ContextFormed
  }
}

/** Stable Cordis plugin name. */
export const name = 'hard-constraints'

/** The prompt registry this plugin contributes to. */
export const inject = ['systemPrompt']

/** Block injected when `text` is left at its default. */
export const DEFAULT_TEXT = [
  '## 工作基线（硬约束，优先于任务细节）',
  '- 依据：结论标 A/B/C/D——A 官方文档或规范、B 源码与配置语义、C 实测、D 推断；C/D 不写成定论。',
  '- 复用：当有过压缩记录时，本会话历史消息是重要信息源之一，历史消息不假定为真，复用先过滤并核查后可作为信息。',
  '- 先报后改：未拿到「改」指令不动手；报告含 现象 / 证据 / 根因 / 影响面 / 止血|根治。',
  '- 精度：时间不计入取舍；问题按 P0（结果错/算法失效/不可逆）、P1（精度退化/边界不成立）、P2（仅耗时）定级。',
  '- 交付：结论 / 依据 / 影响 / 审查 四段，缺段即不合格。',
].join('\n')

/**
 * Section order kept local so the package mounts on a stock `system-prompt`
 * service: the bundle is installed independently of the Harness core and must
 * not require a centrally allocated name.
 */
const SECTION_ORDER = 50

/** One named role set: the persona prefix the persona plugin renders. */
export interface RoleSet {
  /** Human-readable name shown by the settings card. */
  readonly name: string
  /** Persona prefix text; empty falls back to the composition's persona. */
  readonly prefix: string
}

/** One named constraint set: the block and its keyword reminders. */
export interface ConstraintSet {
  /** Human-readable name shown by the settings card. */
  readonly name: string
  /** System-prompt block text. */
  readonly text: string
  /** `keyword|reminder` entries matched against the claimed step input. */
  readonly reminders: readonly string[]
}

/** Plugin configuration; the editable fields are volatile. */
export const Config = z.object({
  /** Whether the block and the reminders participate. */
  enabled: z.boolean().default(true).volatile(),
  /** Named role sets; the active one feeds the persona plugin. */
  roles: z.dict(z.object({
    /** Human-readable name shown by the settings card. */
    name: z.string().default(''),
    /** Persona prefix text. */
    prefix: z.string().default(''),
  })).default({}).volatile(),
  /** Id of the active role set. */
  activeRole: z.string().default('').volatile(),
  /** Named constraint sets; the active one feeds the block and reminders. */
  constraints: z.dict(z.object({
    /** Human-readable name shown by the settings card. */
    name: z.string().default(''),
    /** System-prompt block text. */
    text: z.string().default(DEFAULT_TEXT),
    /** `keyword|reminder` entries. */
    reminders: z.array(z.string().pattern(/^[^|]+\|.+$/)).default([]),
  })).default({}).volatile(),
  /** Id of the active constraint set. */
  activeConstraints: z.string().default('').volatile(),
  /** Legacy block used when no constraint set is active. */
  text: z.string().default(DEFAULT_TEXT).volatile(),
  /** Legacy `keyword|reminder` entries used when no constraint set is active. */
  reminders: z.array(z.string().pattern(/^[^|]+\|.+$/)).default([]).volatile(),
})

/** Resolved configuration; volatile fields stay live references for the deployment to edit. */
export interface HardConstraintsConfig {
  /** Whether the block and the reminders participate. */
  readonly enabled: Volatile<boolean>
  /** Named role sets. */
  readonly roles: Volatile<Record<string, RoleSet>>
  /** Active role set id. */
  readonly activeRole: Volatile<string>
  /** Named constraint sets. */
  readonly constraints: Volatile<Record<string, ConstraintSet>>
  /** Active constraint set id. */
  readonly activeConstraints: Volatile<string>
  /** Legacy block used when no constraint set is active. */
  readonly text: Volatile<string>
  /** Legacy reminders used when no constraint set is active. */
  readonly reminders: Volatile<string[]>
}

/**
 * Resolve the active role set.
 * @param config - resolved plugin configuration.
 * @returns the selected role, or undefined when unset or empty.
 */
export function activeRole(config: HardConstraintsConfig): RoleSet | undefined {
  const id = config.activeRole.get()
  const role = config.roles.get()[id]
  return role === undefined ? undefined : { name: role.name, prefix: role.prefix }
}

/**
 * Resolve the active constraint set, falling back to the legacy fields.
 * @param config - resolved plugin configuration.
 * @returns the active set or the legacy block and reminders.
 */
export function activeConstraints(config: HardConstraintsConfig): ConstraintSet {
  const id = config.activeConstraints.get()
  const set = config.constraints.get()[id]
  if (set !== undefined) return { name: set.name, text: set.text, reminders: set.reminders }
  return { name: 'default', text: config.text.get(), reminders: config.reminders.get() }
}

/** One parsed `keyword|reminder` entry. */
export interface Reminder {
  /** Literal text searched in the step input. */
  readonly keyword: string
  /** Model-facing reminder admitted when the keyword matches. */
  readonly text: string
}

/**
 * Parse `keyword|reminder` entries. Malformed entries are reported instead of
 * being dropped: a deployment typo must not silently disable a reminder.
 * @param entries - raw configured entries.
 * @returns the accepted entries and one diagnostic per rejected entry.
 */
export function parseReminders(entries: readonly string[]): { reminders: Reminder[]; problems: string[] } {
  const reminders: Reminder[] = []
  const problems: string[] = []
  entries.forEach((entry, index) => {
    const separator = entry.indexOf('|')
    const keyword = separator < 0 ? '' : entry.slice(0, separator).trim()
    const text = separator < 0 ? '' : entry.slice(separator + 1).trim()
    if (keyword === '' || text === '') {
      problems.push(`reminders[${index}] must be "keyword|reminder" with both sides non-empty, received ${JSON.stringify(entry)}`)
      return
    }
    reminders.push({ keyword, text })
  })
  return { reminders, problems }
}

/**
 * Text the current step's claimed human input carries. Synthetic user-role
 * messages (runtime context, other producers' notices) never seed a match.
 * @param messages - messages the loop claimed for this step.
 * @returns text blocks joined in message order.
 */
function inputText(messages: readonly UserMessage[]): string {
  return messages
    .filter(message => message.source.kind === 'user')
    .flatMap(message => message.content)
    .flatMap(block => block.type === 'text' ? [block.text] : [])
    .join('\n')
}

/**
 * First configured reminder whose keyword appears in the step input.
 * @param reminders - parsed entries in configured order.
 * @param text - claimed human input for this step.
 * @returns the matching reminder, or undefined.
 */
function matchingReminder(reminders: readonly Reminder[], text: string): Reminder | undefined {
  if (text === '') return undefined
  return reminders.find(entry => text.includes(entry.keyword))
}

/**
 * Build the logged reminder message. The `notice` form keeps it a context row
 * in the Client transcript instead of a user prompt.
 * @param reminder - matched entry whose text the model must see.
 * @returns the user-role message admitted with this step's input.
 */
function reminderMessage(reminder: Reminder): UserMessage {
  return createUserMessage({
    content: [{ type: 'text', text: reminder.text }],
    source: { kind: 'hard-constraints', form: 'notice', summary: boundContextSummary(reminder.text) },
  })
}

/**
 * Register the constraint section and the per-step keyword reminder.
 * @param ctx - plugin context with the `systemPrompt` service.
 * @param config - volatile plugin configuration.
 */
export function apply(ctx: Context, config: HardConstraintsConfig): void {
  for (const [id, set] of Object.entries(config.constraints.get())) {
    const { problems } = parseReminders(set.reminders)
    if (problems.length > 0) throw new Error(`hard-constraints[${id}]: ${problems.join('; ')}`)
  }
  const configured = parseReminders(config.reminders.get())
  if (configured.problems.length > 0) throw new Error(`hard-constraints: ${configured.problems.join('; ')}`)
  ctx.systemPrompt.variable('deployment_role', () => activeRole(config)?.prefix)
  ctx.systemPrompt.section({
    name: 'hard-constraints',
    order: SECTION_ORDER,
    interpolate: false,
    text: () => (config.enabled.get() ? activeConstraints(config).text : ''),
  })
  ctx.on('agent/pre-step', async ({ messages }, next): Promise<PreStepDecision> => {
    const decision = await next()
    if (!config.enabled.get() || decision.kind === 'reject' || messages.length === 0) return decision
    // A live edit may still be malformed; the load-time check above already
    // failed loud for composition-provided values.
    const { reminders } = parseReminders(activeConstraints(config).reminders)
    const reminder = matchingReminder(reminders, inputText(messages))
    if (reminder === undefined) return decision
    const claimed = decision.messages.findLastIndex(message => messages.includes(message))
    const index = claimed < 0 ? decision.messages.length : claimed + 1
    return { ...decision, messages: decision.messages.toSpliced(index, 0, reminderMessage(reminder)) }
  })
}
