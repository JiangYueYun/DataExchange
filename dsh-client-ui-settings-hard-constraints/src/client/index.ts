/**
 * Browser half of the hard-constraints settings page. Registers one Plugins
 * page card while the Host serves the `hard-constraints` settings namespace,
 * and binds its staged form to the shared configuration form.
 */

// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: the ctx.configForms Context merge. Cross-plugin collaboration goes
// through the service, never a value import (client bundle purity gate).
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// Type-only: the Plugins page's SlotMap merge (the 'plugins.item' entry).
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import { HardConstraintsCard } from './HardConstraintsCard.tsx'
import { HARD_CONSTRAINTS_NS, HardConstraintsCardController, type HardConstraintsSettings } from './hard-constraints-card-controller.ts'
import { de, en, es, fr, ja, pt, ru, zh, type HardConstraintsLocaleKey } from './locales.ts'

export type { HardConstraintsCardProps } from './HardConstraintsCard.tsx'
export type { HardConstraintsCardFace, HardConstraintsCardState, HardConstraintsSettings } from './hard-constraints-card-controller.ts'
export type { HardConstraintsLocaleKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** Hard-constraints settings page copy. */
    'settings.hardConstraints': HardConstraintsLocaleKey
  }
}

/** Dictionary namespace owned by this plugin. */
export const NS = 'settings.hardConstraints'

/** Required services (cordis fiber inject). */
export const inject = ['slots', 'locale', 'configForms']

/**
 * Mount the hard-constraints page while the Host serves its namespace.
 * @param ctx - the browser plugin context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'ui-settings-hard-constraints: dictionaries')
  const t = ctx.locale.bind(NS)
  const card = new HardConstraintsCardController(ctx.configForms.get<HardConstraintsSettings>(HARD_CONSTRAINTS_NS))
  ctx.effect(() => () => { card.dispose() }, 'ui-settings-hard-constraints: form subscription')
  ctx.effect(() => ctx.configForms.whileServed([HARD_CONSTRAINTS_NS], () => ctx.slots.inject('plugins.item', () => ctx.slots.register({
    name: 'plugins.item', id: 'hard-constraints', order: 25, label: () => t('title'), locale: NS, inject: () => card.inject(),
  }, HardConstraintsCard))), 'ui-settings-hard-constraints: page')
}
