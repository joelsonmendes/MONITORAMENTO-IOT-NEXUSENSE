"use client";
import React,{useState} from 'react';
const base={type:'Substituição de sensor (simulação)',date:'2027-01-12',place:'Linha de produção · Prensa BT-03',procedure:'PROC-DEMO-01 · revisão 1',apr:'APR-DEMO-01 · revisão 1',executor:'tecnico',approver:'revisor'};
const people={tecnico:'Rafael Lima (executor fictício)',reserva:'Clara Sousa (executora fictícia)',revisor:'Patrícia Costa (revisora fictícia)',encarregado:'Diego Alves (encarregado fictício)'};
const scope={tecnico:{employee:'tecnico',asset:'BT-03',role:'executar',type:base.type},reserva:{employee:'reserva',asset:'BT-03',role:'executar',type:base.type},revisor:{employee:'revisor',asset:'BT-03',role:'aprovar',type:base.type}};
export function WorkOrders(){const [order,setOrder]=useState(base),[stage,setStage]=useState('Rascunho'),[log,setLog]=useState([]),[verified,setVerified]=useState({revisor:true}),[version,setVersion]=useState(1),[reason,setReason]=useState(''),[message,setMessage]=useState('');
 const approved=stage==='OS aprovada';const auth=(id,role)=>verified[id]&&scope[id]?.asset==='BT-03'&&scope[id]?.role===role&&scope[id]?.type===order.type;
 const issues=[...Object.entries({type:'Tipo de serviço',date:'Data',place:'Local',procedure:'Procedimento',apr:'Referência da APR'}).filter(([k])=>!order[k].trim()).map(([,v])=>v+' não informado.'),...(!auth(order.executor,'executar')?['Autorização do executor não conferida para esta atividade.']:[]),...(!auth(order.approver,'aprovar')?['A pessoa selecionada não tem autorização de aprovação para esta atividade.']:[])];
 function add(action,who,details,snapshot){setLog(a=>[{action,who,details,version,stamp:new Date().toLocaleString('pt-BR'),snapshot},...a])}
 function change(e){if(approved)return;setOrder({...order,[e.target.name]:e.target.value});setMessage('')}
 function send(e){e.preventDefault();setStage('Em revisão');add('Enviada para revisão',people.encarregado,'Solicitação de intervenção na BT-03.');setMessage('OS enviada. A revisão ainda não libera a execução.')}
 function confirm(id){setVerified({...verified,[id]:true});add('Registro de autorização fictício conferido','Cadastro de exemplo',people[id]);setMessage('Conferência simulada registrada; ela não tem validade para trabalho real.')}
 function decide(good){if(stage!=='Em revisão')return;if(!auth(order.approver,'aprovar')||(good&&issues.length)){setMessage('Não foi possível decidir: verifique as pendências.');return}if(!good&&!reason.trim()){setMessage('Informe o motivo da devolução.');return}
 if(good){setStage('OS aprovada');add('Aprovação documental',people[order.approver],'Aguardando avaliação no local.',{...order});setMessage('OS aprovada · aguardando avaliação no local.');}
 else{setStage('Devolvida para correção');add('Devolvida',people[order.approver],reason.trim());setMessage('A aprovação não foi concedida.');setReason('');}}
 function revise(){add('Revisão aberta',people.encarregado,'A aprovação anterior não vale para a nova versão.');setVersion(v=>v+1);setStage('Rascunho');setMessage('Nova revisão em rascunho; deve passar por aprovação.')}
 return <div className="pro os-view"><section className="pro-hero glass"><div><p className="pro-kicker"><span>04</span> MANUTENÇÃO · APROVAÇÃO</p><h1>Ordens de serviço</h1><p>OS-DEMO-001 · Prensa BT-03 · revisão {version}</p></div><span className="chip demo">{stage}</span></section>
 <p className="admin-only">Demonstração local com pessoas e documentos fictícios. A aprovação abaixo é documental, não autoriza intervenção real nem aciona a máquina. Não há gravação entre sessões.</p>
 <div className="os-grid"><section className="panel stack"><h2>Ordem de serviço</h2><p className="sub">Solicitante: {people.encarregado}</p>
 <form className="stack" onSubmit={send}><fieldset className="os-fields" disabled={approved||stage==='Em revisão'}><div className="fields">{[['type','Tipo de serviço','text'],['date','Data','date'],['place','Local','text'],['procedure','Procedimento / revisão','text'],['apr','APR / revisão','text']].map(([name,label,type])=><label key={name}>{label}<input name={name} type={type} value={order[name]} required maxLength={120} onChange={change}/></label>)}
 <label>Executor<select name="executor" onChange={change} value={order.executor}><option value="tecnico">{people.tecnico}</option><option value="reserva">{people.reserva}</option></select></label>
 <label>Aprovador<select name="approver" onChange={change} value={order.approver}><option value="revisor">{people.revisor}</option><option value="encarregado">{people.encarregado}</option></select></label></div></fieldset>
 {(stage==='Rascunho'||stage==='Devolvida para correção')&&<button className="primary">Enviar para revisão</button>}
 {approved&&<button type="button" className="secondary" onClick={revise}>Abrir nova revisão</button>}</form>
 {stage==='Em revisão'&&<button className="secondary" type="button" onClick={revise}>Retirar e abrir nova revisão</button>}</section>
 <section className="panel stack"><h2>Conferência e decisão</h2><div className="list">{issues.length?issues.map(i=><p className="sub bad" key={i}>• {i}</p>):<p className="sub">Sem pendências documentais neste exemplo.</p>}</div>
 {!approved&&!verified[order.executor]&&<button className="secondary" type="button" onClick={()=>confirm(order.executor)}>Simular conferência da autorização do executor</button>}
 {stage==='Em revisão'&&<><button className="primary" type="button" disabled={issues.length>0} onClick={()=>decide(true)}>Aprovar OS</button><label className="os-reason">Motivo da devolução<textarea value={reason} onChange={e=>setReason(e.target.value)} maxLength={400} rows={2}/></label><button type="button" className="secondary" disabled={!auth(order.approver,'aprovar')} onClick={()=>decide(false)}>Devolver para correção</button></>}
 {approved&&<p className="admin-only">OS aprovada · aguardando avaliação no local. A máquina continua parada nesta demonstração.</p>}
 <p className="message" role="status">{message}</p></section></div>
 <section className="panel os-audit"><h2>Histórico desta sessão</h2>{log.length?<ol className="timeline">{log.map((l,i)=><li key={i}><strong>{l.action}</strong> · revisão {l.version} · {l.who} · {l.stamp}<br/>{l.details}{l.snapshot&&<details><summary>Ver versão aprovada</summary><p>{l.snapshot.type} · {l.snapshot.date} · {l.snapshot.place}</p><p>{l.snapshot.procedure} / {l.snapshot.apr} · Executor: {people[l.snapshot.executor]}</p></details>}</li>)}</ol>:<p className="sub">Nenhuma decisão registrada ainda.</p>}</section></div>;
}

