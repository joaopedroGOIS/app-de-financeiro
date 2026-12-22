import { CheckCircle2 } from 'lucide-react'
import type { Mission, Missions } from './data'
import { displayDate } from './data'
import { Badge, Card, CardHeader, Help, ProgressBar } from './ui'

const statusNames = { available: 'Disponível', in_progress: 'Em andamento', completed: 'Concluída', expired: 'Expirada' }
const periodNames: Record<string, string> = { week: 'Semanal', month: 'Mensal', quarter: 'Trimestral' }
const count = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`

export function missionRemaining(mission: Mission) {
  return { days: Math.max(0, mission.requiredDays - mission.days), reviews: Math.max(0, mission.requiredReviews - mission.reviews) }
}

export function MissionCard({ mission, onRegister }: { mission: Mission; onRegister?: () => void }) {
  const done = mission.status === 'completed', expired = mission.status === 'expired', remaining = missionRemaining(mission)
  const left = [remaining.days ? count(remaining.days, 'dia', 'dias') : '', remaining.reviews ? count(remaining.reviews, 'revisão', 'revisões') : ''].filter(Boolean).join(' e ')
  const openRoutines = () => {
    const section = document.getElementById('financial-routines')
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    section?.focus({ preventScroll: true })
  }
  return (
    <article className={`quest ${done ? 'quest-done' : ''}`}>
      <header><h3>{done && <CheckCircle2 size={18} aria-hidden="true" />}{mission.name}</h3><Badge tone={done ? 'success' : expired ? 'neutral' : mission.status === 'in_progress' ? 'primary' : 'outline'}>{statusNames[mission.status]}</Badge></header>
      <div className="quest-objective"><p><span>Dias com registro</span><strong>{Math.min(mission.days, mission.requiredDays)}/{mission.requiredDays}</strong></p><ProgressBar value={mission.requiredDays > 0 ? mission.days / mission.requiredDays * 100 : 0} tone={done ? 'success' : ''} label={`Dias financeiros de ${mission.name}`} /></div>
      {mission.requiredReviews > 0 && <div className="quest-objective"><p><span>{mission.period === 'quarter' ? 'revisões mensais' : 'revisões semanais'}</span><strong>{Math.min(mission.reviews, mission.requiredReviews)}/{mission.requiredReviews}</strong></p><ProgressBar value={mission.reviews / mission.requiredReviews * 100} tone={done ? 'success' : ''} label={`Revisões de ${mission.name}`} /></div>}
      <p className="quest-prize"><b>+{mission.xp} XP</b> <b>+{mission.graninha} Graninhas</b><small>{periodNames[mission.period] ?? 'Missão'}, {expired ? 'terminou em' : 'até'} {displayDate(mission.end)}</small></p>
      <p className="muted">{done ? 'Recompensa registrada.' : expired ? 'Este período terminou, sem perda de XP.' : left ? `Faltam ${left}. A recompensa é automática.` : 'Tudo pronto. A recompensa é automática e chega em instantes.'}</p>
      {!done && !expired && onRegister && <div className="button-row">
        {remaining.days > 0 && <button type="button" className="text-action" onClick={onRegister}>Ver extrato</button>}
        {remaining.reviews > 0 && <button type="button" className="text-action" onClick={openRoutines}>Revisar meus registros</button>}
      </div>}
    </article>
  )
}

export function MissionsSection({ missions, onRegister }: { missions?: Missions; onRegister?: () => void }) {
  if (!missions) return <Card><CardHeader title="Missões indisponíveis" /><p>Não foi possível carregar suas missões. Atualize a página para tentar novamente.</p></Card>
  const completed = missions.current.filter(mission => mission.status === 'completed').length
  return (
    <section className="card" aria-label="Missões financeiras">
      <CardHeader title="Missões" description={missions.current.length ? `${completed} de ${missions.current.length} concluídas neste período` : undefined} />
      {missions.current.length ? <div className="quest-grid">{missions.current.map(mission => <MissionCard key={`${mission.code}:${mission.start}`} mission={mission} onRegister={onRegister} />)}</div> : <p>Nenhuma missão ativa neste momento.</p>}
      <Help title="Como avançar nas missões"><p>Um dia com receita ou gasto registrado vale para todas as missões, uma vez por dia. Não gastou nada? Confirme na rotina abaixo. Compras no cartão não contam como registro diário, para nunca premiar gasto.</p></Help>
      {!!missions.previous.length && <details className="more-details"><summary>Períodos anteriores</summary><div className="quest-grid">{missions.previous.map(mission => <MissionCard key={`${mission.code}:${mission.start}`} mission={mission} />)}</div></details>}
    </section>
  )
}
