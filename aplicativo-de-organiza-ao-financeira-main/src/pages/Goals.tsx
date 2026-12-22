import { Activity, Check, Pencil, Plus, Target } from 'lucide-react'
import { currency, displayDate, percent } from '../data'
import type { Analysis, Goal } from '../data'
import { Badge, Button, EmptyState, GoalCard, Help, rarityOf } from '../ui'
import type { PageProps } from './shared'

export function GoalsPage({ state, analysis, analysisLoading, analyze, open, editGoal, contributeTo }: PageProps & {
  analysis: Record<string, Analysis>
  analysisLoading: string | null
  analyze: (goal: Goal) => void
}) {
  const openGoal = () => { editGoal(null); open('goal') }

  return (
    <>
      {state.goals.length ? (
        <div className="tile-grid">
          {state.goals.map(goal => {
            const progress = percent(goal.savedCents, goal.targetCents)
            const done = goal.savedCents >= goal.targetCents
            const result = analysis[goal.id]
            const rarity = rarityOf(result?.difficulty)
            return (
              <GoalCard
                key={goal.id}
                className="goal-tile"
                title={goal.title}
                icon={goal.icon}
                kind={<Badge tone={goal.kind === 'sonho' ? 'primary' : 'neutral'}>{goal.kind === 'sonho' ? 'Sonho' : 'Meta'}</Badge>}
                description={<span className="goal-deadline">{goal.deadline ? `Até ${displayDate(goal.deadline)}` : 'Sem prazo definido'}</span>}
                progress={progress}
                actions={(
                  <div className="tile-actions">
                    <button type="button" className="icon-button" onClick={() => { editGoal(goal); open('goal') }} aria-label={`Editar ${goal.title}`} title="Editar"><Pencil size={16} /></button>
                  </div>
                )}
              >
                <div className="goal-values">
                  <strong>{currency(goal.savedCents)}</strong>
                  <span>de {currency(goal.targetCents)}</span>
                </div>
                <div className="goal-progress-label">
                  <span>{progress}% concluído</span>
                  <span>Faltam {currency(Math.max(0, goal.targetCents - goal.savedCents))}</span>
                </div>
                <div className="milestones" aria-label="Marcos de progresso do objetivo">
                  {[10, 25, 50, 75, 100].map(milestone => (
                    <span key={milestone} className={`milestone ${goal.milestones.includes(milestone) ? 'reached' : ''}`} title={`Marco de ${milestone}%`}>
                      {goal.milestones.includes(milestone) ? <Check size={13} /> : milestone}
                    </span>
                  ))}
                </div>
                <Button variant="secondary" wide disabled={done} onClick={() => { contributeTo(goal); open('contribution') }}>
                  {done ? <><Check size={17} />Objetivo alcançado</> : <><Plus size={17} />Registrar progresso</>}
                </Button>
                {goal.kind === 'sonho' && (
                  <div className="analysis-box">
                    <button type="button" className="analysis-trigger" onClick={() => analyze(goal)} disabled={analysisLoading === goal.id}>
                      <Activity size={15} />
                      {analysisLoading === goal.id ? 'Analisando...' : result ? 'Atualizar análise' : 'Analisar dificuldade'}
                    </button>
                    {result && <AnalysisResult result={result} rarity={rarity} />}
                  </div>
                )}
              </GoalCard>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={<Target size={30} />} title="Todo sonho começa com um primeiro passo" text="Crie uma meta ou um sonho e acompanhe seu caminho até lá." action={<Button onClick={openGoal}><Plus size={17} />Criar objetivo</Button>} />
      )}

      <Help title="Como funcionam metas e sonhos"><p>O progresso é um registro: ele não movimenta suas contas nem usa a reserva. Os marcos de 10%, 25%, 50%, 75% e 100% contam uma única vez. A dificuldade dos sonhos usa seus últimos 6 meses completos.</p></Help>
    </>
  )
}

function AnalysisResult({ result, rarity }: { result: Analysis; rarity?: { tone: Parameters<typeof Badge>[0]['tone']; label: string } }) {
  if (result.status !== 'ready') {
    return (
      <div className="analysis-result">
        <strong>{result.status === 'expired' ? 'Prazo encerrado' : 'Dados insuficientes'}</strong>
        <p>{result.status === 'expired' ? 'Ajuste o prazo para uma nova análise.' : 'Estamos conhecendo seu ritmo financeiro. Continue registrando suas movimentações para analisarmos melhor a dificuldade deste sonho.'}</p>
      </div>
    )
  }
  return (
    <div className="analysis-result">
      <strong>
        {result.difficulty}
        {rarity && <Badge tone={rarity.tone}>{rarity.label}</Badge>}
        <Badge tone="outline">Confiança {result.confidence}</Badge>
      </strong>
      <p>
        Você consegue guardar cerca de {currency(result.capacityCents ?? 0)} por mês.{' '}
        {result.monthsLeft ? `Para chegar no prazo, precisa de ${currency(result.needMonthlyCents ?? 0)} por mês.` : `Tempo estimado: ${Math.ceil(result.estimatedMonths ?? 0)} meses.`}
      </p>
    </div>
  )
}
