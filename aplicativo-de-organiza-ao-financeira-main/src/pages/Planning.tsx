import type { State } from '../data'
import { MonthlyBudgets } from '../MonthlyBudgets'
import { RecurringExpenses } from '../RecurringExpenses'

/** Planejamento: quanto pretendo gastar e o que se repete todo mês. */
export function PlanningPage({ state, month, onUpdated }: { state: State; month: string; onUpdated: () => Promise<unknown> }) {
  return (
    <div className="two-columns">
      <MonthlyBudgets key={`budget:${month}`} month={month} state={state} />
      <RecurringExpenses key={`recurring:${month}`} state={state} month={month} onUpdated={onUpdated} />
    </div>
  )
}
