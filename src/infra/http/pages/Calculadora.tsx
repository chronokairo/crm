'use client';
// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Forge) — DÉBITO: rotear em crm (ver ADR-0007) ───
import React, { useState } from 'react';
import { T } from '@chronokairo/ui';

interface Role {
  id: string;
  label: string;
  hourlyRate: number;
}

interface RoleEntry {
  roleId: string;
  hours: number;
}

const DEFAULT_ROLES: Role[] = [
  { id: 'dev-jr', label: 'Dev Jr', hourlyRate: 60 },
  { id: 'dev-pl', label: 'Dev Pleno', hourlyRate: 90 },
  { id: 'dev-sr', label: 'Dev Sr', hourlyRate: 130 },
  { id: 'design', label: 'Designer', hourlyRate: 80 },
  { id: 'pm', label: 'PM / Gerente', hourlyRate: 110 },
  { id: 'qa', label: 'QA', hourlyRate: 70 },
];

const MARGIN_PRESETS = [
  { label: '0%', value: 0 },
  { label: '20%', value: 20 },
  { label: '30%', value: 30 },
  { label: '50%', value: 50 },
];

function formatBRL(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function Calculadora() {
  const [roles, setRoles] = useState<Role[]>(DEFAULT_ROLES);
  const [entries, setEntries] = useState<RoleEntry[]>([
    { roleId: 'dev-sr', hours: 0 },
  ]);
  const [margin, setMargin] = useState(30);
  const [projectName, setProjectName] = useState('');

  // ── Role rate editing ──────────────────────────────────────────────────────
  const updateRoleRate = (id: string, rate: number) => {
    setRoles(prev => prev.map(r => r.id === id ? { ...r, hourlyRate: rate } : r));
  };

  // ── Entries ────────────────────────────────────────────────────────────────
  const addEntry = () => {
    const unusedRole = roles.find(r => !entries.some(e => e.roleId === r.id));
    setEntries(prev => [...prev, { roleId: unusedRole?.id ?? roles[0].id, hours: 0 }]);
  };

  const removeEntry = (index: number) => {
    setEntries(prev => prev.filter((_, i) => i !== index));
  };

  const updateEntry = (index: number, field: keyof RoleEntry, value: string | number) => {
    setEntries(prev => prev.map((e, i) => i === index ? { ...e, [field]: value } : e));
  };

  // ── Calculations ───────────────────────────────────────────────────────────
  const subtotal = entries.reduce((sum, e) => {
    const role = roles.find(r => r.id === e.roleId);
    return sum + (role?.hourlyRate ?? 0) * (e.hours || 0);
  }, 0);

  const marginAmount = subtotal * (margin / 100);
  const total = subtotal + marginAmount;
  const totalHours = entries.reduce((sum, e) => sum + (e.hours || 0), 0);

  const reset = () => {
    setEntries([{ roleId: 'dev-sr', hours: 0 }]);
    setMargin(30);
    setProjectName('');
    setRoles(DEFAULT_ROLES);
  };

  // ── Styles ─────────────────────────────────────────────────────────────────
  const card: React.CSSProperties = {
    background: T.bg1,
    border: `1px solid ${T.border}`,
    borderRadius: 12,
    padding: '20px 24px',
  };

  const label: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 500,
    color: T.text2,
    marginBottom: 4,
    display: 'block',
  };

  const input: React.CSSProperties = {
    width: '100%',
    background: T.bg0,
    border: `1px solid ${T.border}`,
    borderRadius: 8,
    padding: '7px 10px',
    fontSize: 13,
    color: T.text1,
    outline: 'none',
  };

  const select: React.CSSProperties = { ...input };

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: T.text1 }}>Calculadora</h1>
          <p style={{ fontSize: 13, color: T.text3, marginTop: 2 }}>
            Monte orçamentos com base em horas por perfil e margem
          </p>
        </div>
        <button
          onClick={reset}
          style={{
            fontSize: 12, color: T.text2, background: T.bg1,
            border: `1px solid ${T.border}`, borderRadius: 8,
            padding: '6px 14px', cursor: 'pointer',
          }}
        >
          Limpar
        </button>
      </div>

      <div className="flex flex-col gap-5">
        {/* Project name */}
        <div style={card}>
          <label style={label}>Nome do Projeto / Cliente</label>
          <input
            style={input}
            placeholder="Ex: Portal B2B — Empresa XYZ"
            value={projectName}
            onChange={e => setProjectName(e.target.value)}
          />
        </div>

        {/* Roles configuration */}
        <div style={card}>
          <p style={{ fontSize: 14, fontWeight: 600, color: T.text1, marginBottom: 14 }}>
            Taxas por Perfil (R$/h)
          </p>
          <div className="grid grid-cols-2 gap-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {roles.map(r => (
              <div key={r.id}>
                <label style={label}>{r.label}</label>
                <input
                  type="number"
                  min={0}
                  style={input}
                  value={r.hourlyRate}
                  onChange={e => updateRoleRate(r.id, Number(e.target.value))}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Hours per role */}
        <div style={card}>
          <div className="flex items-center justify-between mb-4">
            <p style={{ fontSize: 14, fontWeight: 600, color: T.text1 }}>Horas por Perfil</p>
            <button
              onClick={addEntry}
              style={{
                fontSize: 12, color: T.accent, background: T.accentBg,
                border: 'none', borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
              }}
            >
              + Adicionar perfil
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {/* Header row */}
            <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 140px 140px 32px' }}>
              <span style={{ ...label, marginBottom: 0 }}>Perfil</span>
              <span style={{ ...label, marginBottom: 0 }}>Horas</span>
              <span style={{ ...label, marginBottom: 0 }}>Subtotal</span>
              <span />
            </div>

            {entries.map((entry, i) => {
              const role = roles.find(r => r.id === entry.roleId);
              const lineTotal = (role?.hourlyRate ?? 0) * (entry.hours || 0);
              return (
                <div
                  key={i}
                  className="grid gap-3 items-center"
                  style={{ gridTemplateColumns: '1fr 140px 140px 32px' }}
                >
                  <select
                    style={select}
                    value={entry.roleId}
                    onChange={e => updateEntry(i, 'roleId', e.target.value)}
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min={0}
                    style={input}
                    placeholder="0"
                    value={entry.hours || ''}
                    onChange={e => updateEntry(i, 'hours', Number(e.target.value))}
                  />

                  <span style={{ fontSize: 13, color: T.text1 }}>{formatBRL(lineTotal)}</span>

                  <button
                    onClick={() => removeEntry(i)}
                    style={{
                      width: 28, height: 28, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', borderRadius: 6, border: 'none',
                      background: 'transparent', color: T.text3, cursor: 'pointer', fontSize: 16,
                    }}
                    title="Remover"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Margin */}
        <div style={card}>
          <p style={{ fontSize: 14, fontWeight: 600, color: T.text1, marginBottom: 12 }}>Margem / Overhead</p>
          <div className="flex items-center gap-3 flex-wrap">
            {MARGIN_PRESETS.map(p => (
              <button
                key={p.value}
                onClick={() => setMargin(p.value)}
                style={{
                  padding: '5px 14px', borderRadius: 8, fontSize: 13,
                  border: `1px solid ${margin === p.value ? T.accent : T.border}`,
                  background: margin === p.value ? T.accentBg : T.bg0,
                  color: margin === p.value ? T.accent : T.text2,
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="number"
                min={0}
                max={500}
                style={{ ...input, width: 80 }}
                value={margin}
                onChange={e => setMargin(Number(e.target.value))}
              />
              <span style={{ fontSize: 13, color: T.text2 }}>%</span>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div
          style={{
            ...card,
            background: T.accentBg,
            border: `1px solid ${T.accent}22`,
          }}
        >
          <p style={{ fontSize: 14, fontWeight: 600, color: T.text1, marginBottom: 16 }}>Resumo do Orçamento</p>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between">
              <span style={{ fontSize: 13, color: T.text2 }}>Total de horas</span>
              <span style={{ fontSize: 13, color: T.text1, fontWeight: 500 }}>{totalHours}h</span>
            </div>
            <div className="flex justify-between">
              <span style={{ fontSize: 13, color: T.text2 }}>Custo base (sem margem)</span>
              <span style={{ fontSize: 13, color: T.text1, fontWeight: 500 }}>{formatBRL(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ fontSize: 13, color: T.text2 }}>Margem ({margin}%)</span>
              <span style={{ fontSize: 13, color: T.text1, fontWeight: 500 }}>{formatBRL(marginAmount)}</span>
            </div>
            <div
              className="flex justify-between"
              style={{
                paddingTop: 12, marginTop: 4,
                borderTop: `1px solid ${T.border}`,
              }}
            >
              <span style={{ fontSize: 16, fontWeight: 700, color: T.text1 }}>Total do Projeto</span>
              <span style={{ fontSize: 18, fontWeight: 700, color: T.accent }}>{formatBRL(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
