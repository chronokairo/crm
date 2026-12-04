"use client";
import React,{ useEffect,useRef,useState } from 'react';
import { Icon as UiSvgIcon } from '@chronokairo/ui';

export function SidebarAccount({name,email,avatarUrl,collapsed=false,onSignOut}:{name:string;email?:string;avatarUrl?:string;collapsed?:boolean;onSignOut:()=>void|Promise<void>}) {
 const [open,setOpen]=useState(false);const [imageFailed,setImageFailed]=useState(false);const [error,setError]=useState('');const [signingOut,setSigningOut]=useState(false);const container=useRef<HTMLDivElement>(null);const button=useRef<HTMLButtonElement>(null);
 useEffect(()=>{setImageFailed(false);},[avatarUrl]);
 useEffect(()=>{const outside=(event:MouseEvent)=>{if(!container.current?.contains(event.target as Node))setOpen(false);};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);button.current?.focus();}};document.addEventListener('mousedown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('mousedown',outside);document.removeEventListener('keydown',escape);};},[]);
 const initials=name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()||'U';
 return <div ref={container} className="relative w-full">
  {open&&<div id="sidebar-account-menu" role="menu" aria-label="Conta do usuário" className={`absolute bottom-full mb-2 left-0 ${collapsed?'w-64':'w-full'} rounded-xl border border-[var(--outline)] bg-[var(--surface)] shadow-xl p-2 z-50`}><p className="px-2 py-2 text-xs truncate">{email||name}</p><button role="menuitem" disabled={signingOut} className="w-full flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-[var(--surface-container)]" onClick={async()=>{setSigningOut(true);setError('');try{await onSignOut();setOpen(false);}catch{setError('Não foi possível sair. Tente novamente.');}finally{setSigningOut(false);}}}><UiSvgIcon name="LogOut" size="1em" className="text-lg" aria-hidden="true" />{signingOut?'Saindo…':'Sair da conta'}</button>{error&&<p role="alert" className="text-xs text-foreground">{error}</p>}</div>}
  <button ref={button} type="button" aria-label={`Conta de ${name}`} aria-haspopup="menu" aria-expanded={open} aria-controls="sidebar-account-menu" onClick={()=>setOpen(!open)} className={`w-full flex items-center gap-3 rounded-xl hover:bg-[var(--surface-container)] p-2 ${collapsed?'justify-center':''}`}>
   <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center font-bold text-xs">{avatarUrl&&!imageFailed?<img src={avatarUrl} alt={`Foto de ${name}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={()=>setImageFailed(true)}/>:initials}</span>
   {!collapsed&&<><span className="flex-1 min-w-0 text-left"><span className="block truncate text-sm font-semibold">{name}</span><span className="block truncate text-xs text-[var(--on-surface-variant)]">{email||'Minha conta'}</span></span><UiSvgIcon name={open ? "ChevronUp" : "ChevronDown"} size="1em" className="text-base" aria-hidden="true" /></>}
  </button>
 </div>;
}
