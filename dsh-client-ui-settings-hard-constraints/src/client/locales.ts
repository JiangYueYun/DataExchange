/** Locale bundles for the hard-constraints settings page. */

import type { SettingsFormLabels } from '@deepseek-ai/dsh-client-ui-primitives/client'

/** Locale keys the page renders. */
/** Locale keys the library selectors, set actions, and names render. */
type AddedKey =
  | 'rolesTitle' | 'roleName' | 'rolePrefix' | 'rolePrefixHint'
  | 'constraintsTitle' | 'constraintName'
  | 'addRole' | 'addConstraint' | 'duplicateSet' | 'deleteSet'
  | 'newRoleName' | 'newConstraintName' | 'defaultSetName' | 'noRoles' | 'noConstraints'

/** Locale keys the hard-constraints page renders. */
export type HardConstraintsLocaleKey =
  | 'title' | 'description' | 'enabled' | 'enabledHint'
  | 'text' | 'textHint' | 'reminders' | 'remindersHint' | 'invalidReminders'
  | 'readOnly' | 'unavailable' | 'save' | 'saving' | 'saveFailed'
  | AddedKey

const shared: Record<AddedKey, string> = {
  rolesTitle: 'Role sets',
  roleName: 'Role name',
  rolePrefix: 'Role prompt',
  rolePrefixHint: 'Empty falls back to the composition persona.',
  constraintsTitle: 'Hard constraint sets',
  constraintName: 'Set name',
  addRole: 'Add role',
  addConstraint: 'Add set',
  duplicateSet: 'Duplicate',
  deleteSet: 'Delete',
  newRoleName: 'New role',
  newConstraintName: 'New set',
  defaultSetName: 'Default',
  noRoles: 'No role set yet.',
  noConstraints: 'No constraint set yet.',
}

const zhShared: Record<AddedKey, string> = {
  rolesTitle: '角色组',
  roleName: '角色名称',
  rolePrefix: '角色提示词',
  rolePrefixHint: '留空则使用组合自身的 persona。',
  constraintsTitle: '硬约束组',
  constraintName: '组名称',
  addRole: '新增角色',
  addConstraint: '新增硬约束',
  duplicateSet: '复制',
  deleteSet: '删除',
  newRoleName: '新角色',
  newConstraintName: '新硬约束',
  defaultSetName: '默认',
  noRoles: '还没有角色组。',
  noConstraints: '还没有硬约束组。',
}

/** English copy. */
export const en: Record<HardConstraintsLocaleKey, string> = {
  ...shared,
  title: 'Hard constraints',
  description: 'Edit the prompt block injected into every request and its keyword reminders.',
  enabled: 'Inject the block',
  enabledHint: 'Turn off to compare model behavior without this block.',
  text: 'Injected block',
  textHint: 'Clearing this field writes an empty block; it stays empty instead of reverting to the built-in default.',
  reminders: 'Keyword reminders',
  remindersHint: 'One per line as keyword|reminder. The reminder is admitted with the prompt that contains its keyword.',
  invalidReminders: 'Every line must be keyword|reminder with both sides non-empty.',
  readOnly: 'This deployment stores settings read-only.',
  unavailable: 'This plugin is not loaded, so it cannot be configured right now.',
  save: 'Save',
  saving: 'Saving…',
  saveFailed: 'The deployment did not accept these values; they were left for you to correct.',
}

/** Simplified Chinese copy. */
export const zh: Record<HardConstraintsLocaleKey, string> = {
  ...zhShared,
  title: '硬约束',
  description: '编辑注入每个请求的提示段落及其关键词提醒。',
  enabled: '注入该段落',
  enabledHint: '关闭后可作为对照，判断该段落是否改变了模型行为。',
  text: '注入文本',
  textHint: '清空后写入空段落，不会回退到内置默认值。',
  reminders: '关键词提醒',
  remindersHint: '每行一条，格式为 关键词|提醒。提醒随命中关键词的那条输入一起进入本步请求。',
  invalidReminders: '每行必须是 关键词|提醒，且两侧都不为空。',
  readOnly: '本部署的设置为只读。',
  unavailable: '该插件当前未加载，暂时无法配置。',
  save: '保存',
  saving: '保存中…',
  saveFailed: '本部署没有接受这些值，已保留供你修改。',
}

/** Japanese copy, checked against the English keys. */
export const ja = {
  ...shared,
  title: 'ハード制約',
  description: 'すべてのリクエストに注入されるプロンプトブロックとキーワード通知を編集します。',
  enabled: 'ブロックを注入する',
  enabledHint: 'オフにすると、このブロックなしのモデル動作と比較できます。',
  text: '注入するブロック',
  textHint: '空にすると空のブロックが書き込まれ、組み込みの既定値には戻りません。',
  reminders: 'キーワード通知',
  remindersHint: '1 行 1 件で キーワード|通知。キーワードを含む入力と同じステップで通知されます。',
  invalidReminders: '各行は キーワード|通知 の形式で、両側を空にできません。',
  readOnly: 'このデプロイメントでは設定は読み取り専用で保存されます。',
  unavailable: 'このプラグインは読み込まれていないため、現在設定できません。',
  save: '保存',
  saving: '保存中…',
  saveFailed: 'デプロイがこれらの値を受け付けませんでした。修正のために残されています。',
} satisfies Record<keyof typeof en, string>

/** Spanish dictionary, checked against the English keys. */
export const es = {
  ...shared,
  title: 'Restricciones',
  description: 'Edite el bloque de prompt inyectado en cada solicitud y sus avisos por palabra clave.',
  enabled: 'Inyectar el bloque',
  enabledHint: 'Desactívelo para comparar el comportamiento del modelo sin este bloque.',
  text: 'Bloque inyectado',
  textHint: 'Borrar este campo escribe un bloque vacío; no vuelve al valor predeterminado integrado.',
  reminders: 'Avisos por palabra clave',
  remindersHint: 'Uno por línea como palabra|aviso. El aviso se admite con la entrada que contiene su palabra.',
  invalidReminders: 'Cada línea debe ser palabra|aviso con ambos lados no vacíos.',
  readOnly: 'Esta implementación almacena configuraciones de solo lectura.',
  unavailable: 'Este complemento no está cargado, por lo que no se puede configurar en este momento.',
  save: 'Guardar',
  saving: 'Guardando…',
  saveFailed: 'El despliegue no aceptó estos valores; quedaron para que usted los corrigiera.',
} satisfies Record<keyof typeof en, string>

/** French dictionary, checked against the English keys. */
export const fr = {
  ...shared,
  title: 'Contraintes',
  description: 'Modifiez le bloc de prompt injecté dans chaque requête et ses rappels par mot-clé.',
  enabled: 'Injecter le bloc',
  enabledHint: 'Désactivez pour comparer le comportement du modèle sans ce bloc.',
  text: 'Bloc injecté',
  textHint: 'Effacer ce champ écrit un bloc vide ; il ne revient pas à la valeur par défaut intégrée.',
  reminders: 'Rappels par mot-clé',
  remindersHint: "Un par ligne sous la forme mot-clé|rappel. Le rappel est admis avec l'entrée qui contient son mot-clé.",
  invalidReminders: 'Chaque ligne doit être mot-clé|rappel avec les deux côtés non vides.',
  readOnly: 'Ce déploiement stocke les paramètres en lecture seule.',
  unavailable: "Ce plugin n'est pas chargé, il ne peut donc pas être configuré pour le moment.",
  save: 'Enregistrer',
  saving: 'Sauvegarde…',
  saveFailed: "Le déploiement n'a pas accepté ces valeurs ; ils vous ont été laissés à corriger.",
} satisfies Record<keyof typeof en, string>

/** German dictionary, checked against the English keys. */
export const de = {
  ...shared,
  title: 'Harte Vorgaben',
  description: 'Bearbeiten Sie den in jede Anfrage injizierten Promptblock und seine Stichwort-Hinweise.',
  enabled: 'Block injizieren',
  enabledHint: 'Ausschalten, um das Modellverhalten ohne diesen Block zu vergleichen.',
  text: 'Injizierter Block',
  textHint: 'Leeren schreibt einen leeren Block; der integrierte Standardwert wird nicht wiederhergestellt.',
  reminders: 'Stichwort-Hinweise',
  remindersHint: 'Einer pro Zeile als Stichwort|Hinweis. Der Hinweis wird mit der Eingabe aufgenommen, die sein Stichwort enthält.',
  invalidReminders: 'Jede Zeile muss Stichwort|Hinweis sein, beide Seiten nicht leer.',
  readOnly: 'Diese Bereitstellung speichert Einstellungen schreibgeschützt.',
  unavailable: 'Dieses Plugin ist nicht geladen und kann daher derzeit nicht konfiguriert werden.',
  save: 'Speichern',
  saving: 'Speichern…',
  saveFailed: 'Die Bereitstellung hat diese Werte nicht akzeptiert. Sie mussten sie korrigieren.',
} satisfies Record<keyof typeof en, string>

/** Russian dictionary, checked against the English keys. */
export const ru = {
  ...shared,
  title: 'Ограничения',
  description: 'Редактируйте блок промпта, внедряемый в каждый запрос, и напоминания по ключевым словам.',
  enabled: 'Внедрять блок',
  enabledHint: 'Отключите, чтобы сравнить поведение модели без этого блока.',
  text: 'Внедряемый блок',
  textHint: 'Очистка записывает пустой блок; встроенное значение по умолчанию не восстанавливается.',
  reminders: 'Напоминания по ключевым словам',
  remindersHint: 'Одно в строке в виде слово|напоминание. Напоминание добавляется к тому вводу, где встречается слово.',
  invalidReminders: 'Каждая строка должна быть слово|напоминание, обе части непустые.',
  readOnly: 'В этом развертывании параметры сохраняются только для чтения.',
  unavailable: 'Этот плагин не загружен, поэтому его невозможно настроить прямо сейчас.',
  save: 'Сохранить',
  saving: 'Сохранение…',
  saveFailed: 'Развертывание не приняло эти значения; их оставили вам на исправление.',
} satisfies Record<keyof typeof en, string>

/** Portuguese dictionary, checked against the English keys. */
export const pt = {
  ...shared,
  title: 'Restrições',
  description: 'Edite o bloco de prompt injetado em cada solicitação e seus avisos por palavra-chave.',
  enabled: 'Injetar o bloco',
  enabledHint: 'Desative para comparar o comportamento do modelo sem este bloco.',
  text: 'Bloco injetado',
  textHint: 'Limpar este campo grava um bloco vazio; ele não volta ao padrão embutido.',
  reminders: 'Avisos por palavra-chave',
  remindersHint: 'Um por linha como palavra|aviso. O aviso é admitido com a entrada que contém sua palavra.',
  invalidReminders: 'Cada linha deve ser palavra|aviso com ambos os lados não vazios.',
  readOnly: 'Esta implantação armazena configurações somente leitura.',
  unavailable: 'Este plugin não está carregado, portanto não pode ser configurado agora.',
  save: 'Salvar',
  saving: 'Salvando…',
  saveFailed: 'A implantação não aceitou esses valores; eles foram deixados para você corrigir.',
} satisfies Record<keyof typeof en, string>

/**
 * The form frame's copy, read from this page's dictionary.
 * @param t - the page's locale reader.
 * @returns the labels the shared settings form renders.
 */
export function formLabels(t: (key: HardConstraintsLocaleKey) => string): SettingsFormLabels {
  return { unavailable: t('unavailable'), readOnly: t('readOnly'), saveFailed: t('saveFailed'), save: t('save'), saving: t('saving') }
}
