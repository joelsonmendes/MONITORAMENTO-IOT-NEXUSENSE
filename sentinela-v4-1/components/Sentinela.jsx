"use client";
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Dashboard} from './Dashboard';
import {Connections} from './Connections';
import {WorkOrders} from './WorkOrders';
import {boot} from '../lib/local-runtime';

const THEME_KEY='sentinela-v32-theme';
function ThemeIcon({dark}){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{dark?<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>:<path d="M21 13.2A9 9 0 0110.8 3a9 9 0 1010.2 10.2z"/>}</svg>}
export default function Sentinela(){
 const [dark,setDark]=useState(false);
 useEffect(()=>{let saved;try{saved=localStorage.getItem(THEME_KEY)}catch{}if(saved==='dark'){document.documentElement.dataset.theme='dark';setDark(true)}},[]);
 function toggleTheme(){const next=!dark;const theme=next?'dark':'light';document.documentElement.dataset.theme=theme;setDark(next);try{localStorage.setItem(THEME_KEY,theme)}catch{}}
 
 useEffect(()=>{
  const timer=setTimeout(()=>boot((host,state)=>{const root=createRoot(host);const update=(value)=>root.render(value.page==='os'?<WorkOrders/>:value.page==='conexoes'?<Connections state={value}/>:<Dashboard state={value}/>);update(state);return {update,destroy:()=>root.unmount()}}),0);
  return()=>clearTimeout(timer);
 },[]);
 return <><header className="pro-header"><div className="brand"><div className="mark" aria-hidden="true">◈</div><div><strong>SENTINELA</strong><small>GESTÃO DE ATIVOS INDUSTRIAIS</small></div></div><div className="header-right"><div className="stamp">UNIDADE DEMONSTRATIVA <b>· RIO BRANCO</b></div><span className="chip demo">PRÉVIA LOCAL</span><button type="button" className="theme-switch" aria-label="Modo escuro" aria-pressed={dark} title={dark?"Mudar para modo claro":"Mudar para modo escuro"} onClick={toggleTheme}><ThemeIcon dark={dark}/>{dark?"Claro":"Escuro"}</button></div></header><div className="layout"><aside><p className="nav-label">OPERAÇÕES</p><nav id="nav" aria-label="Menu principal"></nav><p className="aside-note">Ambiente de demonstração. Não conecta nem comanda máquinas reais.</p></aside><main id="screen"><p>Carregando o painel…</p></main></div><dialog id="details" aria-labelledby="dialog-title"></dialog></>;
}
