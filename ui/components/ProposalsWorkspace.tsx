"use client";
import { useEffect,useState } from 'react';
import { useCrm } from '../hooks/useCrm';
import { useSalesWorkspace } from '../hooks/useSalesWorkspace';
import { salesWorkspaceRepository as repository, type SalesProposal } from '@/domains/crm/infra/supabase/sales-workspace.repository';
import { proposalDocument, proposalTotals, type ProposalDocument } from '@/domains/crm/domain/sales-workspace';
import { Card, Field, Feedback, inputClass, buttonClass, money, when } from './SalesUi';

export function ProposalsWorkspace() {
  const crm = useCrm(); const sales = useSalesWorkspace();
  const [selected, setSelected] = useState<SalesProposal>();
  const [editing, setEditing] = useState(false); const [preview, setPreview] = useState(false);
  const [title, setTitle] = useState(''); const [opportunity, setOpportunity] = useState('');
  const [validUntil, setValidUntil] = useState(''); const [document, setDocument] = useState<ProposalDocument>(proposalDocument());
  const [localError, setLocalError] = useState(''); const [query, setQuery] = useState('');
  const persisted = selected && (sales.data.proposals.find(p=>p.id===selected.id)||selected);
  const shareToken = persisted?.share_token;
  useEffect(()=>{setEditing(false);setSelected(undefined);setDocument(proposalDocument());},[sales.organizationId]);
  function open(proposal?: SalesProposal) {
    setSelected(proposal); setTitle(proposal?.title || ''); setOpportunity(proposal?.opportunity_id || '');
    setValidUntil(proposal?.valid_until || ''); setDocument(proposalDocument(proposal?.document)); setEditing(true); setPreview(false); setLocalError('');
  }
  const totals = (() => { try { return proposalTotals(document); } catch { return null; } })();
  async function save() {
    if (!sales.organizationId) return;
    try {
      proposalTotals(document); setLocalError('');
      const result = await sales.run(() => repository.saveProposal(sales.organizationId!, {title, opportunity_id: opportunity, valid_until: validUntil, document}, selected));
      if (result) setSelected(result);
    } catch (error) { setLocalError(error instanceof Error ? error.message : 'Revise os campos.'); }
  }
  async function pdf() {
    const { jsPDF } = await import('jspdf'); const pdf = new jsPDF(); let y = 20;
    const text = (value: string, size = 11) => { pdf.setFontSize(size); const lines: string[] = pdf.splitTextToSize(value, 175); for (const line of lines) { if (y > 275) { pdf.addPage(); y = 20; } pdf.text(line, 18, y); y += size * .5 + 2; } y += 4; };
    for (const block of document.blocks) {
      text(block, 15);
      if (block === 'Capa') { text(title, 18); text(selected?.proposal_number || 'Rascunho'); text(`Validade: ${validUntil || 'Não definida'}`); }
      if (block === 'Escopo') text(document.scope);
      if (block === 'Itens e preços') { document.items.forEach(item => text(`${item.description} | ${item.quantity} x ${money(item.unit_price)} = ${money(item.quantity * item.unit_price)}`)); text(`Desconto: ${document.discount_percent}% | Total: ${money(totals?.total || 0)}`); text(`Pagamento: ${document.payment_terms}`); }
      if (block === 'Cronograma') text(document.schedule);
      if (block === 'Termos') text(document.terms);
    }
    pdf.save(`${selected?.proposal_number || 'proposta'}.pdf`);
  }
  return <main className="p-6 space-y-5">
    <header className="flex justify-between gap-3"><div><h1 className="text-2xl font-bold">Propostas comerciais</h1><p>Editor, PDF e rastreamento de visualizações.</p></div><button className={buttonClass} onClick={() => open()}>Nova proposta</button></header>
    <Feedback loading={sales.loading || crm.loading} error={localError || sales.error || crm.error} warnings={sales.data.warnings}/>
    {!editing ? <Card><input aria-label="Buscar propostas" className={inputClass} placeholder="Buscar proposta…" value={query} onChange={e => setQuery(e.target.value)}/><div className="divide-y divide-[var(--outline)]">{sales.data.proposals.filter(p => `${p.title} ${p.proposal_number}`.toLowerCase().includes(query.toLowerCase())).map(p => <button key={p.id} onClick={() => open(p)} className="w-full py-4 text-left flex justify-between"><span>{p.proposal_number} · {p.title}<small className="block">{p.status} · {sales.data.views.filter(v => v.proposal_id === p.id).length} visualizações</small></span><strong>{money(p.total_value)}</strong></button>)}{!sales.loading && !sales.data.proposals.length && <p className="py-4">Nenhuma proposta cadastrada.</p>}</div></Card> : <>
      <div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={() => setEditing(false)}>Voltar</button><button className={buttonClass} disabled={sales.saving} onClick={() => void save()}>Salvar</button><button className={buttonClass} onClick={() => setPreview(!preview)}>{preview ? 'Editar' : 'Pré-visualizar'}</button><button className={buttonClass} disabled={!totals} onClick={() => void pdf()}>Gerar PDF</button></div>
      <div className="grid gap-4 lg:grid-cols-[280px_1fr_260px]">
        <Card title="Variáveis"><div className="space-y-3"><Field label="Título"><input className={inputClass} value={title} onChange={e => setTitle(e.target.value)}/></Field><Field label="Oportunidade"><select className={inputClass} value={opportunity} onChange={e => setOpportunity(e.target.value)}><option value="">Selecione</option>{crm.opportunities.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</select></Field><Field label="Validade"><input type="date" className={inputClass} value={validUntil} onChange={e => setValidUntil(e.target.value)}/></Field><Field label="Condição de pagamento"><input className={inputClass} value={document.payment_terms} onChange={e => setDocument({...document, payment_terms: e.target.value})}/></Field><Field label="Desconto (%)"><input type="number" min="0" max="100" className={inputClass} value={document.discount_percent} onChange={e => setDocument({...document, discount_percent: Number(e.target.value)})}/></Field><p>Ordem dos blocos</p>{document.blocks.map((block, index) => <div className="flex justify-between" key={block}><span>{block}</span><button aria-label={`Mover ${block} para cima`} disabled={!index} onClick={() => { const blocks = [...document.blocks]; [blocks[index-1], blocks[index]] = [blocks[index], blocks[index-1]]; setDocument({...document, blocks}); }}>↑</button></div>)}</div></Card>
        <Card title={preview ? title : 'Conteúdo da proposta'}>{preview ? document.blocks.map(block => <section key={block} className="mb-6 whitespace-pre-wrap"><h2 className="font-bold">{block}</h2>{block === 'Capa' && <p>{title} · {validUntil}</p>}{block === 'Escopo' && document.scope}{block === 'Cronograma' && document.schedule}{block === 'Termos' && document.terms}{block === 'Itens e preços' && <>{document.items.map(item => <p key={item.id}>{item.description} · {item.quantity} × {money(item.unit_price)}</p>)}<strong>Total: {money(totals?.total || 0)}</strong></>}</section>) : <div className="space-y-4">{(['scope','schedule','terms'] as const).map((key, index) => <Field key={key} label={['Escopo','Cronograma','Termos'][index]}><textarea className={inputClass} rows={4} value={document[key]} onChange={e => setDocument({...document, [key]: e.target.value})}/></Field>)}<h2>Itens e preços</h2>{document.items.map((item, index) => <div key={item.id} className="grid grid-cols-[1fr_80px_110px_30px] gap-2"><input aria-label="Descrição do item" className={inputClass} value={item.description} onChange={e => setDocument({...document, items: document.items.map((x,i) => i===index ? {...x,description:e.target.value} : x)})}/><input aria-label="Quantidade" type="number" min="0.01" step="any" className={inputClass} value={item.quantity} onChange={e => setDocument({...document, items: document.items.map((x,i) => i===index ? {...x,quantity:Number(e.target.value)} : x)})}/><input aria-label="Preço unitário" type="number" min="0" step="0.01" className={inputClass} value={item.unit_price} onChange={e => setDocument({...document, items: document.items.map((x,i) => i===index ? {...x,unit_price:Number(e.target.value)} : x)})}/><button aria-label="Remover item" onClick={() => setDocument({...document,items:document.items.filter(x => x.id!==item.id)})}>×</button></div>)}<button className={buttonClass} onClick={() => setDocument({...document,items:[...document.items,{id:crypto.randomUUID(),description:'',quantity:1,unit_price:0}]})}>Adicionar item</button><p>Total: {totals ? money(totals.total) : 'Revise os itens'}</p></div>}</Card>
        <Card title="Rastreamento"><p>{selected ? sales.data.views.filter(v => v.proposal_id === selected.id).length : 0} visualizações</p>{selected && sales.data.views.filter(v => v.proposal_id === selected.id).map(v => <p className="text-xs py-2" key={v.id}>{when(v.opened_at)}</p>)}<p className="text-xs my-3">O link exibe a última versão publicada. Salve suas alterações antes de publicar.</p><button className={buttonClass} disabled={!selected || sales.saving} onClick={() => selected && void sales.run(() => repository.publishProposal(sales.organizationId!, selected.id))}>Publicar versão salva</button>{shareToken&&<div className="space-y-3 mt-3"><a className="block underline" target="_blank" rel="noreferrer" href={`/proposta?token=${shareToken}`}>Abrir link público</a><button className={buttonClass} onClick={()=>void navigator.clipboard.writeText(`${window.location.origin}/proposta?token=${shareToken}`).catch(()=>setLocalError('Não foi possível copiar o link. Abra-o e copie pela barra de endereço.'))}>Copiar link rastreável</button><button className={buttonClass} disabled={sales.saving} onClick={()=>void sales.run(()=>repository.revokeProposal(sales.organizationId!,selected!.id))}>Revogar link</button></div>}{selected&&<select aria-label="Status da proposta" className={inputClass+' mt-4'} value={persisted?.status} disabled={sales.saving} onChange={e=>void sales.run(()=>repository.proposalStatus(sales.organizationId!,selected.id,e.target.value as SalesProposal['status']))}>{(['Draft','Sent','Accepted','Rejected','Expired'] as const).map((s,i)=><option key={s} value={s}>{['Rascunho','Enviada','Aceita','Rejeitada','Expirada'][i]}</option>)}</select>}</Card>
      </div>
    </>}
  </main>;
}
