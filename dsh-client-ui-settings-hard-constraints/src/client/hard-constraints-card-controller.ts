/** The hard-constraints page's staged role and constraint libraries. */

import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { SettingsFormScope, SettingsFormShell } from '@deepseek-ai/dsh-client-ui-primitives/client'

/**
 * Namespace of the Host plugin's user-owned settings. Spelled here rather than
 * imported: a client package must not depend on a Host package.
 */
export const HARD_CONSTRAINTS_NS = 'hard-constraints'

/** One role set in the page's draft. */
export interface RoleEntry {
  /** Stable key inside the `roles` record. */
  readonly id: string
  /** Human-readable name. */
  readonly name: string
  /** Persona prefix text. */
  readonly prefix: string
}

/** One constraint set in the page's draft. */
export interface ConstraintEntry {
  /** Stable key inside the `constraints` record. */
  readonly id: string
  /** Human-readable name. */
  readonly name: string
  /** System-prompt block text. */
  readonly text: string
  /** Raw `keyword|reminder` lines. */
  readonly reminders: string
}

/** The wire section this page edits. */
export interface HardConstraintsSettings {
  /** Whether the block and the reminders participate. */
  enabled?: boolean
  /** Named role sets. */
  roles?: Record<string, { name?: string; prefix?: string }>
  /** Active role set id. */
  activeRole?: string
  /** Named constraint sets. */
  constraints?: Record<string, { name?: string; text?: string; reminders?: string[] }>
  /** Active constraint set id. */
  activeConstraints?: string
  /** Legacy block used when no constraint set is active. */
  text?: string
  /** Legacy reminders used when no constraint set is active. */
  reminders?: string[]
}

/** What the page renders. */
export interface HardConstraintsCardState extends SettingsFormShell {
  /** Whether the block and reminders participate. */
  enabled: boolean
  /** Every role set, in stored order. */
  roles: readonly RoleEntry[]
  /** Active role set id, or empty when none exists. */
  activeRole: string
  /** Every constraint set, in stored order. */
  constraints: readonly ConstraintEntry[]
  /** Active constraint set id, or empty when none exists. */
  activeConstraints: string
}

/** Actions the page's slot entry injects. */
export interface HardConstraintsCardFace {
  hooks: {
    /** Page snapshot bound by the renderer as useHardConstraintsCard. */
    hardConstraintsCard: SnapshotStore<HardConstraintsCardState>
  }
  /** Write every staged edit. */
  save: () => void
  /** Drop every staged edit. */
  discard: () => void
  /** Toggle the block and reminders. */
  setEnabled: (value: boolean) => void
  /** Select the active role set. */
  selectRole: (id: string) => void
  /** Append a named empty role set and make it active. */
  addRole: (name: string) => void
  /** Copy the active role set under a new name. */
  duplicateRole: (name: string) => void
  /** Remove the active role set. */
  deleteRole: () => void
  /** Edit the active role set. */
  editRole: (patch: { name?: string; prefix?: string }) => void
  /** Select the active constraint set. */
  selectConstraints: (id: string) => void
  /** Append a named empty constraint set and make it active. */
  addConstraints: (name: string) => void
  /** Copy the active constraint set under a new name. */
  duplicateConstraints: (name: string) => void
  /** Remove the active constraint set. */
  deleteConstraints: () => void
  /** Edit the active constraint set. */
  editConstraints: (patch: { name?: string; text?: string; reminders?: string }) => void
}

/** One staged library. */
interface Draft {
  enabled: boolean
  roles: RoleEntry[]
  activeRole: string
  constraints: ConstraintEntry[]
  activeConstraints: string
}

/** One path operation accepted by the shared configuration form. */
type SettingsPathOp = Parameters<SettingsFormScope<HardConstraintsSettings>['mutate']>[0][number]

/**
 * Whether every nonempty reminder line has the `keyword|reminder` shape.
 * @param text - raw textarea value.
 * @returns true when a save may proceed.
 */
function validReminders(text: string): boolean {
  return text.split('\n').some(line => line.trim() !== '')
    ? text.split('\n').map(line => line.trim()).filter(line => line !== '').every((line) => {
      const separator = line.indexOf('|')
      return separator > 0 && line.slice(separator + 1).trim() !== ''
    })
    : true
}

/**
 * Split reminder lines into the stored entries.
 * @param text - raw textarea value.
 * @returns trimmed entries, or undefined for a malformed line.
 */
function reminderEntries(text: string): string[] | undefined {
  const entries = text.split('\n').map(line => line.trim()).filter(line => line !== '')
  return entries.every((line) => {
    const separator = line.indexOf('|')
    return separator > 0 && line.slice(separator + 1).trim() !== ''
  }) ? entries : undefined
}

/** Bridges the `hard-constraints` scope onto the page's staged libraries. */
export class HardConstraintsCardController {
  private draft: Draft
  private baseline: number | undefined
  private dirty = false
  private saving = false
  private failed = false
  private readonly store: SnapshotStore<HardConstraintsCardState>
  private readonly unsubscribe: () => void

  /** @param scope - the bound settings scope for the `hard-constraints` namespace. */
  constructor(private readonly scope: SettingsFormScope<HardConstraintsSettings>) {
    this.draft = this.seed()
    this.baseline = this.scope.getSnapshot().revision
    this.store = createSnapshotStore<HardConstraintsCardState>(this.projection())
    this.unsubscribe = this.scope.subscribe(() => {
      if (this.dirty || this.saving) return
      this.draft = this.seed()
      this.baseline = this.scope.getSnapshot().revision
      this.publish()
    })
  }

  private seed(): Draft {
    const value = this.scope.getSnapshot().value ?? {}
    const roles = Object.entries(value.roles ?? {}).map(([id, role]) => ({
      id,
      name: role?.name ?? '',
      prefix: role?.prefix ?? '',
    }))
    const constraints = Object.entries(value.constraints ?? {}).map(([id, set]) => ({
      id,
      name: set?.name ?? '',
      text: set?.text ?? '',
      reminders: (set?.reminders ?? []).join('\n'),
    }))
    if (constraints.length === 0) {
      constraints.push({
        id: 'default',
        name: '',
        text: value.text ?? '',
        reminders: (value.reminders ?? []).join('\n'),
      })
    }
    const activeRole = value.activeRole !== undefined && roles.some(role => role.id === value.activeRole)
      ? value.activeRole
      : roles[0]?.id ?? ''
    const activeConstraints = value.activeConstraints !== undefined
      && constraints.some(set => set.id === value.activeConstraints)
      ? value.activeConstraints
      : constraints[0]?.id ?? ''
    return { enabled: value.enabled ?? true, roles, activeRole, constraints, activeConstraints }
  }

  private projection(): HardConstraintsCardState {
    const snapshot = this.scope.getSnapshot()
    return {
      available: snapshot.status === 'ready',
      writable: snapshot.writable,
      dirty: this.dirty,
      invalid: !this.draft.constraints.every(set => validReminders(set.reminders)),
      saving: this.saving,
      failed: this.failed,
      enabled: this.draft.enabled,
      roles: this.draft.roles,
      activeRole: this.draft.activeRole,
      constraints: this.draft.constraints,
      activeConstraints: this.draft.activeConstraints,
    }
  }

  private publish(): void {
    this.store.set(this.projection())
  }

  private touch(): void {
    this.dirty = true
    this.failed = false
    this.publish()
  }

  /**
   * Write every staged edit in one revision-fenced mutation.
   * @returns settlement after the Host accepted or refused the write.
   */
  async save(): Promise<void> {
    const snapshot = this.scope.getSnapshot()
    if (this.saving || !this.dirty || !snapshot.writable || this.projection().invalid) return
    this.saving = true
    this.failed = false
    this.publish()
    try {
      const constraints = Object.fromEntries(this.draft.constraints.map(set => [set.id, {
        name: set.name,
        text: set.text,
        reminders: reminderEntries(set.reminders) ?? [],
      }]))
      const ops: SettingsPathOp[] = [
        { op: 'set', path: ['enabled'], value: this.draft.enabled },
        { op: 'set', path: ['roles'], value: Object.fromEntries(this.draft.roles.map(role => [role.id, { name: role.name, prefix: role.prefix }])) },
        { op: 'set', path: ['activeRole'], value: this.draft.activeRole },
        { op: 'set', path: ['constraints'], value: constraints },
        { op: 'set', path: ['activeConstraints'], value: this.draft.activeConstraints },
      ]
      const landed = await this.scope.mutate(ops, this.baseline)
      if (landed) {
        this.dirty = false
        this.draft = this.seed()
        this.baseline = this.scope.getSnapshot().revision
      }
      this.failed = !landed
    } catch (_error) {
      this.failed = true
    } finally {
      this.saving = false
      this.publish()
    }
  }

  /** Drop every staged edit. */
  discard(): void {
    if (!this.dirty && !this.failed) return
    this.draft = this.seed()
    this.dirty = false
    this.failed = false
    this.baseline = this.scope.getSnapshot().revision
    this.publish()
  }

  /**
   * Build the face the page's slot registration injects.
   * @returns the page's snapshot and its actions.
   */
  inject(): HardConstraintsCardFace {
    return {
      hooks: { hardConstraintsCard: this.store },
      save: () => { void this.save() },
      discard: () => { this.discard() },
      setEnabled: (value) => {
        this.draft.enabled = value
        this.touch()
      },
      selectRole: (id) => {
        if (!this.draft.roles.some(role => role.id === id)) return
        this.draft.activeRole = id
        this.touch()
      },
      addRole: (name) => {
        const id = this.nextId('role', this.draft.roles.map(role => role.id))
        this.draft.roles = [...this.draft.roles, { id, name, prefix: '' }]
        this.draft.activeRole = id
        this.touch()
      },
      duplicateRole: (name) => {
        const source = this.draft.roles.find(role => role.id === this.draft.activeRole)
        if (source === undefined) return
        const id = this.nextId('role', this.draft.roles.map(role => role.id))
        this.draft.roles = [...this.draft.roles, { id, name, prefix: source.prefix }]
        this.draft.activeRole = id
        this.touch()
      },
      deleteRole: () => {
        const remaining = this.draft.roles.filter(role => role.id !== this.draft.activeRole)
        this.draft.roles = remaining
        this.draft.activeRole = remaining[0]?.id ?? ''
        this.touch()
      },
      editRole: (patch) => {
        const active = this.draft.activeRole
        this.draft.roles = this.draft.roles.map(role => role.id === active ? { ...role, ...patch } : role)
        this.touch()
      },
      selectConstraints: (id) => {
        if (!this.draft.constraints.some(set => set.id === id)) return
        this.draft.activeConstraints = id
        this.touch()
      },
      addConstraints: (name) => {
        const id = this.nextId('constraint', this.draft.constraints.map(set => set.id))
        this.draft.constraints = [...this.draft.constraints, { id, name, text: '', reminders: '' }]
        this.draft.activeConstraints = id
        this.touch()
      },
      duplicateConstraints: (name) => {
        const source = this.draft.constraints.find(set => set.id === this.draft.activeConstraints)
        if (source === undefined) return
        const id = this.nextId('constraint', this.draft.constraints.map(set => set.id))
        this.draft.constraints = [...this.draft.constraints, { id, name, text: source.text, reminders: source.reminders }]
        this.draft.activeConstraints = id
        this.touch()
      },
      deleteConstraints: () => {
        const remaining = this.draft.constraints.filter(set => set.id !== this.draft.activeConstraints)
        this.draft.constraints = remaining
        this.draft.activeConstraints = remaining[0]?.id ?? ''
        this.touch()
      },
      editConstraints: (patch) => {
        const active = this.draft.activeConstraints
        this.draft.constraints = this.draft.constraints.map(set => set.id === active ? { ...set, ...patch } : set)
        this.touch()
      },
    }
  }

  /** Release accepted-value subscriptions. */
  dispose(): void {
    this.unsubscribe()
  }

  private nextId(prefix: string, ids: readonly string[]): string {
    let index = 1
    while (ids.includes(`${prefix}-${index}`)) index++
    return `${prefix}-${index}`
  }
}
