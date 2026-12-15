"use client";
import React,{useEffect,useState} from 'react';
const demo=[
{id:'WIFI-01',protocol:'Wi-Fi',name:'Medidor de energia',brand:'Shelly',model:'Pro 3EM · fase A',machine:'BT-03',status:'Dados recebidos',metrics:{voltage:127.1,current:8.3,power:912},note:'Exemplo simulado de leitura pela API local.'},
{id:'BLE-01',protocol:'Bluetooth',name:'Sensor ambiental',brand:'Shelly',model:'BLU H&T',machine:'AC-04',status:'Dados recebidos',metrics:{temperature:28.4,humidity:60,battery:89},note:'Exemplo simulado de BLE via Home Assistant/BTHome.'},
{id:'ZB-01',protocol:'Zigbee',name:'Medidor Zigbee',brand:'Nova Digital',model:'MS-63A',status:'Pareado, sem leitura recente',metrics:{},note:'O exemplo mostra que pareamento não é o mesmo que receber telemetria.'}];
const fields={voltage:['Tensão','V'],current:['Corrente','A'],power:['Potência ativa','W'],energy:['Energia','kWh'],temperature:['Temperatura','°C'],humidity:['Umidade','%'],battery:['Bateria','%'],signal:['Sinal','dBm'],state:['Estado do módulo','']};
const routes={
 'Wi-Fi':['Shelly pela API local','Shelly Gen1 pela leitura /status; Gen2 ou superior pela API RPC compatível. Outros modelos podem entrar por entidades já disponíveis no Home Assistant.','https://shelly-api-docs.shelly.cloud/gen2/'],
 'Bluetooth':['BLE por adaptador ou proxy','Pareie no Home Assistant com uma integração compatível, como BTHome para o BLU H&T. A central lê as entidades autorizadas; não usa o Bluetooth do navegador.','https://www.home-assistant.io/integrations/bthome/'],
 'Zigbee':['Coordenador com Zigbee2MQTT','Pareie no coordenador e confira se o modelo oferece os campos que você precisa. O Sentinela assina só os tópicos dos dispositivos cadastrados.','https://www.zigbee2mqtt.io/devices/MS-63A.html']};
const format=v=>typeof v==='number'?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}).format(v):v;
export function Connections({state}){const [filter,setFilter]=useState('Todos'),[online,setOnline]=useState(null),[tried,setTried]=useState(false),[busy,setBusy]=useState(false),[force,setForce]=useState(0),[seenGateway,setSeenGateway]=useState(false);
 useEffect(()=>{let active=true,timer,ctl;
 if(!['http:','https:'].includes(location.protocol)||!['127.0.0.1','localhost'].includes(location.hostname)){setTried(true);return}
 async function poll(){if(!active)return;ctl=new AbortController();let timeout=setTimeout(()=>ctl.abort(),7500);setBusy(true);try{const r=await fetch('/api/conexoes',{cache:'no-store',signal:ctl.signal});if(!r.ok)throw Error();const x=await r.json();if(x.mode!=='local'||!Array.isArray(x.devices))throw Error();if(active){setSeenGateway(true);setOnline(x.devices)}}catch{if(active)setOnline(null)}finally{clearTimeout(timeout);if(active){setBusy(false);setTried(true);timer=setTimeout(poll,8000)}}}
 poll();return()=>{active=false;clearTimeout(timer);ctl?.abort()}
 },[force]);
 const sample=online===null&&!seenGateway, disconnected=online===null&&seenGateway;
 const devices=online??(sample?demo:[]);
 const shown=devices.filter(d=>filter==='Todos'||filter===d.protocol);
 return <div className="pro connections">
 <section className="glass pro-hero"><div><p className="pro-kicker"><span>03</span> TELEMETRIA E INTEGRAÇÃO</p><h1>Central de conexões</h1><p>Wi-Fi, Bluetooth e Zigbee · leitura de dados, sem acionamento de máquinas.</p></div><span className={'chip '+(sample?'demo':'link-live')}>{sample?'DADOS SIMULADOS':disconnected?'GATEWAY INDISPONÍVEL':'GATEWAY LOCAL'}</span></section>
 <div className="connection-top"><div className="connection-filters" role="group" aria-label="Filtrar por protocolo">{['Todos','Wi-Fi','Bluetooth','Zigbee'].map(k=><button key={k} className="secondary" type="button" aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k}</button>)}</div>{!sample&&<button className="secondary" disabled={busy} onClick={()=>setForce(x=>x+1)}>{busy?'Consultando…':'Atualizar leituras'}</button>}</div>
 <p className="admin-only">{sample?(tried?'Prévia: nenhum equipamento real foi consultado. Instale o gateway local para ler módulos cadastrados.':'Verificando se o gateway local está disponível…'):(disconnected?'O gateway deixou de responder. Nenhum dado simulado substituiu as leituras reais.':'Gateway acessível neste computador. O status das conexões não altera automaticamente a condição das máquinas no painel.')}</p>
 <div className="connection-grid">{shown.length?shown.map(d=><article key={d.id} className={'glass connection-card '+(d.status==='Dados recebidos'?'ok':d.status==='Sem comunicação'?'stop':'warning')}>
 <div className="asset-head"><span className="asset-id">{d.protocol} · {d.id}</span><span className="state-pro">{d.status}</span></div><h2>{d.name}</h2><p className="small-label">{[d.brand,d.model].filter(Boolean).join(' · ')}</p>
 <dl className="pro-readings">{Object.entries(d.metrics||{}).filter(([k])=>fields[k]).map(([k,v])=><div key={k}><dt>{fields[k][0]}</dt><dd>{format(v)} {fields[k][1]}</dd></div>)}{!Object.keys(d.metrics||{}).length&&<div><dt>Telemetria</dt><dd>Sem leitura disponível</dd></div>}</dl>
 <p className="note">{sample?'Exemplo, não recebido de um sensor.':d.at?'Registro: '+new Date(d.at).toLocaleString('pt-BR'):'Sem horário de leitura verificado.'}</p><p className="sub">{d.note}</p>
 {d.machine&&(state.machines.some(m=>m.id===d.machine)?<button className="asset-open" data-open={d.machine}>Prontuário · {d.machine}</button>:<p className="note">Ativo de referência: {d.machine}</p>)}
 </article>):<p className="empty">{devices.length?'Nenhum equipamento neste protocolo.':'Nenhum dispositivo cadastrado no gateway.'}</p>}</div>
 <div className="pro-section"><div><p>CONFIGURAÇÃO</p><h2>Como conectar</h2></div></div><div className="connection-grid">{Object.entries(routes).filter(([k])=>filter==='Todos'||filter===k).map(([k,[title,copy,url]])=><section className="glass connection-card" key={k}><span className="asset-id">{k}</span><h2>{title}</h2><p className="sub">{copy}</p><a href={url} target="_blank" rel="noreferrer">Documentação oficial</a></section>)}</div>
 <p className="note">A marca ou a presença na rede não garante integração. Confira o modelo exato, a versão do firmware e as medições expostas. Não há descoberta de rede nem pareamento automatizado nesta versão.</p></div>;
}
