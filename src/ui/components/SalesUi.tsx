"use client";
import type { ReactNode } from 'react';
export const inputClass='w-full rounded-lg border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2 text-sm';
export const buttonClass='rounded-lg border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold hover:bg-[var(--surface-container)] disabled:opacity-50';
export function Card({title,children,className=''}:{title?:string;children:ReactNode;className?:string}){return <section className={`rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-4 ${className}`}>{title&&<h2 className="text-sm font-semibold border-b border-[var(--outline)] pb-3 mb-3">{title}</h2>}{children}</section>;}
export function Metric({label,value,detail}:{label:string;value:ReactNode;detail?:string}){return <Card><p className="text-xs text-[var(--on-surface-variant)]">{label}</p><p className="text-2xl font-bold my-3">{value}</p>{detail&&<p className="text-xs text-[var(--on-surface-variant)]">{detail}</p>}</Card>;}
export function Feedback({loading,error,warnings=[]}:{loading?:boolean;error?:string|null;warnings?:string[]}){return <>{loading&&<p role="status">Carregando dados…</p>}{error&&<p role="alert" className="border border-foreground/40 bg-foreground/10 rounded p-3">{error}</p>}{warnings.map(w=><p role="alert" key={w} className="text-sm text-foreground">{w}</p>)}</>;}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="flex flex-col gap-1 text-xs font-semibold">{label}{children}</label>;}
export function money(value:number){return Number(value||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});}
export function when(value?:string){return value?new Date(value).toLocaleString('pt-BR',{timeZone:'America/Manaus',dateStyle:'short',timeStyle:'short'}):'—';}
