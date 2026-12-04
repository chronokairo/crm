'use client';
import React, { useState } from 'react';
import { CompanyBranchesPanel } from '@/domains/crm/ui/components/CompanyBranchesPanel';
import { useOrganization } from '@/domains/crm/ui/hooks/useOrganization';
import { T, typography, spacing, borderRadius, shadows } from '@chronokairo/ui';
import {
    addCliente, addClienteWithPortalAccess, addClientePJWithResponsavel, linkPFtoPJ, updateCliente,
    type Cliente, type NewClienteInput, type ClienteTipo, type ClienteEndereco, type ClienteStakeholder, type PreferenciaContato,
} from '@/domains/crm/application/clientes.service';
import { Icon } from '@chronokairo/ui';

const displayName = (c: Cliente) => c.tipo === 'PJ' ? (c.nomeFantasia || c.nomeCompleto) : c.nomeCompleto;

const EMPTY_ENDERECO: ClienteEndereco = { rua: '', numero: '', bairro: '', cidade: '', estado: '', cep: '' };

export default function ClienteFormModal({ editing, allClientes, onClose, onSaved }: { editing: Cliente | null; allClientes: Cliente[]; onClose: () => void; onSaved: () => void }) {
    const isEdit = !!editing;
    const { currentOrganizationId } = useOrganization();
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');

    const [tipo, setTipo] = useState<ClienteTipo>('PJ');
    // Common
    const [email, setEmail] = useState(editing?.email ?? '');
    const [phone, setPhone] = useState(editing?.phone ?? '');
    const [status, setStatus] = useState(editing?.status ?? 'Prospecção');
    const [since, setSince] = useState(editing?.since ?? new Date().toISOString().split('T')[0]);
    const [origemCadastro, setOrigemCadastro] = useState(editing?.origemCadastro ?? '');
    const [interesseProdutos, setInteresseProdutos] = useState(editing?.interesseProdutos ?? '');
    const [preferenciaContato, setPreferenciaContato] = useState<PreferenciaContato>(editing?.preferenciaContato ?? 'WhatsApp');
    const [observacoes, setObservacoes] = useState(editing?.observacoes ?? '');
    const [endereco, setEndereco] = useState<ClienteEndereco>(editing?.endereco ?? { ...EMPTY_ENDERECO });
    const [senha, setSenha] = useState('');
    // PF
    const [nomeCompleto, setNomeCompleto] = useState(editing?.nomeCompleto ?? '');
    const [cpf, setCpf] = useState(editing?.cpf ?? '');
    const [dataNascimento, setDataNascimento] = useState(editing?.dataNascimento ?? '');
    // PJ
    const [nomeFantasia, setNomeFantasia] = useState(editing?.nomeFantasia ?? '');
    const [cnpj, setCnpj] = useState(editing?.cnpj ?? '');
    const [inscricaoEstadual, setInscricaoEstadual] = useState(editing?.inscricaoEstadual ?? '');
    const [areaAtuacao, setAreaAtuacao] = useState(editing?.areaAtuacao ?? '');
    const [respNome, setRespNome] = useState(editing?.responsavel?.nome ?? '');
    const [respCargo, setRespCargo] = useState(editing?.responsavel?.cargo ?? '');
    const [respCpf, setRespCpf] = useState(editing?.responsavel?.cpf ?? '');
    const [respTelefone, setRespTelefone] = useState(editing?.responsavel?.telefone ?? '');
    const [respEmail, setRespEmail] = useState(editing?.responsavel?.email ?? '');
    // PF: empresa vinculada
    const [pfEmpresaId, setPfEmpresaId] = useState('');
    const pjOptions = allClientes.filter(c => c.tipo === 'PJ');

    const setAddr = (field: keyof ClienteEndereco) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setEndereco(prev => ({ ...prev, [field]: e.target.value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const nameVal = tipo === 'PF' ? nomeCompleto.trim() : (nomeCompleto.trim() || nomeFantasia.trim());
        if (!nameVal || !email.trim()) return;
        setFormError('');
        setSaving(true);

        const responsavel: ClienteStakeholder | null = tipo === 'PJ' && respNome.trim()
            ? { nome: respNome.trim(), cargo: respCargo.trim(), cpf: respCpf.trim() || undefined, telefone: respTelefone.trim() || undefined, email: respEmail.trim() }
            : null;

        const input: NewClienteInput = {
            tipo,
            nomeCompleto: nomeCompleto.trim(),
            cpf: tipo === 'PF' ? cpf.trim() : '',
            dataNascimento: tipo === 'PF' ? dataNascimento : '',
            nomeFantasia: tipo === 'PJ' ? nomeFantasia.trim() : '',
            cnpj: tipo === 'PJ' ? cnpj.trim() : '',
            inscricaoEstadual: tipo === 'PJ' ? inscricaoEstadual.trim() : '',
            areaAtuacao: tipo === 'PJ' ? areaAtuacao.trim() : '',
            responsavel,
            responsavelId: editing?.responsavelId ?? '',
            empresaIds: editing?.empresaIds ?? [],
            email: email.trim(),
            phone: phone.trim(),
            endereco,
            preferenciaContato,
            origemCadastro: origemCadastro.trim(),
            interesseProdutos: interesseProdutos.trim(),
            observacoes: observacoes.trim(),
            status: status as any,
            since,
            segmento: editing?.segmento ?? '',
            projetos: editing?.projetos ?? [],
            faturamento: editing?.faturamento ?? 0,
            nps: editing?.nps ?? null,
            stakeholders: editing?.stakeholders ?? [],
        };

        try {
            if (isEdit) {
                await updateCliente(editing!.id, input);
            } else if (tipo === 'PJ' && responsavel) {
                await addClientePJWithResponsavel(input);
            } else if (tipo === 'PF' && pfEmpresaId) {
                const created = await addCliente(input);
                await linkPFtoPJ(created.id, pfEmpresaId);
            } else if (senha.trim()) {
                await addClienteWithPortalAccess(input, senha.trim());
            } else {
                await addCliente(input);
            }
            onSaved();
        } catch (err: any) {
            console.error(err);
            const msg = err?.code === 'auth/email-already-in-use'
                ? 'Este e-mail já possui acesso ao portal.'
                : err?.message ?? 'Erro ao salvar.';
            setFormError(msg);
        } finally {
            setSaving(false);
        }
    };

    const inputStyle: React.CSSProperties = {
        width: '100%', border: `1px solid ${T.border}`, borderRadius: borderRadius.md,
        padding: spacing.xs + ' ' + spacing.sm, ...typography.sans.body, color: T.text1, background: T.bg1,
        outline: 'none', boxSizing: 'border-box',
    };
    const labelStyle: React.CSSProperties = { ...typography.micro, color: T.text3, marginBottom: spacing.xs, display: 'block' };
    const selectWrap = (child: React.ReactNode) => (
        <div style={{ position: 'relative' }}>
            {child}
            <Icon name="ChevronDown" size={12} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: T.text3 }} />
        </div>
    );

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose}>
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)' }} />
            <form
                onSubmit={handleSubmit}
                onClick={e => e.stopPropagation()}
                style={{
                    position: 'relative', background: T.bg1, borderRadius: borderRadius.lg,
                    border: `1px solid ${T.border}`, padding: spacing.xxl, width: 540, maxHeight: '90vh',
                    overflowY: 'auto', zIndex: 1,
                }}
            >
                <h2 style={{ ...typography.display.h2, color: T.text1, margin: `0 0 ${spacing.xxl} 0` }}>
                    {isEdit ? 'Editar Cliente' : 'Novo Cliente'}
                </h2>

                {/* PF / PJ toggle */}
                <div style={{ display: 'flex', gap: 0, marginBottom: spacing.xxl, borderRadius: borderRadius.md, overflow: 'hidden', border: `1px solid ${T.border}` }}>
                    {(['PJ'] as ClienteTipo[]).map(t => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setTipo(t)}
                            style={{
                                flex: 1, padding: spacing.md + ' 0', ...typography.label, cursor: 'pointer',
                                border: 'none',
                                background: tipo === t ? T.accent : T.bg2,
                                color: tipo === t ? '#fff' : T.text2,
                            }}
                        >
                            {t === 'PF' ? 'Pessoa Física' : 'Pessoa Jurídica'}
                        </button>
                    ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md }}>
                    {/* ── PF fields ── */}
                    {tipo === 'PF' && <>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={labelStyle}>Nome completo *</label>
                            <input required value={nomeCompleto} onChange={e => setNomeCompleto(e.target.value)} style={inputStyle} placeholder="Nome completo" />
                        </div>
                        <div>
                            <label style={labelStyle}>CPF</label>
                            <input value={cpf} onChange={e => setCpf(e.target.value)} style={inputStyle} placeholder="000.000.000-00" />
                        </div>
                        <div>
                            <label style={labelStyle}>Data de nascimento</label>
                            <input type="date" value={dataNascimento} onChange={e => setDataNascimento(e.target.value)} style={inputStyle} />
                        </div>
                        {!isEdit && pjOptions.length > 0 && (
                            <div style={{ gridColumn: '1 / -1' }}>
                                <label style={labelStyle}>Vincular a uma empresa (PJ)</label>
                                {selectWrap(
                                    <select value={pfEmpresaId} onChange={e => setPfEmpresaId(e.target.value)} style={{ ...inputStyle, appearance: 'none', paddingRight: 28 }}>
                                        <option value="">Nenhuma — cadastrar apenas PF</option>
                                        {pjOptions.map(pj => (
                                            <option key={pj.id} value={pj.id}>{displayName(pj)} {pj.cnpj ? `(${pj.cnpj})` : ''}</option>
                                        ))}
                                    </select>
                                )}
                                <p style={{ ...typography.micro, color: T.text3, marginTop: spacing.xs }}>Esta pessoa será vinculada como responsável da empresa selecionada.</p>
                            </div>
                        )}
                    </>}

                    {/* ── PJ fields ── */}
                    {tipo === 'PJ' && <>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={labelStyle}>Razão social *</label>
                            <input required value={nomeCompleto} onChange={e => setNomeCompleto(e.target.value)} style={inputStyle} placeholder="Razão social da empresa" />
                        </div>
                        <div>
                            <label style={labelStyle}>Nome fantasia</label>
                            <input value={nomeFantasia} onChange={e => setNomeFantasia(e.target.value)} style={inputStyle} placeholder="Nome fantasia" />
                        </div>
                        <div>
                            <label style={labelStyle}>CNPJ</label>
                            <input value={cnpj} onChange={e => setCnpj(e.target.value)} style={inputStyle} placeholder="00.000.000/0000-00" />
                        </div>
                        <div>
                            <label style={labelStyle}>Inscrição Estadual</label>
                            <input value={inscricaoEstadual} onChange={e => setInscricaoEstadual(e.target.value)} style={inputStyle} placeholder="Opcional" />
                        </div>
                        <div>
                            <label style={labelStyle}>Área de atuação</label>
                            <input value={areaAtuacao} onChange={e => setAreaAtuacao(e.target.value)} style={inputStyle} placeholder="Ex.: Tecnologia, Varejo…" />
                        </div>

                        {/* Responsável */}
                        <div style={{ gridColumn: '1 / -1', marginTop: spacing.xs }}>
                            <p style={{ ...labelStyle, marginBottom: spacing.md }}>Responsável pela empresa</p>
                        </div>
                        <div>
                            <label style={labelStyle}>Nome</label>
                            <input value={respNome} onChange={e => setRespNome(e.target.value)} style={inputStyle} placeholder="Nome do responsável" />
                        </div>
                        <div>
                            <label style={labelStyle}>Cargo</label>
                            <input value={respCargo} onChange={e => setRespCargo(e.target.value)} style={inputStyle} placeholder="CEO, Diretor…" />
                        </div>
                        <div>
                            <label style={labelStyle}>CPF do responsável</label>
                            <input value={respCpf} onChange={e => setRespCpf(e.target.value)} style={inputStyle} placeholder="000.000.000-00" />
                        </div>
                        <div>
                            <label style={labelStyle}>Telefone do responsável</label>
                            <input value={respTelefone} onChange={e => setRespTelefone(e.target.value)} style={inputStyle} placeholder="(11) 99999-0000" />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={labelStyle}>E-mail do responsável</label>
                            <input type="email" value={respEmail} onChange={e => setRespEmail(e.target.value)} style={inputStyle} placeholder="responsavel@empresa.com" />
                        </div>
                    </>}

                    {/* ── Common fields ── */}
                    <div style={{ gridColumn: '1 / -1', borderTop: `1px solid ${T.border}`, marginTop: spacing.xs, paddingTop: spacing.md }} />
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label style={labelStyle}>E-mail *</label>
                        <input required type="email" value={email} onChange={e => setEmail(e.target.value)} style={inputStyle} placeholder="email@exemplo.com" />
                    </div>
                    <div>
                        <label style={labelStyle}>Telefone</label>
                        <input value={phone} onChange={e => setPhone(e.target.value)} style={inputStyle} placeholder="(11) 99999-0000" />
                    </div>
                    <div>
                        <label style={labelStyle}>Status</label>
                        {selectWrap(
                            <select value={status} onChange={e => setStatus(e.target.value as any)} style={{ ...inputStyle, appearance: 'none', paddingRight: 28 }}>
                                <option value="Prospecção">Prospecção</option>
                                <option value="Reunião">Reunião</option>
                                <option value="Proposta">Proposta</option>
                                <option value="Negociação">Negociação</option>
                                <option value="Contrato">Contrato</option>
                                <option value="Perdido">Perdido</option>
                            </select>
                        )}
                    </div>
                    <div>
                        <label style={labelStyle}>Preferência de contato</label>
                        {selectWrap(
                            <select value={preferenciaContato} onChange={e => setPreferenciaContato(e.target.value as PreferenciaContato)} style={{ ...inputStyle, appearance: 'none', paddingRight: 28 }}>
                                <option value="WhatsApp">WhatsApp</option>
                                <option value="Telefone">Telefone</option>
                                <option value="E-mail">E-mail</option>
                            </select>
                        )}
                    </div>
                    <div>
                        <label style={labelStyle}>Origem do cadastro</label>
                        {selectWrap(
                            <select value={origemCadastro} onChange={e => setOrigemCadastro(e.target.value)} style={{ ...inputStyle, appearance: 'none', paddingRight: 28 }}>
                                <option value="">Selecione…</option>
                                <option value="Indicação">Indicação</option>
                                <option value="Site">Site</option>
                                <option value="Rede social">Rede social</option>
                                <option value="Evento">Evento</option>
                                <option value="Outro">Outro</option>
                            </select>
                        )}
                    </div>
                    <div>
                        <label style={labelStyle}>Cliente desde</label>
                        <input type="date" value={since} onChange={e => setSince(e.target.value)} style={inputStyle} />
                    </div>

                    {/* Endereço */}
                    <div style={{ gridColumn: '1 / -1', borderTop: `1px solid ${T.border}`, marginTop: spacing.xs, paddingTop: spacing.md }}>
                        <p style={{ ...labelStyle, marginBottom: spacing.md }}>Endereço</p>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label style={labelStyle}>Rua</label>
                        <input value={endereco.rua} onChange={setAddr('rua')} style={inputStyle} placeholder="Rua / Avenida" />
                    </div>
                    <div>
                        <label style={labelStyle}>Número</label>
                        <input value={endereco.numero} onChange={setAddr('numero')} style={inputStyle} placeholder="Nº" />
                    </div>
                    <div>
                        <label style={labelStyle}>Bairro</label>
                        <input value={endereco.bairro} onChange={setAddr('bairro')} style={inputStyle} placeholder="Bairro" />
                    </div>
                    <div>
                        <label style={labelStyle}>Cidade</label>
                        <input value={endereco.cidade} onChange={setAddr('cidade')} style={inputStyle} placeholder="Cidade" />
                    </div>
                    <div>
                        <label style={labelStyle}>Estado</label>
                        <input value={endereco.estado} onChange={setAddr('estado')} style={inputStyle} placeholder="UF" maxLength={2} />
                    </div>
                    <div>
                        <label style={labelStyle}>CEP</label>
                        <input value={endereco.cep} onChange={setAddr('cep')} style={inputStyle} placeholder="00000-000" />
                    </div>

                    {/* Extra */}
                    <div style={{ gridColumn: '1 / -1', borderTop: `1px solid ${T.border}`, marginTop: spacing.xs, paddingTop: spacing.md }} />
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label style={labelStyle}>Produtos / Serviços de interesse</label>
                        <input value={interesseProdutos} onChange={e => setInteresseProdutos(e.target.value)} style={inputStyle} placeholder="Ex.: Consultoria, Desenvolvimento…" />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label style={labelStyle}>Observações</label>
                        <textarea
                            value={observacoes}
                            onChange={e => setObservacoes(e.target.value)}
                            rows={3}
                            style={{ ...inputStyle, resize: 'vertical' }}
                            placeholder="Notas internas…"
                        />
                    </div>

                    {/* Portal password (new only) */}
                    {!isEdit && (
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={labelStyle}>Senha do Portal do Cliente</label>
                            <input
                                type="password"
                                value={senha}
                                onChange={e => setSenha(e.target.value)}
                                style={inputStyle}
                                placeholder="Mín. 6 caracteres (opcional)"
                                minLength={6}
                            />
                            <p style={{ ...typography.micro, color: T.text3, marginTop: spacing.xs }}>Deixe em branco para criar sem acesso ao portal.</p>
                        </div>
                    )}
                </div>

                {editing?.tipo === 'PJ' && currentOrganizationId && <div className="mt-6"><CompanyBranchesPanel key={`${currentOrganizationId}:${editing.id}`} organizationId={currentOrganizationId} parent={{ customerId: editing.id }} parentDocument={editing.cnpj} /></div>}
                {!editing && <p className="mt-4 text-xs text-on-surface-variant">Após salvar a matriz, abra o cadastro para adicionar filiais.</p>}
                {formError && (
                    <p style={{ ...typography.micro, color: T.red ?? 'var(--foreground)', marginTop: spacing.md }}>{formError}</p>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xxl }}>
                    <button type="button" onClick={onClose} style={{ background: T.bg2, border: `1px solid ${T.border}`, borderRadius: borderRadius.md, padding: spacing.md + ' ' + spacing.lg, ...typography.sans.body, cursor: 'pointer', color: T.text2 }}>
                        Cancelar
                    </button>
                    <button type="submit" disabled={saving} style={{ background: T.accent, color: '#fff', border: 'none', borderRadius: borderRadius.md, padding: spacing.md + ' ' + spacing.lg, ...typography.label, fontWeight: 500, cursor: saving ? 'default' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                        {saving ? 'Salvando…' : isEdit ? 'Salvar Alterações' : 'Criar Cliente'}
                    </button>
                </div>
            </form>
        </div>
    );
}
