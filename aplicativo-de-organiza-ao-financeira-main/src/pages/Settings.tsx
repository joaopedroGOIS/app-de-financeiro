import { useState } from 'react'
import { Download, LogOut } from 'lucide-react'
import { CategoryManager } from '../CategoryManager'
import type { State } from '../data'
import { EffectsPreview } from '../EffectsPreview'
import type { ThemeMode } from '../theme'
import { Button, Card, CardHeader, InlineError, ThemeSelector } from '../ui'

export function SettingsPage({ state, mode, onTheme, onRename, onCategories, onExport, onLogout, error }: {
  state: State
  mode: ThemeMode
  onTheme: (mode: ThemeMode) => void
  onRename: (name: string) => Promise<boolean>
  onCategories: () => Promise<void>
  onExport: () => void
  onLogout: () => Promise<void>
  error: string
}) {
  const [name, setName] = useState(state.user.name), [pending, setPending] = useState(false)
  const changed = name.trim() !== '' && name.trim() !== state.user.name
  return (
    <div className="two-columns">
      <div className="stack">
        <Card>
          <CardHeader title="Sua conta" description={state.user.email} />
          <form className="form" onSubmit={async event => { event.preventDefault(); setPending(true); try { await onRename(name.trim()) } finally { setPending(false) } }}>
            <label>Como podemos chamar você?
              <input required maxLength={50} autoComplete="name" value={name} onChange={event => setName(event.target.value)} />
            </label>
            {error && <InlineError>{error}</InlineError>}
            <Button type="submit" variant="secondary" disabled={!changed || pending}>{pending ? 'Salvando...' : 'Salvar nome'}</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title="Aparência" />
          <ThemeSelector mode={mode} onChange={onTheme} />
          <details className="more-details"><summary>Ver as animações de recompensa</summary><EffectsPreview /></details>
        </Card>
        <Card>
          <CardHeader title="Seus dados" description="Só você vê o que registra aqui. Não há conexão com bancos." />
          <div className="button-row">
            <Button variant="outline" onClick={onExport}><Download size={17} />Exportar CSV</Button>
            <Button variant="outline" onClick={() => void onLogout()}><LogOut size={17} />Sair da conta</Button>
          </div>
        </Card>
      </div>
      <Card>
        <CategoryManager categories={state.categories ?? []} subcategories={state.subcategories ?? []} onUpdated={onCategories} />
      </Card>
    </div>
  )
}
