export type PageId = 'dashboard' | 'entries' | 'accounts' | 'cards' | 'planning' | 'wealth' | 'goals' | 'journey' | 'perfil' | 'settings'
export type ModalKind = 'entry' | 'account' | 'asset' | 'goal' | 'contribution'

export type EntriesView = 'list' | 'reports'

import type { Account, Asset, Entry, Goal, State } from '../data'

/** Contrato compartilhado entre o shell e as páginas: nada de lógica financeira aqui. */
export type PageProps = {
  state: State
  go: (page: PageId, view?: EntriesView) => void
  /** Abre o registro rápido (ou leva a Contas quando ainda não há nenhuma). */
  newEntry: () => void
  open: (modal: ModalKind) => void
  editEntry: (entry: Entry | null) => void
  editAccount: (account: Account | null) => void
  editAsset: (asset: Asset | null) => void
  editGoal: (goal: Goal | null) => void
  contributeTo: (goal: Goal | null) => void
  toast: (message: string, tone?: 'success' | 'error') => void
}
