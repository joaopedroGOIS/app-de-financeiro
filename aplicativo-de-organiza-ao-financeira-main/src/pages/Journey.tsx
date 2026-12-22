import { CheckCircle2, Flame, Gem, Medal } from 'lucide-react'
import { displayDate } from '../data'
import { HeroHud } from '../components/RpgHud'
import { FinancialRoutines } from '../FinancialRoutines'
import { behaviorName, RewardHistory } from '../gamification'
import { MissionsSection } from '../Missions'
import { Card, CardHeader } from '../ui'
import type { PageProps } from './shared'

/* ==========================================================================
   Jornada — toda a camada de jogo num lugar só. Exibe apenas o que o servidor
   registrou: XP, nível, Graninhas, sequência, missões e marcos.
   ========================================================================== */

export function JourneyPage({ state, go, onUpdated }: PageProps & { onUpdated?: () => Promise<void> }) {
  const game = state.gamification
  const milestones = game?.milestones.map(item => ({ id: item.goal_id, title: item.title, milestone: item.milestone })) ?? state.goals.flatMap(goal => goal.milestones.map(milestone => ({ id: goal.id, title: goal.title, milestone })))
  const history = [
    { title: 'Hábitos e missões concluídos', icon: CheckCircle2, rows: (game?.behaviors ?? []).map(item => ({ key: `${item.code}:${item.period_start}`, name: behaviorName(item.code, item.kind), detail: displayDate(item.period_start) })) },
    { title: 'Marcos da sua sequência', icon: Flame, rows: (game?.streakMilestones ?? []).map(item => ({ key: `${item.cycle_start}:${item.milestone}`, name: `${item.milestone} dias de constância`, detail: `Começou em ${displayDate(item.cycle_start)}` })) },
    { title: 'Classes que você alcançou', icon: Gem, rows: (state.financialClass?.history ?? []).map(item => ({ key: item.id, name: item.class_code, detail: new Date(item.created_at).toLocaleDateString('pt-BR') })) },
  ].filter(section => section.rows.length)

  return (
    <div className="stack">
      <HeroHud state={state} onProfile={() => go('perfil')} />
      <MissionsSection missions={state.missions} onRegister={() => go('entries')} />
      <div className="two-columns">
        {onUpdated && <section id="financial-routines" tabIndex={-1}><FinancialRoutines state={state} onUpdated={onUpdated} /></section>}
        <Card>
          <CardHeader title="Conquistas das metas" />
          {milestones.length ? <ul className="reward-history">{milestones.map(item => <li key={`${item.id}-${item.milestone}`}><Medal size={18} /><div><strong>{item.milestone}% de {item.title}</strong></div></li>)}</ul>
            : <p className="muted">Quando uma meta passar de 10%, a conquista aparece aqui. <button type="button" className="text-action" onClick={() => go('goals')}>Ver metas</button></p>}
        </Card>
      </div>
      <RewardHistory game={game} limit={8} />
      {history.map(section => (
        <details className="card more-details" key={section.title}>
          <summary>{section.title}<small>{section.rows.length}</small></summary>
          <ul className="reward-history">{section.rows.map(row => <li key={row.key}><section.icon size={18} /><div><strong>{row.name}</strong><small>{row.detail}</small></div></li>)}</ul>
        </details>
      ))}
    </div>
  )
}
