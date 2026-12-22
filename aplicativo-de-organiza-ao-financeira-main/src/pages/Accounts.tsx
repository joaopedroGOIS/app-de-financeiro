import { Banknote, Landmark, PiggyBank, Plus, TrendingUp, Wallet } from 'lucide-react'
import { currency } from '../data'
import type { Account } from '../data'
import { Button, Card, EmptyState, Help } from '../ui'
import type { PageProps } from './shared'

const icons = { corrente: Landmark, 'poupança': PiggyBank, dinheiro: Banknote, investimento: TrendingUp, outro: Wallet }

export function AccountsPage({ state, open, editAccount }: PageProps) {
  const total = (list: Account[]) => list.reduce((sum, account) => sum + account.balanceCents, 0)
  const groups = [
    { title: 'Dia a dia', accounts: state.accounts.filter(account => !account.isReserve) },
    { title: 'Reserva', accounts: state.accounts.filter(account => account.isReserve) },
  ].filter(group => group.accounts.length)

  if (!state.accounts.length) return <EmptyState icon={<Wallet size={26} />} title="Vamos criar sua primeira conta?" text="Comece pela que você usa no dia a dia e informe o saldo de hoje." action={<Button onClick={() => { editAccount(null); open('account') }}><Plus size={17} />Adicionar conta</Button>} />

  return (
    <>
      <div className="headline"><span>Saldo total</span><strong className={total(state.accounts) < 0 ? 'negative' : ''}>{currency(total(state.accounts))}</strong></div>
      <div className="two-columns">
        {groups.map(group => (
          <Card key={group.title}>
            <div className="card-header"><h2 className="card-title">{group.title}</h2><strong className="card-total">{currency(total(group.accounts))}</strong></div>
            <div className="rows">
              {group.accounts.map(account => {
                const Icon = icons[account.type] ?? Wallet
                return (
                  <button type="button" className="row" key={account.id} onClick={() => { editAccount(account); open('account') }} aria-label={`Editar ${account.name}, ${currency(account.balanceCents)}`}>
                    <span className="row-icon"><Icon size={18} /></span>
                    <span className="row-main"><strong>{account.name}</strong><small>{[account.type.replace(/^./, letter => letter.toUpperCase()), account.isReserve ? 'Participa da reserva' : '', account.description].filter(Boolean).join(', ')}</small></span>
                    <strong className={`row-value ${account.balanceCents < 0 ? 'negative' : ''}`}>{currency(account.balanceCents)}</strong>
                  </button>
                )
              })}
            </div>
          </Card>
        ))}
      </div>
      <Help title="O saldo está diferente do banco?"><p>O saldo parte do valor inicial e muda com receitas, gastos, ajustes e pagamentos de fatura. Para corrigir, toque em Registrar, escolha Ajuste e informe a diferença. Assim o histórico continua certo.</p></Help>
    </>
  )
}
