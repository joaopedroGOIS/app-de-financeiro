import { ArrowDownLeft, ArrowRight, Banknote, BookOpen, CarFront, ChevronRight, Clapperboard, HeartPulse, House, Landmark, Plus, Repeat2, Shapes, ShoppingBag, Target, Utensils } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { categoryColor, currency, dateToday, displayDate, monthName, monthShift, percent, signed } from '../data'
import type { Entry } from '../data'
import { AvatarFigure, PetFigure } from '../avatar/Avatar'
import { equippedOf, lookFor } from '../avatar/look'
import { cosmetic } from '../cosmetics'
import { FirstSteps } from '../FirstSteps'
import { UpcomingBills } from '../UpcomingBills'
import { Button, Card, CardHeader, EmptyState, ProgressBar } from '../ui'
import { expensesByCategory } from './CategoryReport'
import type { PageProps } from './shared'

/* ==========================================================================
   Início — responde a três perguntas: quanto tenho, como está o mês e o que
   falta pagar. Relatórios, orçamento e recorrentes têm página própria.
   ========================================================================== */

const categoryIcons: Record<string, LucideIcon> = {
  'Alimentação': Utensils, 'Moradia': House, 'Transporte': CarFront, 'Compras': ShoppingBag,
  'Saúde': HeartPulse, 'Lazer': Clapperboard, 'Educação': BookOpen, 'Outros': Shapes,
}

export function CategoryGlyph({ name, type, size = 18 }: { name: string; type?: Entry['type']; size?: number }) {
  const Icon = type === 'income' ? ArrowDownLeft : type === 'adjustment' ? Repeat2 : categoryIcons[name] ?? Shapes
  return <Icon size={size} strokeWidth={2} />
}

const sumOf = (entries: Entry[], type: Entry['type']) => entries.filter(entry => entry.type === type).reduce((sum, entry) => sum + entry.amountCents, 0)

export function DashboardPage({ state, month, go, open, newEntry, editEntry, editGoal, contributeTo }: PageProps & { month: string }) {
  const today = dateToday()
  const previousMonth = monthShift(month, -1)
  const previousLabel = monthName(previousMonth).split(' de ')[0]
  const monthEntries = state.entries.filter(entry => entry.date.slice(0, 7) === month)
  const previousEntries = state.entries.filter(entry => entry.date.slice(0, 7) === previousMonth)
  const income = sumOf(monthEntries, 'income'), expenses = sumOf(monthEntries, 'expense')
  const balance = state.accounts.reduce((sum, account) => sum + account.balanceCents, 0)
  const categories = expensesByCategory(monthEntries)
  const recent = state.entries.filter(entry => entry.date <= today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const mission = state.missions?.current.find(item => item.status === 'in_progress') ?? state.missions?.current.find(item => item.status === 'available')
  const pet = cosmetic(equippedOf(state, 'companion'))
  // Comparativo só aparece quando o mês anterior tem registros reais.
  const compare = (current: number, previous: number) => {
    if (!previous) return null
    const variation = Math.round((current - previous) / previous * 100)
    return variation ? `${variation > 0 ? '+' : ''}${variation}% vs ${previousLabel}` : `igual a ${previousLabel}`
  }

  return (
    <div className="home">
      <section className="window balance" aria-label="Resumo do seu dinheiro">
        <div className="balance-main">
          <span>Saldo das contas</span>
          <strong className={balance < 0 ? 'negative' : ''}>{currency(balance)}</strong>
          <div className="balance-links">
            <button type="button" onClick={() => go('accounts')}>Reserva <b>{currency(state.stats.reserveCents)}</b></button>
            <button type="button" onClick={() => go('wealth')}>Patrimônio <b>{currency(state.stats.netWorthCents)}</b></button>
          </div>
        </div>
        <button type="button" className="balance-hero" onClick={() => go('perfil')} aria-label="Ver seu personagem">
          <AvatarFigure look={lookFor(state)} scale={3.4} />
          {pet.sprite && <PetFigure sprite={pet.sprite} scale={2.4} />}
        </button>
        <dl className="balance-month" aria-label={`Resumo de ${monthName(month)}`}>
          <div><dt>Entrou</dt><dd className="positive">{currency(income)}</dd><small>{compare(income, sumOf(previousEntries, 'income'))}</small></div>
          <div><dt>Saiu</dt><dd className="negative">{currency(expenses)}</dd><small>{compare(expenses, sumOf(previousEntries, 'expense'))}</small></div>
          <div><dt>{income - expenses < 0 ? 'Faltou' : 'Sobrou'}</dt><dd className={income - expenses < 0 ? 'negative' : ''}>{currency(Math.abs(income - expenses))}</dd><small>{income > 0 ? `${Math.round(expenses / income * 100)}% do que entrou foi gasto` : ''}</small></div>
        </dl>
      </section>

      <FirstSteps state={state} onAccount={() => state.accounts.length ? go('accounts') : open('account')} onEntry={newEntry} onBudget={() => go('planning')} />

      <div className="home-grid">
        <div className="stack">
          <UpcomingBills state={state} go={go} />
          <Card>
            <CardHeader title="Últimas movimentações" action={<MoreButton label="Ver todas" onClick={() => go('entries')} />} />
            {recent.length ? (
              <div className="rows">
                {recent.map(entry => <EntryRow key={entry.id} entry={entry} account={accountOf(state, entry)} showDate onEdit={() => { editEntry(entry); open('entry') }} />)}
              </div>
            ) : (
              <EmptyState
                icon={<Banknote size={24} />}
                title="Seu histórico começa aqui"
                text={state.accounts.length ? 'Registre um gasto ou uma receita para começar.' : 'Crie uma conta para começar a registrar.'}
                action={state.accounts.length ? <Button onClick={newEntry}><Plus size={17} />Registrar</Button> : <Button onClick={() => open('account')}><Landmark size={17} />Criar conta</Button>}
              />
            )}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <CardHeader title={`Gastos de ${monthName(month).split(' de ')[0]}`} action={categories.length ? <MoreButton label="Relatório" onClick={() => go('entries', 'reports')} /> : undefined} />
            {categories.length ? (
              <div className="category-bars">
                {categories.slice(0, 5).map(category => {
                  const tone = categoryColor(category.name)
                  return (
                    <div key={category.name}>
                      <span><CategoryGlyph name={category.name} size={16} />{category.name}</span><strong>{currency(category.cents)}</strong>
                      <div className="progress thin" role="progressbar" aria-label={`Percentual de ${category.name} nos gastos`} aria-valuenow={percent(category.cents, expenses)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${percent(category.cents, expenses)}%`, background: tone.color }} /></div>
                    </div>
                  )
                })}
              </div>
            ) : <p className="muted">Nenhum gasto registrado neste mês.</p>}
          </Card>

          <Card>
            <CardHeader title="Metas" action={state.goals.length ? <MoreButton label="Ver todas" onClick={() => go('goals')} /> : undefined} />
            {state.goals.length ? (
              <div className="rows">
                {state.goals.slice(0, 3).map(goal => {
                  const progress = percent(goal.savedCents, goal.targetCents), done = goal.savedCents >= goal.targetCents
                  return (
                    <button type="button" className="row goal-row" key={goal.id} disabled={done} onClick={() => { contributeTo(goal); open('contribution') }} aria-label={`Registrar progresso em ${goal.title}, ${progress}% concluído`}>
                      <span className="row-icon" aria-hidden="true">{goal.icon}</span>
                      <span className="row-main"><strong>{goal.title}</strong><small>{currency(goal.savedCents)} de {currency(goal.targetCents)}</small><ProgressBar value={progress} tone={done ? 'success' : ''} size="thin" label={`Progresso de ${goal.title}`} /></span>
                      <strong className="row-value">{progress}%</strong>
                    </button>
                  )
                })}
              </div>
            ) : (
              <EmptyState icon={<Target size={24} />} title="Qual é o próximo sonho?" text="Crie um objetivo e acompanhe seu progresso." action={<Button variant="secondary" onClick={() => { editGoal(null); open('goal') }}><Plus size={17} />Criar objetivo</Button>} />
            )}
          </Card>

          {mission && (
            <button type="button" className="mission-strip" onClick={() => go('journey')}>
              <span className="row-main"><small>Missão da vez</small><strong>{mission.name}</strong>
                <small>{Math.min(mission.days, mission.requiredDays)} de {mission.requiredDays} dias{mission.requiredReviews > 0 ? ` e ${Math.min(mission.reviews, mission.requiredReviews)} de ${mission.requiredReviews} revisões` : ''}. Vale {mission.xp} XP e {mission.graninha} Graninhas.</small></span>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function MoreButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="text-action" onClick={onClick}>{label}<ArrowRight size={15} aria-hidden="true" /></button>
}

export const accountOf = (state: PageProps['state'], entry: Entry) => state.accounts.find(account => account.id === entry.accountId)?.name ?? state.creditCards?.cards.find(card => card.id === entry.cardId)?.name ?? 'Conta'

/** Uma linha do histórico. Tocar na linha abre a edição; itens de cartão são geridos em Cartões. */
export function EntryRow({ entry, account, onEdit, showDate = false }: { entry: Entry; account: string; onEdit: () => void; showDate?: boolean }) {
  const tone = categoryColor(entry.category)
  const value = signed(entry)
  const locked = !!(entry.cardId || entry.cardPaymentId)
  const content = <>
    <span className="row-icon" style={{
      background: entry.type === 'income' ? 'var(--success-soft)' : entry.type === 'adjustment' ? 'var(--info-soft)' : tone.soft,
      color: entry.type === 'income' ? 'var(--success)' : entry.type === 'adjustment' ? 'var(--info)' : tone.color,
    }}><CategoryGlyph name={entry.category} type={entry.type} /></span>
    <span className="row-main"><strong>{entry.title}</strong><small>{[entry.subcategory || entry.category, showDate ? displayDate(entry.date) : account, locked ? 'Em Cartões' : ''].filter(Boolean).join(', ')}</small></span>
    <strong className={`row-value ${entry.type}`}>{value > 0 ? '+' : value < 0 ? '−' : ''}{currency(Math.abs(entry.amountCents))}</strong>
  </>
  return locked ? <div className="row">{content}</div> : <button type="button" className="row" onClick={onEdit} aria-label={`Editar ${entry.title}, ${currency(Math.abs(entry.amountCents))}`}>{content}</button>
}
