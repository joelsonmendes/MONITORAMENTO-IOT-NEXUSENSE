"use client";
import React,{useEffect,useState} from 'react';
const labels={ok:'Em operação',warning:'Em atenção',stop:'Parada',offline:'Sem comunicação'};
const glyphs={ok:'●',warning:'▲',stop:'■',offline:'◌'};
function Arrow(){return <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M4 12l8-8M5 4h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>}
const models=['Cortadeira','Costuradeira','Prensa','Acabamento'];
function Equipment({type=0}){
 const faces=[<><path d="m61 57 48 25 51-25-48-23z" fill="#d8f3ff"/><path d="M61 57v34l48 25V82m51-25v33l-51 26" fill="#5286ab"/><path d="m74 51 39-20 33 16-38 20z" fill="#7bdaf5"/><path d="m84 36 31-16 24 12-31 16zM84 36v12l24 12V48m31-16v13l-31 15" fill="#e6f9ff"/></>,
 <><path d="m74 61 43 22 40-20-41-22z" fill="#d8f3ff"/><path d="m80 66 0 35 8 4V70m60-1v35l-8 4V73m-23 10v32" fill="#6b94b7"/><path d="m94 48 29-15 23 11-28 15zM94 48v15l24 12V59m28-15v15l-28 16" fill="#153d60"/><path d="m101 51 10 5v8l-10-5z" fill="#6be5fc"/></>,
 <><path d="m59 91 47 24 52-26-48-23z" fill="#a8c8df"/><path d="m63 36 45 23 53-27-45-22z" fill="#f0f9ff"/><path d="M63 36v15l45 24V59m53-27v15l-53 28" fill="#46759a"/><path d="M68 53v37l9 5V58m31 17v39l10-5V70m36-20v37l-8 4V54" fill="#527c9e"/><path d="m83 80 23 12 28-14-24-12z" fill="#83dff5"/><path d="m106 75 20-10v13l-20 10z" fill="#16476f"/></>,
 <><path d="m54 72 54 27 57-29-55-27z" fill="#dbeefa"/><path d="M54 72v18l54 28V99m57-29v18l-57 30" fill="#638dad"/><path d="m66 61 48 24 40-21-47-23z" fill="#163d60"/><path d="m76 56 46 24m-35-30 46 24m-36-30 47 24m-36-30 47 24" fill="none" stroke="#a4e7f6"/><path d="m67 94v12m89-14v12m-48 12v10" fill="none" strokeWidth="5"/></>];
 return <svg viewBox="0 0 220 145" role="img" aria-label={models[type%4]+' · ilustração técnica'}>
 <path d="m22 94 87 43 89-45m-165 2 75 38 75-39m-61-65 75 39m-95-48 96 49" fill="none" stroke="#84cadd" strokeOpacity=".44"/>
 <path d="m46 96 64 31 70-35-63-32z" fill="#15567a" opacity=".11"/>
 <g stroke="#1d567a" strokeWidth="1.5" strokeLinejoin="round">{faces[type%4]}</g>
 <circle cx="181" cy="37" r="3" fill="#1ba4c3"/><path d="M181 44v14h-17" fill="none" stroke="#3cafcb" strokeDasharray="3 3"/>
 </svg>;
}
function Asset({machine:m,data:a}){const [photo,setPhoto]=useState('');const blob=a?.docs?.findLast(d=>d.kind==='photo')?.blob;useEffect(()=>{setPhoto('');if(!blob)return;const reader=new FileReader();let active=true;reader.onload=()=>{if(active&&typeof reader.result==='string')setPhoto(reader.result)};reader.readAsDataURL(blob);return()=>{active=false;if(reader.readyState===1)reader.abort()}},[blob]);return <article className={'asset-pro glass '+m.state}>
 <div className="asset-head"><span className="asset-id">{m.id}</span><span className="state-pro">{glyphs[m.state]} {labels[m.state]}</span></div>
 <div className="asset-visual" data-thumbnail={photo?'photo':'illustration'}>{photo?<img alt={'Foto cadastrada: '+a.name} src={photo} onError={()=>setPhoto('')}/>:<Equipment type={m.type}/>}</div>
 <h3>{a?.name??m.name}</h3><div className="asset-kind">{a?'CADASTRO LOCAL':'ATIVO DE DEMONSTRAÇÃO'}</div>
 <dl className="pro-readings">
 {(a?[['Modelo',a.model||'—'],['Horímetro manual',a.hours==null?'—':a.hours+' h'],['Documentos',a.docs.length]]:[['Temperatura',m.temp],['Vibração',m.vib],['Potência ativa',m.kw],['Horas de uso',m.h.toLocaleString('pt-BR')+' h']]).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
 </dl><p className="asset-timestamp">{a ? "Último registro" : "Última leitura simulada"}: {m.sample}</p><button className="asset-open" data-open={m.id}>Abrir prontuário <Arrow/></button>
 </article>}
export function Dashboard({state}){const {machines,registry,events,filter,page}=state;const gallery=page==='maquinas';const visible=machines.filter(x=>!filter||filter===x.state);return <div className="pro">
 <section className="pro-hero glass"><div><p className="pro-kicker"><span>{gallery?'02':'01'}</span> CENTRAL DE OPERAÇÕES</p><h1>{gallery?'Máquinas cadastradas':'Painel industrial'}</h1><p>{gallery?'Consulte a miniatura e o prontuário de cada ativo.':'Condição das máquinas, histórico de manutenção e documentos técnicos da linha.'}</p></div><button type="button" className="pro-cta" data-page="admin"><b aria-hidden="true">＋</b> Cadastrar máquina</button></section>
 <div className="pro-metrics">{Object.entries(labels).map(([k,v])=><button className={'kpi glass '+k} key={k} aria-pressed={filter===k} data-filter={k}><span className="kpi-icon" aria-hidden="true">{glyphs[k]}</span><span><b>{machines.filter(m=>m.state===k).length}</b><span>{v}</span></span></button>)}</div>
 <div className="pro-section"><div><p>GESTÃO DE ATIVOS</p><h2>Máquinas da linha</h2></div>{filter?<button className="secondary" data-clear>Limpar filtro</button>:<span>{machines.length} ativos · {registry.length} locais</span>}</div>
 <div className="pro-assets">{visible.length?visible.map(m=><Asset key={m.id} machine={m} data={registry.find(a=>a.id===m.id)}/>):<p className="empty">Nenhuma máquina nessa condição.</p>}</div>
 {!gallery&&<div className="pro-foot">
 <section className="glass pro-box"><h2>Atividade recente</h2><p className="small-label">Eventos das máquinas de demonstração</p>{events.slice(0,3).map((e,i)=><button key={i} className={'event '+e.state} data-open={e.id}><i aria-hidden="true">{glyphs[e.state]}</i><span><b>{e.id}</b> · {e.text}<small>{e.time} · Simulado</small></span></button>)}</section>
 <section className="glass pro-box"><h2>Documentação industrial</h2><p className="small-label">Manuais, datasheets, esquemas e prontuários organizados por máquina.</p><div className="pro-doc"><span>▤</span><div><b>Consulta por etiqueta</b><small>Localize o ativo pelo código do QR.</small></div></div><button className="asset-open" data-page="qr">Buscar prontuário <Arrow/></button></section>
 </div>}<p className="note">Prévia local: exemplos simulados, sem telemetria. Novos cadastros e documentos ficam neste navegador.</p></div>}

