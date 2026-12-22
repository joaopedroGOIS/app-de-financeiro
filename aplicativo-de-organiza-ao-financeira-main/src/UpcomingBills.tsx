import { useEffect, useState } from 'react'
import { CalendarClock, CreditCard, Repeat2 } from 'lucide-react'
import { api, currency, dateToday, displayDate, monthName } from './data'
import type { State } from './data'
import { cardBills } from './creditCards'
import type { RecurringState } from './recurring'
import type { PageId } from './pages/shared'
import { Card, CardHeader } from './ui'

export type PayItem = { id: string; kind: 'card' | 'recurring' | 'entry'; title: string; detail: string; due: string; cents: number }

/** Tudo que falta pagar, do mais antigo ao mais distante: a próxima fatura de cada cartão (e as vencidas), recorrentes do mês e lançamentos futuros. */
export function payItems(state: Pick<State, 'creditCards' | 'entries'>, recurring: RecurringState | null, today: string): PayItem[] {
  const cards = state.creditCards
  const nextShown = new Set<string>()
  const bills = cards ? cardBills(cards).filter(bill => bill.remainingCents > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).filter(bill => {
    if (bill.dueDate < today) return true
    if (nextShown.has(bill.cardId)) return false
    nextShown.add(bill.cardId)
    return true
  }).map(bill => ({ id: `card:${bill.cardId}:${bill.month}`, kind: 'card' as const, title: `Fatura ${cards.cards.find(card => card.id === bill.cardId)?.name ?? 'do cartão'}`, detail: monthName(bill.month), due: bill.dueDate, cents: bill.remainingCents })) : []
  const fixed = (recurring?.items ?? []).filter(item => item.status !== 'paid').map(item => ({ id: `recurring:${item.id}`, kind: 'recurring' as const, title: item.title, detail: 'Conta fixa', due: item.dueDate, cents: item.amountCents }))
  // Parcelas de cartão já estão dentro da fatura: não entram de novo.
  const future = state.entries.filter(entry => entry.type === 'expense' && entry.date > today && !entry.cardId && !entry.cardPaymentId && !entry.settled).map(entry => ({ id: `entry:${entry.id}`, kind: 'entry' as const, title: entry.title, detail: entry.category, due: entry.date, cents: entry.amountCents }))
  return [...bills, ...fixed, ...future].sort((a, b) => a.due.localeCompare(b.due))
}

export function UpcomingBills({ state, go }: { state: State; go: (page: PageId) => void }) {
  const [recurring, setRecurring] = useState<RecurringState | null>(null), [failed, setFailed] = useState(false)
  const today = dateToday(), month = today.slice(0, 7)
  useEffect(() => {
    let active = true
    setFailed(false)
    api<RecurringState>(`/recurring?month=${month}`).then(data => { if (active) setRecurring(data) }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [month, state.entries])
  const items = payItems(state, recurring, today)
  return (
    <Card>
      <CardHeader title="Falta pagar" action={items.length > 0 ? <strong className="card-total">{currency(items.reduce((sum, item) => sum + item.cents, 0))}</strong> : undefined} />
      {items.length ? (
        <div className="rows">
          {items.map(item => (
            <button type="button" className="row" key={item.id} onClick={() => go(item.kind === 'card' ? 'cards' : item.kind === 'recurring' ? 'planning' : 'entries')}>
              <span className="row-icon">{item.kind === 'card' ? <CreditCard size={18} /> : item.kind === 'recurring' ? <Repeat2 size={18} /> : <CalendarClock size={18} />}</span>
              <span className="row-main"><strong>{item.title}</strong><small className={item.due < today ? 'negative' : ''}>{item.due < today ? 'Venceu em' : item.due === today ? 'Vence hoje,' : 'Vence em'} {displayDate(item.due)}</small></span>
              <strong className="row-value">{currency(item.cents)}</strong>
            </button>
          ))}
        </div>
      ) : <p className="muted">Nada em aberto. Faturas e contas fixas aparecem aqui.</p>}
      {failed && <p className="muted" role="status">As contas fixas não carregaram agora. <button type="button" className="text-action" onClick={() => go('planning')}>Abrir planejamento</button></p>}
    </Card>
  )
}
