/** The hard-constraints settings page on the Plugins page. */

import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import { SettingsForm } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { HardConstraintsCardFace } from './hard-constraints-card-controller.ts'
import { formLabels } from './locales.ts'
import css from './HardConstraintsCard.module.css'

/** Props the renderer binds for the hard-constraints page. */
export type HardConstraintsCardProps =
  PropsRuntime<'plugins.item'>
  & PropsLocale<'settings.hardConstraints'>
  & InjectFace<HardConstraintsCardFace>

/**
 * Render the hard-constraints page: its one-liner, or the role and constraint
 * libraries with the active selection and its editable set.
 * @param props - the view asked for, locale copy, the form snapshot, and its actions.
 * @returns the one-liner, or the settings form.
 */
export function HardConstraintsCard(props: HardConstraintsCardProps) {
  const { t } = props
  const state = props.useHardConstraintsCard(snapshot => snapshot)
  const activeRole = state.roles.find(role => role.id === state.activeRole)
  const activeConstraints = state.constraints.find(set => set.id === state.activeConstraints)
  if (props.view === 'summary') return t('description')
  return (
    <SettingsForm labels={formLabels(t)} state={state} onSave={props.save} onDiscard={props.discard}>
      <div className={css.group}>
        <label className={css.checkbox}>
          <input
            type="checkbox"
            checked={state.enabled}
            disabled={!state.writable}
            onChange={(event) => { props.setEnabled(event.target.checked) }}
          />
          {t('enabled')}
        </label>
        <p className={css.hint}>{t('enabledHint')}</p>
      </div>

      <div className={css.group}>
        <div className={css.setHead}>
          <label className={css.label} htmlFor="plugin-config-hard-constraints-role">{t('rolesTitle')}</label>
          <div className={css.actions}>
            <button type="button" className={css.button} disabled={!state.writable} onClick={() => { props.addRole(t('newRoleName')) }}>
              {t('addRole')}
            </button>
            <button type="button" className={css.button} disabled={!state.writable || activeRole === undefined} onClick={() => { props.duplicateRole(t('newRoleName')) }}>
              {t('duplicateSet')}
            </button>
            <button type="button" className={css.button} disabled={!state.writable || activeRole === undefined} onClick={() => { props.deleteRole() }}>
              {t('deleteSet')}
            </button>
          </div>
        </div>
        <select
          id="plugin-config-hard-constraints-role"
          className={css.select}
          value={state.activeRole}
          disabled={!state.writable || state.roles.length === 0}
          onChange={(event) => { props.selectRole(event.target.value) }}
        >
          {state.roles.length === 0
            ? <option value="">{t('noRoles')}</option>
            : state.roles.map(role => <option key={role.id} value={role.id}>{role.name === '' ? role.id : role.name}</option>)}
        </select>
        {activeRole === undefined ? null : (
          <>
            <label className={css.label} htmlFor="plugin-config-hard-constraints-role-name">{t('roleName')}</label>
            <input
              id="plugin-config-hard-constraints-role-name"
              className={css.input}
              value={activeRole.name}
              disabled={!state.writable}
              onChange={(event) => { props.editRole({ name: event.target.value }) }}
            />
            <label className={css.label} htmlFor="plugin-config-hard-constraints-role-prefix">{t('rolePrefix')}</label>
            <textarea
              id="plugin-config-hard-constraints-role-prefix"
              className={css.textarea}
              rows={8}
              value={activeRole.prefix}
              disabled={!state.writable}
              aria-describedby="plugin-config-hard-constraints-role-prefix-hint"
              onChange={(event) => { props.editRole({ prefix: event.target.value }) }}
            />
            <p id="plugin-config-hard-constraints-role-prefix-hint" className={css.hint}>{t('rolePrefixHint')}</p>
          </>
        )}
      </div>

      <div className={css.group}>
        <div className={css.setHead}>
          <label className={css.label} htmlFor="plugin-config-hard-constraints-set">{t('constraintsTitle')}</label>
          <div className={css.actions}>
            <button type="button" className={css.button} disabled={!state.writable} onClick={() => { props.addConstraints(t('newConstraintName')) }}>
              {t('addConstraint')}
            </button>
            <button type="button" className={css.button} disabled={!state.writable || activeConstraints === undefined} onClick={() => { props.duplicateConstraints(t('newConstraintName')) }}>
              {t('duplicateSet')}
            </button>
            <button type="button" className={css.button} disabled={!state.writable || activeConstraints === undefined} onClick={() => { props.deleteConstraints() }}>
              {t('deleteSet')}
            </button>
          </div>
        </div>
        <select
          id="plugin-config-hard-constraints-set"
          className={css.select}
          value={state.activeConstraints}
          disabled={!state.writable || state.constraints.length === 0}
          onChange={(event) => { props.selectConstraints(event.target.value) }}
        >
          {state.constraints.length === 0
            ? <option value="">{t('noConstraints')}</option>
            : state.constraints.map(set => <option key={set.id} value={set.id}>{set.name === '' ? t('defaultSetName') : set.name}</option>)}
        </select>
        {activeConstraints === undefined ? null : (
          <>
            <label className={css.label} htmlFor="plugin-config-hard-constraints-set-name">{t('constraintName')}</label>
            <input
              id="plugin-config-hard-constraints-set-name"
              className={css.input}
              value={activeConstraints.name}
              disabled={!state.writable}
              onChange={(event) => { props.editConstraints({ name: event.target.value }) }}
            />
            <label className={css.label} htmlFor="plugin-config-hard-constraints-text">{t('text')}</label>
            <textarea
              id="plugin-config-hard-constraints-text"
              className={css.textarea}
              rows={8}
              value={activeConstraints.text}
              disabled={!state.writable}
              aria-describedby="plugin-config-hard-constraints-text-hint"
              onChange={(event) => { props.editConstraints({ text: event.target.value }) }}
            />
            <p id="plugin-config-hard-constraints-text-hint" className={css.hint}>{t('textHint')}</p>
            <label className={css.label} htmlFor="plugin-config-hard-constraints-reminders">{t('reminders')}</label>
            <textarea
              id="plugin-config-hard-constraints-reminders"
              className={css.textarea}
              rows={4}
              value={activeConstraints.reminders}
              disabled={!state.writable}
              aria-invalid={state.invalid || undefined}
              aria-describedby="plugin-config-hard-constraints-reminders-hint"
              onChange={(event) => { props.editConstraints({ reminders: event.target.value }) }}
            />
            <p
              id="plugin-config-hard-constraints-reminders-hint"
              className={state.invalid ? css.invalid : css.hint}
            >
              {state.invalid ? t('invalidReminders') : t('remindersHint')}
            </p>
          </>
        )}
      </div>
    </SettingsForm>
  )
}
