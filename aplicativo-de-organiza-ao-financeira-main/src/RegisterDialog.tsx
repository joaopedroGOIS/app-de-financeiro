import { useState } from 'react'
import { cardOutstanding } from './creditCards'
import { api, json } from './data'
import type { Entry, State } from './data'
import { EntryForm, entryKinds } from './forms'
import { CardPurchaseForm } from './pages/CreditCards'
import { Modal, Segmented } from './ui'

/** Registro rápido: gasto, compra no cartão, receita ou ajuste, tudo pelo mesmo botão. */
export function RegisterDialog({ state, error, onEntry, onPurchased, onClose }: {
  state: State
  error: string
  onEntry: (body: unknown) => Promise<boolean>
  onPurchased: () => Promise<unknown>
  onClose: () => void
}) {
  const cards = state.creditCardsEnabled === false ? [] : (state.creditCards?.cards ?? []).filter(card => !card.archivedAt)
  const [onCard, setOnCard] = useState(!state.accounts.length && cards.length > 0)
  const [startType, setStartType] = useState<Entry['type']>('expense')
  const [cardId, setCardId] = useState(cards[0]?.id ?? '')
  const [cardError, setCardError] = useState('')
  const card = cards.find(item => item.id === cardId) ?? cards[0]
  return (
    <Modal title="Registrar" onClose={onClose}>
      {onCard && card ? (
        <CardPurchaseForm key={card.id} card={card} availableCents={Math.max(0, card.limitCents - cardOutstanding(state.creditCards!, card.id))} categories={state.categories ?? []} subcategories={state.subcategories ?? []} error={cardError}
          onSubmit={async (body, key) => {
            setCardError('')
            try { await api('/card-purchases', { ...json('POST', body), headers: { 'Idempotency-Key': key } }) } catch (err) { setCardError((err as Error).message); return }
            await onPurchased()
          }}>
          {state.accounts.length > 0 && <Segmented<Entry['type'] | 'card'> value="card" onChange={next => { if (next !== 'card') { setStartType(next); setOnCard(false) } }} options={entryKinds(true)} />}
          {cards.length > 1 && <label>Cartão<select value={card.id} onChange={event => setCardId(event.target.value)}>{cards.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        </CardPurchaseForm>
      ) : <EntryForm initial={null} startType={startType} accounts={state.accounts} categories={state.categories ?? []} subcategories={state.subcategories ?? []} error={error} onSubmit={onEntry} onCard={cards.length ? () => setOnCard(true) : undefined} />}
    </Modal>
  )
}
