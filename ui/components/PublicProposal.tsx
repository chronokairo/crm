"use client";
import { useEffect,useState } from 'react';
import { salesWorkspaceRepository } from '@/domains/crm/infra/supabase/sales-workspace.repository';
import { Card,Feedback,money } from './SalesUi';
type Snapshot = NonNullable<Awaited<ReturnType<typeof salesWorkspaceRepository.publicProposal>>>;
export function PublicProposal(){
 const [proposal,setProposal]=useState<Snapshot|null>(null);const [error,setError]=useState('');const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;const token=new URLSearchParams(window.location.search).get('token')||'';let visit:string;
 try{const key=`crm:proposal:visit:${token}`;visit=sessionStorage.getItem(key)||crypto.randomUUID();sessionStorage.setItem(key,visit);}catch{visit=crypto.randomUUID();}
 void salesWorkspaceRepository.publicProposal(token,visit).then(data=>{if(active){setProposal(data);if(!data)setError('Proposta indisponível, expirada ou link revogado.');}}).catch(()=>{if(active)setError('Não foi possível abrir esta proposta. Verifique o link.');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 return <main className="max-w-4xl mx-auto p-6"><Feedback loading={loading} error={error}/>{proposal&&<Card title={proposal.title}><p>{proposal.proposal_number} · {proposal.customer_name}</p><p>Validade: {proposal.valid_until||'Não definida'}</p>{proposal.document.blocks.map(block=><section key={block} className="my-6 whitespace-pre-wrap"><h2 className="font-bold mb-2">{block}</h2>{block==='Capa'&&proposal.title}{block==='Escopo'&&proposal.document.scope}{block==='Cronograma'&&proposal.document.schedule}{block==='Termos'&&proposal.document.terms}{block==='Itens e preços'&&<>{proposal.document.items.map(item=><p key={item.id}>{item.description} · {item.quantity} × {money(item.unit_price)}</p>)}<p>Desconto: {proposal.document.discount_percent}%</p><strong>Total: {money(proposal.total_value)}</strong><p>Pagamento: {proposal.document.payment_terms}</p></>}</section>)}</Card>}</main>;
}
