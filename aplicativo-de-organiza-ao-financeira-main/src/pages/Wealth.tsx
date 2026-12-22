import { Gem, Plus, ReceiptText } from 'lucide-react'
import { currency } from '../data'
import type { Asset } from '../data'
import { cardOutstanding } from '../creditCards'
import { debtInstallments } from '../debtInstallments'
import { Button, Card, EmptyState, Help } from '../ui'
import type { PageProps } from './shared'

export function WealthPage({ state, go, open, editAsset }: PageProps) {
  const openAsset = (asset: Asset | null) => { editAsset(asset); open('asset') }
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  const accounts = sum(state.accounts.map(account => account.balanceCents))
  const goods = state.assets.filter(asset => asset.kind === 'asset'), debts = state.assets.filter(asset => asset.kind === 'liability')
  const cards = state.creditCards ? sum(state.creditCards.cards.map(card => cardOutstanding(state.creditCards!, card.id))) : 0

  return (
    <>
      <div className="headline"><span>Patrimônio líquido</span><strong className={state.stats.netWorthCents < 0 ? 'negative' : ''}>{currency(state.stats.netWorthCents)}</strong></div>
      <div className="two-columns">
        <Card>
          <h2 className="card-title">Como chegamos nesse valor</h2>
          <dl className="ledger">
            <div><dt>Saldo das contas</dt><dd>{currency(accounts)}</dd></div>
            <div><dt>Bens</dt><dd>+ {currency(sum(goods.map(asset => asset.amountCents)))}</dd></div>
            <div><dt>Dívidas</dt><dd className="negative">− {currency(sum(debts.map(asset => asset.amountCents)))}</dd></div>
            <div><dt>Cartões, com parcelas futuras</dt><dd className="negative">− {currency(cards)}</dd></div>
            <div className="ledger-total"><dt>Patrimônio líquido</dt><dd>{currency(state.stats.netWorthCents)}</dd></div>
          </dl>
        </Card>
        <Card>
          <h2 className="card-title">Reserva financeira</h2>
          <div className="headline small"><strong>{currency(state.stats.reserveCents)}</strong></div>
          <p className="muted">É a soma das contas que você marcou como reserva.{state.stats.financialClass ? <> Com esse valor, sua classe é <b className="gold">{state.stats.financialClass}</b>.</> : ''}</p>
          <Button variant="secondary" onClick={() => go('accounts')}>Escolher contas da reserva</Button>
        </Card>
      </div>

      <Card>
        <div className="card-header"><h2 className="card-title">Bens e dívidas</h2><Button variant="secondary" size="sm" onClick={() => openAsset(null)}><Plus size={16} />Adicionar</Button></div>
        {state.assets.length ? (
          <div className="rows">
            {[...goods, ...debts].map(asset => (
              <div key={asset.id}>
                <button type="button" className="row" onClick={() => openAsset(asset)} aria-label={`Editar ${asset.name}, ${currency(asset.amountCents)}`}>
                  <span className={`row-icon ${asset.kind === 'liability' ? 'danger' : ''}`}>{asset.kind === 'liability' ? <ReceiptText size={18} /> : <Gem size={18} />}</span>
                  <span className="row-main"><strong>{asset.name}</strong><small>{[asset.kind === 'asset' ? 'Bem' : 'Dívida', asset.note].filter(Boolean).join(', ')}</small></span>
                  <strong className={`row-value ${asset.kind === 'liability' ? 'negative' : ''}`}>{asset.kind === 'liability' ? '−' : ''}{currency(asset.amountCents)}</strong>
                </button>
                <DebtSchedule asset={asset} />
              </div>
            ))}
          </div>
        ) : <EmptyState icon={<Gem size={24} />} title="Nenhum bem ou dívida ainda" text="Cadastre carro, imóvel, empréstimo ou financiamento para ver o retrato completo." action={<Button variant="secondary" onClick={() => openAsset(null)}><Plus size={17} />Adicionar</Button>} />}
      </Card>
      <Help title="O que não entra aqui"><p>Não cadastre como dívida uma compra que já está em Cartões: ela já é descontada. Bens não viram dinheiro disponível nas contas.</p></Help>
    </>
  )
}

export function DebtSchedule({ asset }: { asset: Asset }) {
  if (asset.kind !== 'liability' || !asset.installmentCount || !asset.firstDueDate) return null
  const schedule = debtInstallments(asset.amountCents, asset.installmentCount, asset.firstDueDate)
  if (!schedule.length) return null
  return <details className="debt-schedule"><summary>{schedule.length} parcelas mensais: ver vencimentos</summary><ul>{schedule.map(item => <li key={item.number}><span>{item.number}/{schedule.length} · {item.dueDate.split('-').reverse().join('/')}</span><strong>{currency(item.amountCents)}</strong></li>)}</ul><p>Calendário planejado. Não representa confirmação de pagamento.</p></details>
}
