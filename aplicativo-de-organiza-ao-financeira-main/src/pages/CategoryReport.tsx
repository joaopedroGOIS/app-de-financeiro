import { useState } from 'react'
import { Activity } from 'lucide-react'
import { categoryColor, currency, monthName, percent } from '../data'
import type { Entry } from '../data'
import { Button, Card, CardHeader, DonutChart, EmptyState, ProgressBar } from '../ui'
import { ReportDetails } from './FinancialReports'

/** O histórico é a fonte dos rótulos, inclusive categorias personalizadas ou arquivadas. */
export function expensesByCategory(entries: Entry[]) {
  const totals = new Map<string, number>()
  for (const entry of entries) if (entry.type === 'expense') totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.amountCents)
  return Array.from(totals, ([name, cents]) => ({ name, cents })).filter(category => category.cents > 0).sort((a, b) => b.cents - a.cents)
}

export function CategoryReport({ entries, month }: { entries: Entry[]; month: string }) {
  const [selected, setSelected] = useState<string | null>(null)
  const monthEntries = entries.filter(entry => entry.date.slice(0, 7) === month && entry.type === 'expense')
  const totals = expensesByCategory(monthEntries)
  const expenses = totals.reduce((sum, category) => sum + category.cents, 0)
  return (
    <Card className="category-report">
      <CardHeader title="Para onde foi sua grana?" description={`Gastos de ${monthName(month)}. Toque em uma categoria para ver os lançamentos.`} />
      {totals.length ? (
        <div className="category-panel">
          <DonutChart
            segments={totals.map(category => ({ label: category.name, value: category.cents, formattedValue: currency(category.cents), color: categoryColor(category.name).color }))}
            centerValue={currency(expenses)}
            centerLabel="no mês"
          />
          <div className="category-list">
            {totals.map(category => (
              <button type="button" className="category-row" key={category.name} onClick={() => setSelected(selected === category.name ? null : category.name)} aria-label={`Ver lançamentos de ${category.name}`} aria-pressed={selected === category.name}>
                <i style={{ background: categoryColor(category.name).color }} />
                <strong>{category.name}</strong><span>{currency(category.cents)}</span><small>{percent(category.cents, expenses)}%</small>
                <ProgressBar value={percent(category.cents, expenses)} size="thin" label={`Percentual de ${category.name} nos gastos de ${monthName(month)}`} />
              </button>
            ))}
          </div>
        </div>
      ) : <EmptyState icon={<Activity size={24} />} title="Tudo tranquilo por aqui" text="Quando você registrar gastos neste mês, eles aparecem por categoria." />}
      {selected && <><ReportDetails key={`${month}-${selected}`} title={selected} entries={monthEntries.filter(entry => entry.category === selected && !entry.cardPaymentId)} /><Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Fechar detalhes</Button></>}
    </Card>
  )
}
