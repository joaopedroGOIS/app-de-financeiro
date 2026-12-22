import {useEffect,useState} from 'react'
import {CheckCircle2} from 'lucide-react'
import {api,dateToday} from './data'
import type {State} from './data'
import {Button,Card,CardHeader,ProgressBar} from './ui'
export function firstStepStatus(state:Pick<State,'accounts'|'entries'>,budgetCount:number|null) {
 return [state.accounts.length>0,state.entries.some(e=>e.type!=='adjustment'&&!e.cardPaymentId),budgetCount===null?null:budgetCount>0]
}
export function FirstSteps({state,budgetRevision=0,onAccount,onEntry,onBudget}:{state:State;budgetRevision?:number;onAccount:()=>void;onEntry:()=>void;onBudget:()=>void}) {
 const storageKey=`granae:first-steps:${state.user.id}`
 const [hidden,setHidden]=useState(()=>{try{return localStorage.getItem(storageKey)==='hidden'}catch{return false}})
 const [budgetCount,setBudgetCount]=useState<number|null>(null),[budgetError,setBudgetError]=useState(false)
 const month=dateToday().slice(0,7)
 useEffect(()=>{let active=true;setBudgetCount(null);setBudgetError(false);api<{budgets:unknown[]}>(`/budgets?month=${month}`).then(data=>{if(active)setBudgetCount(data.budgets.length)}).catch(()=>{if(active)setBudgetError(true)});return()=>{active=false}},[month,budgetRevision,state.user.id])
 const hide=()=>{setHidden(true);try{localStorage.setItem(storageKey,'hidden')}catch{/* This preference is optional. */}}
 const status=firstStepStatus(state,budgetCount),done=status.filter(Boolean).length
 if(hidden||done===3||(done===2&&status[2]===null))return null
 const steps=[{title:'Sua conta e o saldo inicial',text:'Cadastre a conta do dia a dia com o saldo de hoje.',action:status[0]?'Ver contas':'Criar primeira conta',onClick:onAccount},{title:'Sua primeira movimentação',text:'Registre um gasto ou uma receita que já aconteceu.',action:status[1]?'Ver movimentações':'Registrar movimentação',onClick:onEntry},{title:'Um limite para este mês',text:'Escolha uma categoria e diga quanto pretende gastar.',action:'Ver orçamento',onClick:onBudget}]
 return <Card className="first-steps-panel"><CardHeader title="Primeiros passos" description={`${done} de 3 prontos`} action={<button type="button" className="text-action" onClick={hide}>Dispensar</button>}/><ProgressBar value={done/3*100} label="Etapas dos primeiros passos"/>
  <ol className="first-steps-list">{steps.map((step,index)=><li key={step.title}><span className={status[index]?'done':''}>{status[index]?<CheckCircle2 size={20}/>:index+1}</span><div><strong>{step.title}</strong>{!status[index]&&<p>{step.text}</p>}{index===2&&status[2]===null&&<small>{budgetError?'Não deu para verificar agora.':'Verificando…'}</small>}{!status[index]&&<Button size="sm" variant="secondary" onClick={step.onClick}>{step.action}</Button>}</div></li>)}</ol>
 </Card>
}
