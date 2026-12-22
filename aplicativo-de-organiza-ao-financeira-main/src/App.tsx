import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { ArrowLeftRight, CalendarCheck, CreditCard, Ellipsis, Gem, House, Landmark, Map as MapIcon, Plus, Search, Settings, Target, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api, ApiError, currency, dateToday, hasSession, json, monthName, monthShift, setSessionToken, signed } from './data'
import { initializeRecovery, leaveRecovery } from './data'
import type { Account, Analysis, Asset, Entry, Goal, State } from './data'
import { confirmedRewardEffect, enqueueRewardEffect, RewardCelebration } from './ActionEffects'
import type { RewardEffect } from './ActionEffects'
import { AvatarFigure } from './avatar/Avatar'
import { equippedOf } from './avatar/look'
import { PlayerChip } from './components/RpgHud'
import { cosmetic } from './cosmetics'
import { AccountForm, AssetForm, ContributionForm, EntryForm, GoalForm } from './forms'
import { rewardFeedback } from './gamification'
import { AccountsPage } from './pages/Accounts'
import { CreditCardsPage } from './pages/CreditCards'
import { DashboardPage } from './pages/Dashboard'
import { EntriesPage } from './pages/Entries'
import type { EntryFilter } from './pages/Entries'
import { GoalsPage } from './pages/Goals'
import { JourneyPage } from './pages/Journey'
import { PlanningPage } from './pages/Planning'
import { ProfilePage } from './pages/Profile'
import { SettingsPage } from './pages/Settings'
import { WealthPage } from './pages/Wealth'
import type { EntriesView, ModalKind, PageId } from './pages/shared'
import { PasswordAccess } from './PasswordAccess'
import { RegisterDialog } from './RegisterDialog'
import { THEME_STORAGE_KEY, useTheme } from './theme'
import type { ThemeMode } from './theme'
import { Brand, Button, ConfirmDialog, InlineError, LoadingScreen, Modal, MonthPicker, PageHeading, Toast } from './ui'

const pagePaths: Record<PageId, string> = { dashboard: 'visao-geral', entries: 'movimentacoes', accounts: 'contas', cards: 'cartoes', planning: 'planejamento', wealth: 'patrimonio', goals: 'objetivos', journey: 'jornada', perfil: 'perfil', settings: 'ajustes' }
type NavItem = { id: PageId; label: string; icon: LucideIcon }
const navGroups: { label: string; items: NavItem[] }[] = [
  { label: 'Dia a dia', items: [
    { id: 'dashboard', label: 'Início', icon: House },
    { id: 'entries', label: 'Extrato', icon: ArrowLeftRight },
    { id: 'accounts', label: 'Contas', icon: Landmark },
    { id: 'cards', label: 'Cartões', icon: CreditCard },
  ] },
  { label: 'Planos', items: [
    { id: 'planning', label: 'Planejamento', icon: CalendarCheck },
    { id: 'goals', label: 'Metas', icon: Target },
    { id: 'wealth', label: 'Patrimônio', icon: Gem },
  ] },
  { label: 'Seu jogo', items: [
    { id: 'journey', label: 'Jornada', icon: MapIcon },
    { id: 'perfil', label: 'Personagem', icon: UserRound },
  ] },
]
const settingsItem: NavItem = { id: 'settings', label: 'Ajustes', icon: Settings }
/** No celular: três destinos diretos, registrar no centro e o resto em "Mais". */
const mobileNav: NavItem[] = [
  { id: 'dashboard', label: 'Início', icon: House },
  { id: 'entries', label: 'Extrato', icon: ArrowLeftRight },
  { id: 'cards', label: 'Cartões', icon: CreditCard },
]
const RETURNING_KEY = 'granae:returning'

/** Tela de entrada: o mesmo personagem em três momentos da evolução. */
const authParty = [
  { skin: 1, hairColor: 0, hair: 'hair-short', outfit: 'outfit-tunic', hat: 'hat-none', accessory: 'acc-none' },
  { skin: 1, hairColor: 0, hair: 'hair-short', outfit: 'outfit-ranger', hat: 'hat-none', accessory: 'acc-scarf' },
  { skin: 1, hairColor: 0, hair: 'hair-short', outfit: 'outfit-knight', hat: 'hat-none', accessory: 'acc-cape' },
]

function pageFromHash(): PageId {
  return (Object.keys(pagePaths) as PageId[]).find(page => window.location.hash === `#/${pagePaths[page]}`) ?? 'dashboard'
}

function Authentication({ onReady, sessionError = '',notice='',preferLogin=false }: { onReady: () => void; sessionError?: string;notice?:string;preferLogin?:boolean }) {
  const [mode, setMode] = useState<'register' | 'login'>(() => {
    if (sessionError || preferLogin) return 'login'
    try { return localStorage.getItem(RETURNING_KEY) || localStorage.getItem(THEME_STORAGE_KEY) ? 'login' : 'register' } catch { return 'register' }
  })
  const [forgot,setForgot]=useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(sessionError)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const result = await api<{ ok: boolean; sessionToken?: string }>(`/auth/${mode}`, { ...json('POST', mode === 'register' ? { name, email, password } : { email, password }), headers: { 'X-Session-Transport': 'bearer' } })
      if (!result.sessionToken) {
        setMode('login')
        throw new Error('O servidor não retornou uma sessão para esta prévia. Sua conta pode ter sido criada; tente entrar com o mesmo e-mail e senha.')
      }
      setSessionToken(result.sessionToken)
      onReady()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPending(false)
    }
  }
  if(forgot)return <PasswordAccess onClose={()=>{setForgot(false);setMode('login')}} onComplete={()=>{setForgot(false);setMode('login')}}/>
  const register = mode === 'register'
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <Brand />
        <div className="auth-party" aria-hidden="true">
          {authParty.map(look => <AvatarFigure key={look.outfit} look={look} scale={5} />)}
        </div>
        <h1><span>Sua grana. </span><span>Seu jogo. </span><span>Sua evolução.</span></h1>
        <p>Registre o que entra e o que sai, veja o que falta pagar e evolua seu personagem com bons hábitos.</p>
      </section>
      <section className="auth-form-side">
        <div className="auth-box">
          <div className="auth-mobile-brand"><Brand /></div>
          <h2>{register ? 'Crie sua conta' : 'Entre na sua conta'}</h2>
          {notice && <p role="status">{notice}</p>}
          <form className="form" onSubmit={submit}>
            {register && <label>Seu nome<input required maxLength={50} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>}
            <label>E-mail<input required type="email" autoComplete="email" placeholder="voce@exemplo.com" value={email} onChange={event => setEmail(event.target.value)} /></label>
            <label>Senha{register && <span className="optional"> (8 caracteres ou mais)</span>}<input required type="password" minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} /></label>
            {error && <InlineError>{error}</InlineError>}
            <Button type="submit" size="lg" wide disabled={pending}>{pending ? 'Só um instante...' : register ? 'Criar conta' : 'Entrar'}</Button>
          </form>
          {!register && <button type="button" className="text-action" onClick={() => setForgot(true)}>Esqueci minha senha</button>}
          <p className="auth-switch">{register ? 'Já tem conta?' : 'Primeira vez aqui?'} <button type="button" className="text-action" onClick={() => { setMode(register ? 'login' : 'register'); setError('') }}>{register ? 'Entrar' : 'Criar conta'}</button></p>
        </div>
      </section>
    </main>
  )
}

function ConnectionProblem({ message, onRetry, onLeave }: { message: string; onRetry: () => void; onLeave: () => void }) {
  return <main className="access-layout"><section className="card access-card"><Brand /><h1>Sem conexão com o Granaê</h1><p>{message}</p><p>Você continua conectado e seus dados estão guardados.</p><div className="button-row"><Button onClick={onRetry}>Tentar de novo</Button><Button variant="ghost" onClick={onLeave}>Sair da conta</Button></div></section></main>
}

export default function App() {
  const [recovery,setRecovery]=useState(initializeRecovery)
  const [recoveryEpoch,setRecoveryEpoch]=useState(0)
  const [accessNotice,setAccessNotice]=useState('')
  const [state, setState] = useState<State | null>(null)
  const [checking, setChecking] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [page, setPage] = useState<PageId>(pageFromHash)
  const [entriesView, setEntriesView] = useState<EntriesView>('list')
  const [moreOpen, setMoreOpen] = useState(false)
  const [offline, setOffline] = useState('')
  const [month, setMonth] = useState(dateToday().slice(0, 7))
  const [modal, setModal] = useState<ModalKind | null>(null)
  const [editEntry, setEditEntry] = useState<Entry | null>(null)
  const [editAccount, setEditAccount] = useState<Account | null>(null)
  const [editAsset, setEditAsset] = useState<Asset | null>(null)
  const [editGoal, setEditGoal] = useState<Goal | null>(null)
  const [contributeGoal, setContributeGoal] = useState<Goal | null>(null)
  const [analysis, setAnalysis] = useState<Record<string, Analysis>>({})
  const [analysisLoading, setAnalysisLoading] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null)
  const [rewardEffects, setRewardEffects] = useState<RewardEffect[]>([])
  const effectId = useRef(0)
  const toastId = useRef(0)
  const refreshRequest = useRef(0)
  const acceptedRefresh = useRef(0)
  const [formError, setFormError] = useState('')
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [entryFilter, setEntryFilter] = useState<EntryFilter>('all')
  const [pendingRemove, setPendingRemove] = useState<{ path: string; title: string; description: string } | null>(null)
  const { mode, resolved, setMode } = useTheme()
  const modeRef = useRef(mode)
  const operationKey = useRef<string | null>(null)
  const rewardNotice = useRef('')
  const lastProgress = useRef<State | null>(null)
  modeRef.current = mode

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => { toastId.current++; setToast({ message, tone }) }
  const refresh = async () => {
    const request = ++refreshRequest.current
    const data = await api<State>('/state')
    if (request < acceptedRefresh.current) return lastProgress.current ?? data
    acceptedRefresh.current = request
    const before=lastProgress.current
    const effect=confirmedRewardEffect(before,data)
    if(effect){const next={...effect,id:++effectId.current};setRewardEffects(queue=>enqueueRewardEffect(queue,next))}
    rewardNotice.current=before?.user.id===data.user.id ? rewardFeedback(before.progress,data.progress) : ''
    if(before?.user.id===data.user.id && data.stats.financialClass && before.stats.financialClass && before.stats.financialClass!==data.stats.financialClass) {
      rewardNotice.current += ` Sua classe financeira agora é ${data.stats.financialClass}.`
    }
    lastProgress.current=data
    setState(data)
    return data
  }

  const boot = (afterAuth = false) => {
    lastProgress.current=null
    setRewardEffects([])
    setChecking(true)
    refresh()
      .then(() => { setSessionError(''); setOffline('') })
      .catch(err => {
        setState(null)
        // Sem resposta do servidor: mantém a sessão e oferece nova tentativa em vez de pedir a senha.
        if (hasSession() && !(err instanceof ApiError && err.status >= 400 && err.status < 500)) { setOffline((err as Error).message); return }
        setOffline('')
        if (err instanceof ApiError && err.status === 401 && !afterAuth) { setSessionToken(null); setSessionError('') }
        else if (err instanceof ApiError && err.status === 401) {
          setSessionToken(null)
          setSessionError(err.code === 'SESSION_MISSING'
            ? 'O login foi aceito, mas a sessão não chegou ao servidor (SESSION_MISSING). Reabra a prévia e tente entrar novamente.'
            : err.code === 'SESSION_INVALID'
              ? 'O login foi aceito, mas a sessão recebida era inválida (SESSION_INVALID). Reabra a prévia e tente novamente.'
              : 'Não foi possível manter a sessão nesta prévia. Tente entrar novamente com seu e-mail e senha.')
        } else setSessionError((err as Error).message || 'Não foi possível abrir sua sessão. Tente novamente.')
      })
      .finally(() => setChecking(false))
  }

  useEffect(() => { if(!recovery)boot();else setChecking(false) }, [])

  const acceptsShortcut = useRef(false)
  acceptsShortcut.current = !!state && !modal && !pendingRemove && !moreOpen
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (acceptsShortcut.current) { setSearchText(''); setSearchOpen(true) }
      }
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])


  useEffect(() => {
    const syncPage = () => {
      const incoming=initializeRecovery(true)
      setRecovery(incoming)
      if(incoming){setRecoveryEpoch(n=>n+1);setChecking(false);setState(null);setModal(null)}
      setPage(pageFromHash());setMoreOpen(false);setSearchOpen(false);setModal(null)
    }
    window.addEventListener('popstate', syncPage)
    window.addEventListener('hashchange', syncPage)
    return () => { window.removeEventListener('popstate', syncPage); window.removeEventListener('hashchange', syncPage) }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(timer)
  }, [toast])

  // A preferência salva na conta vence a preferência local (vale entre dispositivos).
  useEffect(() => { if (state) try { localStorage.setItem(RETURNING_KEY, '1') } catch { /* só uma conveniência */ } }, [!state])

  const remoteTheme = state?.preferences?.theme ?? null
  useEffect(() => {
    if (remoteTheme && remoteTheme !== modeRef.current) setMode(remoteTheme)
  }, [remoteTheme, setMode])

  const changeTheme = async (next: ThemeMode) => {
    setMode(next) // aplicação imediata, sem recarregar
    if (!state) return
    try {
      await api('/preferences', json('PATCH', { theme: next }))
    } catch (err) {
      showToast(`Tema aplicado neste dispositivo, mas não foi possível salvá-lo na sua conta: ${(err as Error).message}`, 'error')
    }
  }

  const execute = async (path: string, options: RequestInit, success: string) => {
    setFormError('')
    try {
      if (options.method==='POST' && (path==='/entries' || path.endsWith('/contributions'))) {
        operationKey.current ??= crypto.randomUUID()
        const requestHeaders=new Headers(options.headers)
        requestHeaders.set('Idempotency-Key',operationKey.current)
        options={...options,headers:requestHeaders}
      }
      await api(path, options)
    } catch (err) {
      const message = (err as Error).message
      setFormError(message)
      showToast(message, 'error')
      return false
    }
    // A operação já está confirmada. Uma falha de leitura não deve oferecer novo envio.
    operationKey.current=null
    setAnalysis({})
    setModal(null)
    try {
      await refresh()
      showToast([success,rewardNotice.current].filter(Boolean).join(' '))
    } catch { showToast(`${success} Não foi possível atualizar o painel agora. Recarregue para sincronizar.`, 'error') }
    return true
  }

  const go = (to: PageId, view: EntriesView = 'list') => {
    setMoreOpen(false)
    setSearchOpen(false)
    setFormError('')
    if (to === 'entries') setEntriesView(view)
    if (to !== page) {
      window.history.pushState(null, '', `#/${pagePaths[to]}`)
      setPage(to)
    }
    window.scrollTo({ top: 0 })
  }

  const open = (kind: ModalKind) => { operationKey.current=null; setFormError(''); setToast(null); setModal(kind) }
  const chooseMonth = (offset: number) => setMonth(previous => monthShift(previous, offset))

  const downloadCSV = () => {
    if (!state) return
    const rows = [['Data', 'Tipo', 'Conta', 'Categoria', 'Subcategoria', 'Descrição', 'Valor (R$)', 'Observação', 'Situação'],
    ...[...state.entries.map(entry => ({ ...entry, archived: false })), ...state.archivedEntries.map(entry => ({ ...entry, archived: true }))]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(entry => [
        entry.date,
        entry.cardPaymentId ? 'Pagamento de fatura' : entry.type === 'income' ? 'Receita' : entry.type === 'expense' ? 'Gasto' : 'Ajuste',
        state.accounts.find(account => account.id === entry.accountId)?.name ?? state.creditCards?.cards.find(card => card.id === entry.cardId)?.name ?? '',
        entry.category,
        entry.subcategory ?? '',
        entry.title,
        (signed(entry) / 100).toFixed(2).replace('.', ','),
        entry.note,
        entry.archived ? 'Arquivada' : 'Ativa',
      ])]
    const csv = '\uFEFF' + rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `granae-movimentacoes-${dateToday()}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    showToast('Histórico exportado.')
  }

  const analyze = async (goal: Goal) => {
    setAnalysisLoading(goal.id)
    try {
      const result = await api<Analysis>(`/goals/${goal.id}/difficulty`)
      setAnalysis(previous => ({ ...previous, [goal.id]: result }))
    } catch (err) {
      showToast((err as Error).message, 'error')
    } finally {
      setAnalysisLoading(null)
    }
  }

  if(recovery)return <PasswordAccess key={recoveryEpoch} initial={recovery} onClose={()=>{leaveRecovery();setRecovery(null);setState(null);setChecking(false);setAccessNotice('Entre com seu e-mail e senha para continuar.')}} onComplete={()=>{leaveRecovery();setRecovery(null);setState(null);setChecking(false);setAccessNotice('Senha atualizada. Entre com sua nova senha.')}}/>
  if (checking) return <LoadingScreen />
  if (!state && offline) return <ConnectionProblem message={offline} onRetry={() => boot()} onLeave={() => { setSessionToken(null); setOffline('') }} />

  if (!state) return <Authentication onReady={() => boot(true)} sessionError={sessionError} notice={accessNotice} preferLogin={!!accessNotice}/>

  const searchTerm = searchText.trim().toLocaleLowerCase('pt-BR')
  const has = (text: string) => text.toLocaleLowerCase('pt-BR').includes(searchTerm)
  const searchResults: { id: string; title: string; detail: string; run: () => void }[] = searchTerm ? [
    ...[...navGroups.flatMap(group => group.items), settingsItem].filter(item => has(item.label)).map(item => ({ id: item.id, title: item.label, detail: 'Página', run: () => go(item.id) })),
    ...state.accounts.filter(item => has(`${item.name} ${item.description}`)).slice(0, 3).map(item => ({ id: item.id, title: item.name, detail: `Conta, ${currency(item.balanceCents)}`, run: () => go('accounts') })),
    ...(state.creditCards?.cards ?? []).filter(item => !item.archivedAt && has(item.name)).slice(0, 3).map(item => ({ id: item.id, title: item.name, detail: 'Cartão', run: () => go('cards') })),
    ...state.goals.filter(item => has(item.title)).slice(0, 3).map(item => ({ id: item.id, title: item.title, detail: item.kind === 'sonho' ? 'Sonho' : 'Meta', run: () => go('goals') })),
    ...state.entries.filter(item => has(`${item.title} ${item.category} ${item.subcategory ?? ''} ${item.note}`)).slice(0, 6).map(item => ({ id: item.id, title: item.title, detail: `${monthName(item.date.slice(0, 7))}, ${currency(Math.abs(signed(item)))}`, run: () => { setMonth(item.date.slice(0, 7)); setQuery(item.title); setEntryFilter('all'); go('entries') } })),
  ] : []
  const openSearch = () => { setSearchText(''); setSearchOpen(true) }
  const monthPicker = <MonthPicker label={monthName(month)} onPrevious={() => chooseMonth(-1)} onNext={() => chooseMonth(1)} />
  const canUseCard = state.creditCardsEnabled !== false && !!state.creditCards?.cards.some(card => !card.archivedAt)
  const newEntry = () => {
    if (!state.accounts.length && !canUseCard) { setEditAccount(null); open('account'); return showToast('Crie uma conta antes de registrar.') }
    setEditEntry(null)
    open('entry')
  }
  /** Dentro da edição: fecha o formulário e pede confirmação antes de remover. */
  const removeAction = (label: string, request: { path: string; title: string; description: string }) => (
    <div className="modal-danger"><button type="button" className="text-action danger" onClick={() => { setModal(null); setPendingRemove(request) }}>{label}</button></div>
  )
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }) } catch { /* sai deste aparelho mesmo sem resposta */ } finally { setSessionToken(null); setModal(null); setState(null) } }
  const pageProps = {
    state, go, open, newEntry,
    editEntry: setEditEntry, editAccount: setEditAccount, editAsset: setEditAsset, editGoal: setEditGoal, contributeTo: setContributeGoal,
    toast: showToast,
  }
  const addButton = (label: string, onClick: () => void) => <Button variant="secondary" onClick={onClick}><Plus size={17} />{label}</Button>
  // Tema e moldura equipados mudam as janelas (só no tema escuro, onde as molduras são claras).
  const equippedTheme = cosmetic(equippedOf(state, 'theme')).theme, equippedFrame = cosmetic(equippedOf(state, 'frame')).frame
  const lookStyle = (resolved === 'dark' ? {
    ...(equippedOf(state, 'theme') !== 'theme-night' && equippedTheme ? { '--rpg-win-top': equippedTheme.top, '--rpg-win-bottom': equippedTheme.bottom, '--rpg-frame-inner': equippedTheme.inner } : {}),
    ...(equippedOf(state, 'frame') !== 'frame-classic' && equippedFrame ? { '--rpg-frame': equippedFrame } : {}),
  } : {}) as CSSProperties
  const navButton = (item: NavItem) => (
    <button key={item.id} type="button" className="nav-link" aria-current={page === item.id ? 'page' : undefined} onClick={() => go(item.id)}><item.icon size={20} aria-hidden="true" />{item.label}</button>
  )

  return (
    <div className="app-shell" style={lookStyle}>
      <aside className="sidebar">
        <button type="button" className="brand-button" onClick={() => go('dashboard')} aria-label="Ir para o início"><Brand /></button>
        <Button wide onClick={newEntry}><Plus size={18} />Registrar</Button>
        <nav aria-label="Navegação principal">
          {navGroups.map(group => <div className="nav-group" key={group.label}><span>{group.label}</span>{group.items.map(navButton)}</div>)}
        </nav>
        {navButton(settingsItem)}
      </aside>

      <main className="main">
        <header className="topbar">
          <button type="button" className="brand-button mobile-only" onClick={() => go('dashboard')} aria-label="Ir para o início"><Brand /></button>
          <button type="button" className="search-button" onClick={openSearch} aria-label="Buscar"><Search size={18} aria-hidden="true" /><span>Buscar</span><kbd>Ctrl K</kbd></button>
          <PlayerChip state={state} onClick={() => go('journey')} />
        </header>

        <div className="page-content" key={page}>
          {page === 'dashboard' && <>
            <PageHeading title={`Olá, ${state.user.name.split(' ')[0]}`} action={monthPicker} />
            <DashboardPage {...pageProps} month={month} />
          </>}
          {page === 'entries' && <>
            <PageHeading title="Extrato" action={monthPicker} />
            <EntriesPage {...pageProps} month={month} query={query} entryFilter={entryFilter} setQuery={setQuery} setEntryFilter={setEntryFilter} view={entriesView} setView={setEntriesView} onUpdated={refresh} onExport={downloadCSV} />
          </>}
          {page === 'accounts' && <>
            <PageHeading title="Contas" action={addButton('Adicionar conta', () => { setEditAccount(null); open('account') })} />
            <AccountsPage {...pageProps} />
          </>}
          {page === 'cards' && <CreditCardsPage state={state} month={month} toast={showToast} onUpdated={async () => { await refresh(); setAnalysis({}) }} />}
          {page === 'planning' && <>
            <PageHeading title="Planejamento" action={monthPicker} />
            <PlanningPage state={state} month={month} onUpdated={refresh} />
          </>}
          {page === 'wealth' && <>
            <PageHeading title="Patrimônio" />
            <WealthPage {...pageProps} />
          </>}
          {page === 'goals' && <>
            <PageHeading title="Metas e sonhos" action={addButton('Novo objetivo', () => { setEditGoal(null); open('goal') })} />
            <GoalsPage {...pageProps} analysis={analysis} analysisLoading={analysisLoading} analyze={analyze} />
          </>}
          {page === 'journey' && <>
            <PageHeading title="Jornada" description="Seus hábitos com o dinheiro viram experiência. Gastar nunca dá pontos." />
            <JourneyPage {...pageProps} onUpdated={async () => { await refresh(); showToast(['Revisão registrada.', rewardNotice.current].filter(Boolean).join(' ')) }} />
          </>}
          {page === 'settings' && <>
            <PageHeading title="Ajustes" />
            <SettingsPage state={state} mode={mode} onTheme={changeTheme} error={formError} onExport={downloadCSV} onLogout={logout}
              onRename={name => execute('/profile', json('PATCH', { name }), 'Nome atualizado.')}
              onCategories={async () => { await refresh(); showToast('Categorias atualizadas.') }} />
          </>}
          {page === 'perfil' && <>
            <PageHeading title="Personagem" />
            <ProfilePage state={state} onAppearance={async next => {
              try {
                await api('/preferences/avatar', json('PATCH', next))
                await refresh()
                showToast('Aparência salva.')
                return true
              } catch (err) {
                showToast((err as Error).message, 'error')
                return false
              }
            }} onPurchase={async (item, key) => {
              try {
                // A mesma chave em uma nova tentativa nunca cobra duas vezes.
                await api('/cosmetics/purchase', { method: 'POST', body: JSON.stringify({ item: item.id }), headers: { 'Idempotency-Key': key } })
                try { await api('/cosmetics/equip', json('POST', { slot: item.slot, item: item.id })) } catch { /* comprado; equipar fica para o jogador */ }
                await refresh()
                showToast(`${item.name} é seu! Já está equipado.`)
                return true
              } catch (err) {
                showToast((err as Error).message, 'error')
                try { await refresh() } catch { /* mantém a tela */ }
                return false
              }
            }} onEquip={async (slot, item) => {
              try {
                await api('/cosmetics/equip', json('POST', { slot, item }))
                await refresh()
                return true
              } catch (err) {
                showToast((err as Error).message, 'error')
                return false
              }
            }} />
          </>}
        </div>
      </main>

      <nav className="bottom-nav" aria-label="Navegação principal">
        {mobileNav.slice(0, 2).map(item => <button key={item.id} type="button" aria-current={page === item.id ? 'page' : undefined} onClick={() => go(item.id)}><item.icon size={22} aria-hidden="true" />{item.label}</button>)}
        <button type="button" className="bottom-add" onClick={newEntry}><span><Plus size={24} aria-hidden="true" /></span>Registrar</button>
        {mobileNav.slice(2).map(item => <button key={item.id} type="button" aria-current={page === item.id ? 'page' : undefined} onClick={() => go(item.id)}><item.icon size={22} aria-hidden="true" />{item.label}</button>)}
        <button type="button" aria-current={mobileNav.some(item => item.id === page) ? undefined : 'page'} aria-haspopup="dialog" onClick={() => setMoreOpen(true)}><Ellipsis size={22} aria-hidden="true" />Mais</button>
      </nav>

      {moreOpen && (
        <Modal title="Mais" onClose={() => setMoreOpen(false)}>
          {navGroups.map(group => ({ ...group, items: group.items.filter(item => !mobileNav.some(main => main.id === item.id)) })).map(group => <div className="nav-group" key={group.label}><span>{group.label}</span>{group.items.map(navButton)}</div>)}
          <div className="nav-group">{navButton(settingsItem)}</div>
        </Modal>
      )}

      {searchOpen && (
        <Modal title="Buscar" onClose={() => setSearchOpen(false)}>
          <form onSubmit={event => { event.preventDefault(); searchResults[0]?.run() }}>
            <div className="search-field"><Search size={18} aria-hidden="true" /><input autoFocus type="search" aria-label="Buscar em todo o app" placeholder="Mercado, conta, meta..." value={searchText} onChange={event => setSearchText(event.target.value)} /></div>
          </form>
          <div className="rows search-results" aria-live="polite">
            {searchResults.map(result => <button type="button" className="row" key={result.id} onClick={result.run}><span className="row-main"><strong>{result.title}</strong><small>{result.detail}</small></span></button>)}
            {!searchResults.length && <p className="muted">{searchTerm ? 'Nada encontrado. Tente outra palavra.' : 'Busque por movimentações, contas, cartões, metas ou páginas.'}</p>}
          </div>
        </Modal>
      )}

      {modal === 'entry' && !editEntry && (
        <RegisterDialog state={state} error={formError} onClose={() => setModal(null)}
          onEntry={body => execute('/entries', json('POST', body, true), 'Movimentação registrada.')}
          onPurchased={async () => { setModal(null); try { await refresh(); showToast('Compra registrada no cartão.') } catch { showToast('Compra registrada. Recarregue para atualizar o painel.', 'error') } }} />
      )}
      {modal === 'entry' && editEntry && (
        <Modal title="Editar movimentação" onClose={() => setModal(null)}>
          <EntryForm initial={editEntry} accounts={state.accounts} categories={state.categories ?? []} subcategories={state.subcategories ?? []} error={formError}
            onSubmit={async body => execute(`/entries/${editEntry.id}`, json('PATCH', body), 'Movimentação atualizada.')} />
          {removeAction('Arquivar movimentação', { path: `/entries/${editEntry.id}`, title: 'Arquivar movimentação', description: `“${editEntry.title}” sai dos seus saldos e listas. O registro continua guardado no histórico.` })}
        </Modal>
      )}
      {modal === 'account' && (
        <Modal title={editAccount ? 'Editar conta' : 'Adicionar conta'} onClose={() => setModal(null)}>
          <AccountForm initial={editAccount} error={formError} onSubmit={async body => execute(editAccount ? `/accounts/${editAccount.id}` : '/accounts', json(editAccount ? 'PATCH' : 'POST', body), editAccount ? 'Conta atualizada.' : 'Conta criada.')} />
          {editAccount && removeAction('Excluir conta', { path: `/accounts/${editAccount.id}`, title: 'Excluir conta', description: `Excluir “${editAccount.name}”? Contas com movimentações não podem ser excluídas, para preservar seu histórico.` })}
        </Modal>
      )}
      {modal === 'asset' && (
        <Modal title={editAsset ? 'Editar item' : 'Adicionar bem ou dívida'} onClose={() => setModal(null)}>
          <AssetForm initial={editAsset} error={formError} onSubmit={async body => execute(editAsset ? `/assets/${editAsset.id}` : '/assets', json(editAsset ? 'PATCH' : 'POST', body), editAsset ? 'Item atualizado.' : 'Item adicionado.')} />
          {editAsset && removeAction('Excluir item', { path: `/assets/${editAsset.id}`, title: 'Excluir item', description: `Excluir “${editAsset.name}” do seu patrimônio?` })}
        </Modal>
      )}
      {modal === 'goal' && (
        <Modal title={editGoal ? 'Editar objetivo' : 'Novo objetivo'} onClose={() => setModal(null)}>
          <GoalForm initial={editGoal} error={formError} onSubmit={async body => execute(editGoal ? `/goals/${editGoal.id}` : '/goals', json(editGoal ? 'PATCH' : 'POST', body), editGoal ? 'Objetivo atualizado.' : 'Objetivo criado.')} />
          {editGoal && removeAction('Arquivar objetivo', { path: `/goals/${editGoal.id}`, title: 'Arquivar objetivo', description: `Arquivar “${editGoal.title}”? O progresso e os marcos continuam guardados.` })}
        </Modal>
      )}
      {modal === 'contribution' && contributeGoal && (
        <Modal title="Registrar progresso" subtitle={contributeGoal.title} onClose={() => setModal(null)}>
          <ContributionForm
            goal={contributeGoal}
            error={formError}
            onSubmit={async body => {
              const done = await execute(`/goals/${contributeGoal.id}/contributions`, json('POST', body, true), 'Progresso registrado.')
              if (done) setAnalysis(previous => { const next = { ...previous }; delete next[contributeGoal.id]; return next })
              return done
            }}
          />
        </Modal>
      )}

      {pendingRemove && (
        <ConfirmDialog
          title={pendingRemove.title}
          description={pendingRemove.description}
          confirmLabel={pendingRemove.title.split(' ')[0]}
          onCancel={() => setPendingRemove(null)}
          onConfirm={async () => {
            const path = pendingRemove.path
            setPendingRemove(null)
            try {
              await api(path, { method: 'DELETE' })
              await refresh()
              setAnalysis({})
              showToast('Pronto, removido.')
            } catch (err) {
              showToast((err as Error).message, 'error')
            }
          }}
        />
      )}

      {toast && <Toast key={toastId.current} message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      {rewardEffects[0] && <RewardCelebration key={rewardEffects[0].id} effect={rewardEffects[0]} onClose={()=>setRewardEffects(queue=>queue.slice(1))}/>}
    </div>
  )
}
