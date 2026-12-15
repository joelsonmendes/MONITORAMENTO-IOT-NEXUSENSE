import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {isIP} from 'node:net';
import {createHash,randomBytes} from 'node:crypto';
import mqtt from 'mqtt';
const config=JSON.parse(await readFile(process.argv[2]||'conexoes.local.json','utf8'));
const devices=config.devices||[];
const known=new Set();
const profiles={shelly1:'Wi-Fi',shelly2:'Wi-Fi',z2m:'Zigbee',haBLE:'Bluetooth',haZigbee:'Zigbee',haWiFi:'Wi-Fi'};
const text=(v,n=90)=>String(v??'').slice(0,n);
const ipv4=v=>{if(isIP(v)!==4)return false;const [a,b]=v.split('.').map(Number);return a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168)};
const token=(v)=>typeof v==='string'&&/^[a-zA-Z0-9_. -]{1,64}$/.test(v);
const entity=v=>typeof v==='string'&&/^(sensor|binary_sensor|switch)\.[a-z0-9_]+$/.test(v);
const metricKeys=['voltage','current','power','energy','temperature','humidity','battery','signal','state'];
const units={voltage:'V',current:'A',power:'W',energy:'kWh',temperature:'°C',humidity:'%',battery:'%',signal:'dBm',state:''};
function endpoint(value,schemes){const u=new URL(value);if(!schemes.includes(u.protocol)||u.username||u.password||u.search||u.hash||!['','/'].includes(u.pathname)||(!ipv4(u.hostname)&&u.hostname!=='127.0.0.1'))throw Error('Use um endereço local IPv4 explícito, sem caminho ou credenciais na URL.');return u.origin=== 'null'?u.href:u.origin}
const getSecret=key=>key&&/^[A-Z_][A-Z0-9_]{0,99}$/.test(key)?process.env[key]||'':'';
if(!Array.isArray(devices)||devices.length>50)throw Error('Configure até 50 dispositivos.');
for(const d of devices){if(!token(d.id)||known.has(d.id)||!Object.hasOwn(profiles,d.profile))throw Error('Dispositivo inválido, perfil desconhecido ou código duplicado.');known.add(d.id);
 if(d.profile.startsWith('shelly')&&!ipv4(d.ip))throw Error('Informe o IPv4 privado do Shelly, sem URL.');
 if(d.profile==='z2m'&&!token(d.topic))throw Error('Nome MQTT do dispositivo inválido.');
 if(d.profile.startsWith('ha')&&(!d.entities||Object.entries(d.entities).some(([k,v])=>!metricKeys.includes(k)||!entity(v))||Object.keys(d.entities).length===0))throw Error('Informe as entidades do Home Assistant no formato sensor.nome.');
}
const baseTopic=config.mqtt?.baseTopic||'zigbee2mqtt';if(!token(baseTopic))throw Error('Tópico raiz Zigbee2MQTT inválido.');
const hass=config.homeAssistant?.url?endpoint(config.homeAssistant.url,['http:','https:']):null;
const mqttUrl=config.mqtt?.url?endpoint(config.mqtt.url,['mqtt:','mqtts:']):null;
const mqttData=new Map(),registered=new Set(),allowedTopics=new Set(devices.filter(d=>d.profile==='z2m').map(d=>d.topic));
let client,brokerOnline=false,zigbeeListed=false;
const now=()=>new Date().toISOString();
const number=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const normalized=(values)=>Object.fromEntries(Object.entries(values).filter(([k,v])=>metricKeys.includes(k)&&(number(v)!==null||(k==='state'&&typeof v==='string'&&v.length<40))));
const combine=(raw,prefix='')=>normalized({voltage:raw[prefix+'voltage'],current:raw[prefix+'current'],power:raw[prefix+'act_power']??raw[prefix+'active_power']??raw[prefix+'apower']??raw[prefix+'power'],energy:raw[prefix+'energy'],temperature:raw[prefix+'temperature']?.tC??raw[prefix+'temperature'],humidity:raw[prefix+'humidity'],battery:raw[prefix+'battery'],signal:raw[prefix+'rssi'],state:typeof raw[prefix+'output']==='boolean'?(raw[prefix+'output']?'Ligado':'Desligado'):typeof raw[prefix+'state']==='string'?raw[prefix+'state']:undefined});
function object(x){return x&&typeof x==='object'&&!Array.isArray(x)}
const parse=b=>{try{return JSON.parse(b)}catch{return null}};
if(mqttUrl&&allowedTopics.size){
 client=mqtt.connect(mqttUrl,{username:config.mqtt.username,password:getSecret(config.mqtt.passwordEnv)||undefined,connectTimeout:4500,reconnectPeriod:3000});
 client.on('connect',()=>{brokerOnline=true;zigbeeListed=false;registered.clear();mqttData.clear();client.subscribe([baseTopic+'/bridge/devices',...[...allowedTopics].flatMap(n=>[baseTopic+'/'+n,baseTopic+'/'+n+'/availability'])],{qos:0})});
 const disconnected=()=>{brokerOnline=false;zigbeeListed=false;registered.clear();mqttData.clear()};
 client.on('offline',disconnected);client.on('close',disconnected);client.on('error',()=>{if(!client.connected)disconnected()});
 client.on('message',(topic,buf,pkt)=>{if(buf.length>512e3)return;const payload=parse(buf.toString());if(topic===baseTopic+'/bridge/devices'){if(Array.isArray(payload)){zigbeeListed=true;registered.clear();for(const x of payload){if(allowedTopics.has(x?.friendly_name)&&x.type!=='Coordinator')registered.add(x.friendly_name)}}return}
 const rest=topic.slice(baseTopic.length+1),[id,sub]=rest.split('/');if(!allowedTopics.has(id))return;
 const prev=mqttData.get(id)||{};
 if(sub==='availability'){const v=payload?.state??buf.toString();if(['online','offline'].includes(v))mqttData.set(id,{...prev,availability:v});return}
 if(!object(payload))return;
 mqttData.set(id,{...prev,data:payload,at:pkt.retain?null:now(),retained:!!pkt.retain});
 });
}
function hash(alg,s){return createHash(alg).update(s).digest('hex')}
function digest(challenge,user,pass,path){if(!/^Digest /i.test(challenge))return null;
 const parts={};for(const m of challenge.matchAll(/([a-zA-Z_-]+)=(?:"([^"]*)"|([^,\s]+))/g))parts[m[1].toLowerCase()]=m[2]??m[3];
 const alg=parts.algorithm?.toUpperCase()||'MD5',cryptoAlg=alg==='SHA-256'?'sha256':alg==='MD5'?'md5':null;
 if(!cryptoAlg||!parts.realm||!parts.nonce||parts.qop&&!parts.qop.split(',').map(k=>k.trim()).includes('auth'))return null;
 const cnonce=randomBytes(12).toString('hex'),nc='00000001',a=hash(cryptoAlg,[user,parts.realm,pass].join(':')),b=hash(cryptoAlg,'GET:'+path);
 const response=hash(cryptoAlg,parts.qop?[a,parts.nonce,nc,cnonce,'auth',b].join(':'):[a,parts.nonce,b].join(':'));
 const q=v=>'"'+String(v).replace(/[\\"]/g,'\\$&')+'"';
 return 'Digest username='+q(user)+', realm='+q(parts.realm)+', nonce='+q(parts.nonce)+', uri='+q(path)+', response='+q(response)+', algorithm='+alg+(parts.qop?', qop=auth, nc='+nc+', cnonce='+q(cnonce):'')+(parts.opaque?', opaque='+q(parts.opaque):'');
}
const fetchSafe=(url,headers)=>fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(3000)});
async function readJSON(res){const reader=res.body?.getReader();if(!reader)throw Error('Resposta sem dados.');let total=0;const chunks=[];for(;;){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>512e3){await reader.cancel();throw Error('Resposta acima do limite.')}chunks.push(Buffer.from(value))}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
async function shelly(d){const path=d.profile==='shelly1'?'/status':'/rpc/Shelly.GetStatus',url='http://'+d.ip+path;
 const result=()=>fetchSafe(url);
 let r=await result();if(r.status===401){const challenge=r.headers.get('www-authenticate')||'',p=getSecret(d.passwordEnv),u=d.username||'admin';const auth=p?(d.profile==='shelly1'&&/^Basic/i.test(challenge)?'Basic '+Buffer.from(u+':'+p).toString('base64'):digest(challenge,u,p,path)):null;await r.body?.cancel();if(!auth)return {status:'Acesso necessário',note:'Credencial ou método de autenticação indisponível.'};r=await fetchSafe(url,{Authorization:auth})}
 if(!r.ok){await r.body?.cancel();return {status:r.status===401?'Acesso necessário':'Sem resposta útil',note:'HTTP '+r.status+' na leitura local.'}}
 const raw=await readJSON(r);if(!object(raw))return {status:'Sem resposta útil',note:'O equipamento não retornou um estado JSON.'};
 let metrics={};
 if(d.profile==='shelly1'){const ix=Number.isInteger(d.channel)?d.channel:0;const e=raw.emeters?.[ix]||raw.meters?.[ix]||{};metrics=normalized({...combine({...e,energy:undefined}),temperature:raw.tmp?.tC??raw.temperature,state:typeof raw.relays?.[ix]?.ison==='boolean'?(raw.relays[ix].ison?'Ligado':'Desligado'):undefined})}
 else{const id=/^(switch|em|em1|pm1|temperature|humidity):[0-9]{1,2}$/.test(d.component||'')?d.component:Object.keys(raw).find(k=>/^(switch|em|em1|pm1|temperature|humidity):[0-9]{1,2}$/.test(k));const x=raw[id];if(object(x)){const prefix=id.startsWith('em:')&&['a','b','c'].includes(d.phase)?d.phase+'_':'';metrics=normalized({...combine(x,prefix),power:prefix?x[prefix+'act_power']:x.apower??x.act_power??x.total_act_power??x.power,temperature:x.temperature?.tC??x.tC??x.temperature,humidity:x.rh??x.humidity,energy:number(x.aenergy?.total)!==null?x.aenergy.total/1000:undefined});}}
 return {status:Object.keys(metrics).length?'Dados recebidos':'Conectado sem medidas',metrics,at:now(),note:'Leitura local de estado; não confirma máquina em produção.'};
}
async function haDevice(d){const key=getSecret(config.homeAssistant?.tokenEnv);if(!hass||!key)return {status:'Configuração pendente',note:'Configure URL local e token do Home Assistant no gateway.'};
 const results=await Promise.allSettled(Object.entries(d.entities).map(async([k,id])=>{const res=await fetchSafe(hass+'/api/states/'+id,{Authorization:'Bearer '+key});if(!res.ok){await res.body?.cancel();return {bad:res.status}}const v=await readJSON(res);if(['unavailable','unknown'].includes(v.state)||!v.last_updated)return {};let value=null;
 if(k==='state'&&typeof v.state==='string')value=text(v.state,39);if(k!=='state'&&v.attributes?.unit_of_measurement===units[k]&&typeof v.state==='string'&&v.state.trim()!==''&&number(Number(v.state))!==null)value=Number(v.state);
 return {k,value,at:Date.parse(v.last_updated)};}));
 const entries=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]),usable=entries.filter(x=>x.value!=null&&Number.isFinite(x.at));
 const maxAge=Math.max(30,Math.min(86400,Number(d.maxAgeSeconds)||600))*1000;
 const fresh=usable.filter(x=>Date.now()-x.at<=maxAge),at=fresh.length?new Date(Math.max(...fresh.map(x=>x.at))).toISOString():null;
 if(!fresh.length)return {status:entries.some(x=>x.bad===401||x.bad===403)?'Acesso necessário':usable.length?'Sem leitura recente':'Sem medidas disponíveis',note:'O estado do Home Assistant não prova alcance Bluetooth nem que a máquina está operando.'};
 return {status:'Dados recebidos',metrics:Object.fromEntries(fresh.map(x=>[x.k,x.value])),at,note:'Via Home Assistant; atualidade baseada no registro de cada entidade.'};
}
function zigbee(d){if(!client)return {status:'Configuração pendente',note:'Configure o broker e o coordenador Zigbee2MQTT.'};
 if(!brokerOnline)return {status:'Sem comunicação',note:'Broker MQTT desconectado.'};
 const item=mqttData.get(d.topic);
 if(item?.availability==='offline')return {status:'Sem comunicação',note:'O Zigbee2MQTT marcou o dispositivo offline.'};
 if(zigbeeListed&&!registered.has(d.topic))return {status:'Não listado',note:'Confira o pareamento, o modelo e o nome no coordenador.'};
 const maxAge=Math.max(30,Math.min(86400,Number(d.maxAgeSeconds)||600))*1000;
 const data=item?.data||{},phase=['l1','l2','l3'].includes(d.phase)?d.phase:null;
 const raw=phase?Object.fromEntries(metricKeys.map(k=>[k,data[k+'_'+phase]])):data;
 const metrics=combine(raw);
 if(item?.at&&Date.now()-Date.parse(item.at)<=maxAge&&Object.keys(metrics).length)return {status:'Dados recebidos',metrics,at:item.at,note:'Mensagem nova do Zigbee2MQTT; somente os campos expostos pelo modelo.'};
 return {status:registered.has(d.topic)?'Pareado, sem leitura recente':'Aguardando o coordenador',note:item?.retained?'Mensagem retida pelo MQTT não conta como leitura recente.':'Aguardando nova publicação do equipamento.'};
}
async function load(){return Promise.all(devices.map(async d=>{let r;try{r=d.profile==='z2m'?zigbee(d):d.profile.startsWith('shelly')?await shelly(d):await haDevice(d)}catch{r={status:'Sem comunicação',note:'Leitura indisponível ou expirou; o estado da máquina não foi inferido.'}}return {id:d.id,name:text(d.name||d.id),brand:text(d.brand||''),model:text(d.model||''),machine:text(d.machine||'',30),protocol:profiles[d.profile],...r}}))}
let cache=null,cacheAt=0,pending=null;
async function snapshot(){if(cache&&Date.now()-cacheAt<3000)return cache;if(!pending)pending=load().then(result=>{cache={mode:'local',devices:result};cacheAt=Date.now();return cache}).finally(()=>pending=null);return pending}
const staticRoot=resolve('out'),port=Number(process.env.SENTINELA_PORT||8787);
const ct={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
createServer(async(req,res)=>{try{
 if(req.method!=='GET'){res.writeHead(405).end();return}
 const accepted=new Set(['127.0.0.1:'+port,'localhost:'+port]);if(!accepted.has(req.headers.host)){res.writeHead(421).end();return}
 if(req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403).end();return}
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/api/conexoes'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(await snapshot()));return}
 const wanted=u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname);
 const dest=resolve(staticRoot,'.'+wanted);if(!dest.startsWith(staticRoot+sep)||!Object.hasOwn(ct,extname(dest))){res.writeHead(404).end();return}
 const f=await stat(dest);if(!f.isFile())throw Error('Arquivo não encontrado');
 res.writeHead(200,{'Content-Type':ct[extname(dest)],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}).end(await readFile(dest));
 }catch{if(!res.headersSent)res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Sentinela local: http://127.0.0.1:'+port));

