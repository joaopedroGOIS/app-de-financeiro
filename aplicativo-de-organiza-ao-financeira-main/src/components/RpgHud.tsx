import { PixelIcon } from './PixelIcon'
import { AvatarFigure } from '../avatar/Avatar'
import { equippedOf, lookFor } from '../avatar/look'
import { cosmetic } from '../cosmetics'
import type { State } from '../data'
import { levelProgress } from '../gamification'

/* ==========================================================================
   Quadro do personagem — só apresentação. Tudo vem do estado já confirmado
   pelo servidor. Aparece na Jornada; nas telas de dinheiro fica só o selo
   compacto (PlayerChip) no topo.
   ========================================================================== */

export function HeroHud({ state, onProfile }: { state: State; onProfile: () => void }) {
  const bar = levelProgress(state.progress)
  const { level, xp_total: xp, graninha_balance: coins } = state.progress
  const streak = state.stats.streak
  return (
    <section className="window rpg-hud" aria-label="Seu personagem">
      <button type="button" className="rpg-hud-hero" onClick={onProfile} aria-label="Abrir perfil">
        <span className="rpg-hex" aria-hidden="true">{level}</span>
        <span className="rpg-hud-avatar"><AvatarFigure look={lookFor(state)} scale={1.25} /></span>
        <span className="rpg-hud-id">
          <strong>{state.user.name}</strong>
          <small>{cosmetic(equippedOf(state, 'title')).name} · Nível {level}</small>
          <small>Classe <b>{state.stats.financialClass ?? 'aguardando sincronização'}</b></small>
        </span>
      </button>
      <div className="rpg-hud-xp">
        <div className="rpg-bar-label"><span><PixelIcon name="star" size={24} />Experiência</span><small>{bar.required ? `${bar.earned} de ${bar.required} XP` : `${xp} XP`}</small></div>
        <div className="rpg-track" role="progressbar" aria-label="Progresso de XP para o próximo nível" aria-valuenow={Math.round(bar.percent)} aria-valuemin={0} aria-valuemax={100}>
          <div className="rpg-fill xp" style={{ width: `${bar.percent}%` }} />
        </div>
        {!state.progress.curveVersion && <small className="rpg-note">A curva oficial de XP ainda não está configurada.</small>}
      </div>
      <div className="rpg-hud-chips">
        <span className={`rpg-chip fire ${streak ? '' : 'off'}`} title={`${streak} dias de sequência`} role="img" aria-label={`${streak} dias de sequência`}><PixelIcon name="flame" size={24} /><span aria-hidden="true">{streak} <small>{streak === 1 ? 'dia' : 'dias'}</small></span></span>
        <span className="rpg-chip gold" title={`${coins} Graninhas`} role="img" aria-label={`${coins} Graninhas`}><PixelIcon name="coin" size={24} /><span aria-hidden="true">{coins} <small>Graninhas</small></span></span>
      </div>
    </section>
  )
}

/** Selo do topo: rosto, nível e Graninhas, sem competir com o dinheiro de verdade. */
export function PlayerChip({ state, onClick }: { state: State; onClick: () => void }) {
  const { level, graninha_balance: coins } = state.progress
  const bar = levelProgress(state.progress)
  return (
    <button type="button" className="player-chip" onClick={onClick} aria-label={`Abrir Jornada. Nível ${level}, ${coins} Graninhas`}>
      <span className="avatar"><AvatarFigure look={lookFor(state)} portrait scale={1.6} /></span>
      <span className="player-chip-level"><b>Nível {level}</b><i><i style={{ width: `${bar.percent}%` }} /></i></span>
      <span className="player-chip-coins"><PixelIcon name="coin" size={18} />{coins}</span>
    </button>
  )
}
