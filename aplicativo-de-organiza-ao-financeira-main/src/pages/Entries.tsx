import { Download, Plus, Search } from 'lucide-react'
import { CsvImport } from '../CsvImportDialog'
import { currency, displayDate } from '../data'
import { Button, Card, EmptyState, Help, Segmented } from '../ui'
import { CategoryReport } from './CategoryReport'
import { accountOf, EntryRow } from './Dashboard'
import { FinancialReports } from './FinancialReports'
import type { EntriesView, PageProps } from './shared'

type EntryFilter = 'all' | 'income' | 'expense' | 'adjustment' | 'payment'

export function EntriesPage({ state, month, query, entryFilter, setQuery, setEntryFilter, view, setView, onUpdated, onExport, go, open, newEntry, editEntry }: PageProps & {
  month: string
  query: string
  entryFilter: EntryFilter
  setQuery: (value: string) => void
  setEntryFilter: (value: EntryFilter) => void
  view: EntriesView
  setView: (value: EntriesView) => void
  onUpdated: () => Promise<unknown>
  onExport: () => void
}) {
  const monthEntries = state.entries.filter(entry => entry.date.slice(0, 7) === month)
  const total = (type: string) => monthEntries.filter(entry => entry.type === type).reduce((sum, entry) => sum + entry.amountCents, 0)
  const income = total('income'), expenses = total('expense')
  const needle = query.trim().toLocaleLowerCase('pt-BR')
  const filtered = monthEntries.filter(entry =>
    (entryFilter === 'all' || (entryFilter === 'payment' ? !!entry.cardPaymentId : entry.type === entryFilter && !entry.cardPaymentId)) &&
    `${entry.title} ${entry.category} ${entry.subcategory ?? ''} ${accountOf(state, entry)}`.toLocaleLowerCase('pt-BR').includes(needle))
    .sort((a, b) => b.date.localeCompare(a.date))
  const days = new Map<string, typeof filtered>()
  for (const entry of filtered) days.set(entry.date, [...(days.get(entry.date) ?? []), entry])
  const filtering = !!needle || entryFilter !== 'all'

  return (
    <>
      <Segmented value={view} onChange={setView} options={[{ value: 'list', label: 'Lançamentos' }, { value: 'reports', label: 'Relatórios' }]} />
      {view === 'reports' ? (
        <div className="stack">
          <CategoryReport key={`category:${month}`} entries={state.entries} month={month} />
          <FinancialReports key={month} entries={state.entries} month={month} />
        </div>
      ) : <>
        <dl className="totals">
          <div><dt>Receitas</dt><dd className="positive">{currency(income)}</dd></div>
          <div><dt>Despesas</dt><dd className="negative">{currency(expenses)}</dd></div>
          <div><dt>Resultado</dt><dd className={income - expenses < 0 ? 'negative' : ''}>{currency(income - expenses)}</dd></div>
        </dl>
        <Card>
          <div className="list-filters">
            <div className="search-field">
              <Search size={17} aria-hidden="true" />
              <input type="search" aria-label="Buscar movimentações" placeholder="Buscar neste mês" value={query} onChange={event => setQuery(event.target.value)} />
            </div>
            <label className="inline-select"><span className="sr-only">Mostrar</span>
              <select value={entryFilter} onChange={event => setEntryFilter(event.target.value as EntryFilter)}>
                <option value="all">Todos</option><option value="expense">Gastos</option><option value="income">Receitas</option><option value="adjustment">Ajustes</option><option value="payment">Pagamentos de fatura</option>
              </select>
            </label>
          </div>
          {filtered.length ? [...days].map(([date, entries]) => (
            <section className="entry-day-group" key={date} aria-label={`Movimentações em ${displayDate(date)}`}>
              <h3>{displayDate(date)}</h3>
              <div className="rows">{entries.map(entry => <EntryRow key={entry.id} entry={entry} account={accountOf(state, entry)} onEdit={() => { editEntry(entry); open('entry') }} />)}</div>
            </section>
          )) : (
            <EmptyState
              icon={<Search size={24} />}
              title={filtering ? 'Nada com esses filtros' : 'Nenhuma movimentação neste mês'}
              text={state.accounts.length ? filtering ? 'Tente outra busca ou mostre todos os tipos.' : 'Troque de mês ou registre a primeira.' : 'Comece criando uma conta.'}
              action={!state.accounts.length ? <Button onClick={() => go('accounts')}>Criar conta</Button> : filtering ? <Button variant="secondary" onClick={() => { setQuery(''); setEntryFilter('all') }}>Limpar filtros</Button> : <Button onClick={newEntry}><Plus size={17} />Registrar</Button>}
            />
          )}
          <p className="list-bottom" role="status">{filtered.length} {filtered.length === 1 ? 'movimentação encontrada' : 'movimentações encontradas'}</p>
        </Card>
        <div className="button-row">
          <CsvImport state={state} onUpdated={onUpdated} />
          <Button variant="outline" onClick={onExport}><Download size={17} />Exportar CSV</Button>
        </div>
        <Help title="Como os cartões aparecem aqui"><p>Cada parcela aparece no mês em que vence. O pagamento da fatura aparece como saída da conta, sem contar de novo como gasto. Para corrigir, use a página Cartões.</p></Help>
      </>}
    </>
  )
}

export type { EntryFilter }
