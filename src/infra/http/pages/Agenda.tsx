'use client';
import { useState, useMemo, useEffect } from "react";
import {
    Calendar, Clock, Plus, Video, Users, FileText,
    ExternalLink, ChevronLeft, ChevronRight, Trash2, Edit2, MapPin,
} from '@chronokairo/ui';
import { T, typography, spacing, borderRadius, shadows, transitions } from '@chronokairo/ui';
import { PageHeader } from '@chronokairo/ui';
import { Button } from '@chronokairo/ui';
import { Card } from '@chronokairo/ui';
import { Input } from '@chronokairo/ui';
import { EmptyState } from '@chronokairo/ui';
import { agendaApi, type Meeting, type MeetingType, type MeetingPlatform } from '@/application/agenda.api';

// ─── Constants ────────────────────────────────────────────────────────────────

const TODAY = new Date().toISOString().split("T")[0];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_META: Record<MeetingType, { label: string; color: string; bg: string }> = {
    discovery: { label: "Discovery", color: T.accent, bg: T.accentBg },
    demo: { label: "Demo", color: T.warning, bg: T.warningBg },
    proposta: { label: "Proposta", color: T.success, bg: T.successBg },
    outro: { label: "Outro", color: T.text3, bg: T.bg2 },
};

const PLATFORM_META: Record<MeetingPlatform, { label: string; icon: typeof Video }> = {
    google_meet: { label: "Google Meet", icon: Video },
    teams: { label: "Microsoft Teams", icon: Video },
    zoom: { label: "Zoom", icon: Video },
    presencial: { label: "Presencial", icon: MapPin },
};

function toDateKey(d: Date) {
    return d.toISOString().split("T")[0];
}

function addMonths(dateStr: string, delta: number) {
    const d = new Date(dateStr + "T12:00:00");
    d.setMonth(d.getMonth() + delta);
    return toDateKey(d);
}

function getMonthDays(monthStr: string) {
    const [y, m] = monthStr.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const last = new Date(y, m, 0);
    const days: string[] = [];
    // pad start
    for (let i = 0; i < first.getDay(); i++) {
        const d = new Date(y, m - 1, -i);
        days.unshift(toDateKey(d));
    }
    for (let i = 1; i <= last.getDate(); i++) {
        days.push(toDateKey(new Date(y, m - 1, i)));
    }
    return days;
}

function monthLabel(monthStr: string) {
    const [y, m] = monthStr.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const Badge = ({ type }: { type: MeetingType }) => {
    const m = TYPE_META[type];
    return (
        <span style={{            ...typography.micro,
            fontWeight: '600',            color: m.color,            background: m.bg,            padding: `${spacing.xs} ${spacing.sm}`,            borderRadius: borderRadius.pill        }}>
            {m.label}
        </span>
    );
};

const PlatformBadge = ({ platform }: { platform: MeetingPlatform }) => {
    const m = PLATFORM_META[platform];
    const PlatformIcon = m.icon;
    return (
        <span style={{            ...typography.caption,
            color: T.text3,            display: "inline-flex",            alignItems: "center",            gap: 4        }}>
            <PlatformIcon size={12} aria-hidden="true" /> {m.label}
        </span>
    );
};

const KPI = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) => (
    <Card padding="lg" style={{        display: "flex",        alignItems: "center",        gap: spacing.sm    }}>
        <div style={{            width: 40,            height: 40,            borderRadius: borderRadius.md,            background: color + "18",            display: "flex",            alignItems: "center",            justifyContent: "center",            flexShrink: 0        }}>
            <Icon size={18} color={color} />
        </div>
        <div>
            <div style={{                ...typography.display.h1,
                color: T.text1,                lineHeight: 1            }}>{value}</div>
            <div style={{                ...typography.caption,
                color: T.text3,                marginTop: spacing.xs,                fontWeight: '500'            }}>{label}</div>
        </div>
    </Card>
);

// ─── New Meeting Modal ────────────────────────────────────────────────────────

interface ModalProps { onClose: () => void; onSave: (m: Omit<Meeting, "id">) => void; }

function NewMeetingModal({ onClose, onSave }: ModalProps) {
    const [form, setForm] = useState<Omit<Meeting, "id">>({
        title: "", type: "discovery", platform: "google_meet",
        date: TODAY, time: "09:00", duration: 60,
        client: "", attendees: [], link: "", notes: "",
    });
    const [attendeeInput, setAttendeeInput] = useState("");

    const set = (k: keyof typeof form, v: any) => setForm(f => ({ ...f, [k]: v }));

    const addAttendee = () => {
        const name = attendeeInput.trim();
        if (name && !form.attendees.includes(name)) {
            set("attendees", [...form.attendees, name]);
            setAttendeeInput("");
        }
    };

    const removeAttendee = (name: string) => set("attendees", form.attendees.filter(a => a !== name));

    const handleSave = () => {
        if (!form.title.trim() || !form.client.trim()) return;
        onSave(form);
    };

    const field: React.CSSProperties = {
        width: "100%", padding: `spacing.sm $spacing.md`, borderRadius: borderRadius.md,
        border: `1px solid ${T.border}`, background: T.bg0,
        color: T.text1, fontSize: 13, outline: "none",
        boxSizing: "border-box",
    };

    const label: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: T.text2, marginBottom: spacing.xs, display: "block" };

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
            onClick={onClose}>
            <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: borderRadius.lg, padding: 28, width: 520, maxHeight: "90vh", overflowY: "auto" }}
                onClick={e => e.stopPropagation()}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: T.text1, marginBottom: spacing.lg }}>Nova Reunião</h3>

                <div style={{ display: "grid", gap: spacing.lg }}>
                    {/* Title */}
                    <div>
                        <label style={label}>Título</label>
                        <input style={field} value={form.title} onChange={e => set("title", e.target.value)} placeholder="Ex: Discovery – Projeto X" />
                    </div>

                    {/* Client */}
                    <div>
                        <label style={label}>Cliente / Empresa</label>
                        <input style={field} value={form.client} onChange={e => set("client", e.target.value)} placeholder="Nome do cliente" />
                    </div>

                    {/* Type + Platform */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: spacing.md }}>
                        <div>
                            <label style={label}>Tipo</label>
                            <select style={field} value={form.type} onChange={e => set("type", e.target.value as MeetingType)}>
                                <option value="discovery">Discovery</option>
                                <option value="demo">Demo</option>
                                <option value="proposta">Proposta</option>
                                <option value="outro">Outro</option>
                            </select>
                        </div>
                        <div>
                            <label style={label}>Plataforma</label>
                            <select style={field} value={form.platform} onChange={e => set("platform", e.target.value as MeetingPlatform)}>
                                <option value="google_meet">Google Meet</option>
                                <option value="teams">Microsoft Teams</option>
                                <option value="zoom">Zoom</option>
                                <option value="presencial">Presencial</option>
                            </select>
                        </div>
                    </div>

                    {/* Date + Time + Duration */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: spacing.md }}>
                        <div>
                            <label style={label}>Data</label>
                            <input style={field} type="date" value={form.date} onChange={e => set("date", e.target.value)} />
                        </div>
                        <div>
                            <label style={label}>Horário</label>
                            <input style={field} type="time" value={form.time} onChange={e => set("time", e.target.value)} />
                        </div>
                        <div>
                            <label style={label}>Duração (min)</label>
                            <input style={field} type="number" min={15} step={15} value={form.duration} onChange={e => set("duration", Number(e.target.value))} />
                        </div>
                    </div>

                    {/* Link */}
                    {form.platform !== "presencial" && (
                        <div>
                            <label style={label}>Link da reunião</label>
                            <input style={field} value={form.link} onChange={e => set("link", e.target.value)} placeholder="https://..." />
                        </div>
                    )}

                    {/* Attendees */}
                    <div>
                        <label style={label}>Participantes</label>
                        <div style={{ display: "flex", gap: spacing.sm }}>
                            <input style={{ ...field, flex: 1 }} value={attendeeInput} onChange={e => setAttendeeInput(e.target.value)}
                                onKeyDown={e => e.key === "Enter" && addAttendee()} placeholder="Nome do participante" />
                            <button onClick={addAttendee}
                                style={{ padding: `spacing.sm $spacing.lg`, borderRadius: borderRadius.md, background: T.accent, color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                                +
                            </button>
                        </div>
                        {form.attendees.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm }}>
                                {form.attendees.map(a => (
                                    <span key={a} style={{ fontSize: 12, background: T.bg2, border: `1px solid ${T.border}`, borderRadius: borderRadius.lg, padding: `spacing.xs $spacing.md`, display: "flex", alignItems: "center", gap: spacing.sm, color: T.text1 }}>
                                        {a}
                                        <button onClick={() => removeAttendee(a)} style={{ background: "none", border: "none", cursor: "pointer", color: T.text3, lineHeight: 1, padding: 0, fontSize: 14 }}>×</button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Notes */}
                    <div>
                        <label style={label}>Observações</label>
                        <textarea style={{ ...field, resize: "vertical", minHeight: 72 }} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Anotações para a reunião..." />
                    </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: spacing.md, marginTop: spacing.lg }}>
                    <button onClick={onClose}
                        style={{ padding: `spacing.sm $spacing.lg`, borderRadius: borderRadius.md, border: `1px solid ${T.border}`, background: T.bg0, color: T.text2, cursor: "pointer", fontSize: 13 }}>
                        Cancelar
                    </button>
                    <button onClick={handleSave}
                        style={{ padding: `spacing.sm $spacing.lg`, borderRadius: borderRadius.md, border: "none", background: T.accent, color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                        Salvar Reunião
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Meeting Card ─────────────────────────────────────────────────────────────

function MeetingCard({ m, onDelete }: { m: Meeting; onDelete: (id: string) => void }) {
    const isToday = m.date === TODAY;
    const isPast = m.date < TODAY;
    return (
        <div style={{
            background: isToday ? T.accentBg : T.bg1,
            border: `1.5px solid ${isToday ? T.accent : T.border}`,
            borderRadius: borderRadius.lg, padding: `spacing.lg $spacing.lg`,
            opacity: isPast ? 0.65 : 1,
        }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: spacing.sm, flexWrap: "wrap", marginBottom: spacing.xs }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: T.text1 }}>{m.title}</span>
                        <Badge type={m.type} />
                        {isToday && (
                            <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", background: T.accent, padding: `spacing.xs $spacing.sm`, borderRadius: borderRadius.lg }}>Hoje</span>
                        )}
                    </div>
                    <div style={{ fontSize: 13, color: T.text2, marginBottom: spacing.sm }}>
                        <span style={{ fontWeight: 600 }}>{m.client}</span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: spacing.lg }}>
                        <span style={{ display: "flex", alignItems: "center", gap: spacing.xs, fontSize: 12, color: T.text3 }}>
                            <Clock size={12} /> {m.time} · {m.duration} min
                        </span>
                        <PlatformBadge platform={m.platform} />
                        {m.attendees.length > 0 && (
                            <span style={{ display: "flex", alignItems: "center", gap: spacing.xs, fontSize: 12, color: T.text3 }}>
                                <Users size={12} /> {m.attendees.join(", ")}
                            </span>
                        )}
                    </div>
                    {m.notes && (
                        <p style={{ fontSize: 12, color: T.text3, marginTop: spacing.sm, fontStyle: "italic" }}>{m.notes}</p>
                    )}
                </div>
                <div style={{ display: "flex", gap: spacing.sm, flexShrink: 0 }}>
                    {m.link && (
                        <a href={m.link} target="_blank" rel="noopener noreferrer"
                            style={{ display: "flex", alignItems: "center", gap: spacing.xs, fontSize: 12, fontWeight: 600, color: T.accent, padding: `spacing.sm $spacing.md`, borderRadius: borderRadius.md, border: `1px solid ${T.accent}`, textDecoration: "none", background: T.accentBg }}>
                            <ExternalLink size={12} /> Entrar
                        </a>
                    )}
                    <button onClick={() => onDelete(m.id)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, borderRadius: borderRadius.md, border: `1px solid ${T.border}`, background: T.bg0, cursor: "pointer", color: T.text3 }}>
                        <Trash2 size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function Agenda() {
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [view, setView] = useState<"lista" | "calendario">("lista");
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [currentMonth, setCurrentMonth] = useState(TODAY.slice(0, 7)); // "YYYY-MM"
    const [filterType, setFilterType] = useState<MeetingType | "todos">("todos");

    useEffect(() => {
        agendaApi.list().then(data => {
            setMeetings(data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const filtered = useMemo(() => {
        let list = meetings;
        if (filterType !== "todos") list = list.filter(m => m.type === filterType);
        if (selectedDate) list = list.filter(m => m.date === selectedDate);
        return list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    }, [meetings, filterType, selectedDate]);

    const todayMeetings = meetings.filter(m => m.date === TODAY);
    const upcomingMeetings = meetings.filter(m => m.date > TODAY);
    const meetingsByDate = useMemo(() => {
        const map: Record<string, number> = {};
        meetings.forEach(m => { map[m.date] = (map[m.date] ?? 0) + 1; });
        return map;
    }, [meetings]);

    const days = getMonthDays(currentMonth);

    const addMeeting = async (m: Omit<Meeting, "id">) => {
        await agendaApi.create(m);
        setShowModal(false);
    };
    const deleteMeeting = async (id: string) => {
        await agendaApi.remove(id);
    };

    const Tab = ({ val, label }: { val: typeof view; label: string }) => (
        <button onClick={() => setView(val)} style={{
            padding: `spacing.sm $spacing.lg`, borderRadius: borderRadius.md, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500,
            background: view === val ? T.accent : T.bg2,
            color: view === val ? "#fff" : T.text2,
        }}>{label}</button>
    );

    const TypeFilter = ({ val, label }: { val: typeof filterType; label: string }) => (
        <button onClick={() => setFilterType(val)} style={{
            padding: `spacing.sm $spacing.md`, borderRadius: borderRadius.lg, border: `1px solid ${filterType === val ? T.accent : T.border}`,
            background: filterType === val ? T.accentBg : T.bg0,
            color: filterType === val ? T.accent : T.text2,
            cursor: "pointer", fontSize: 12, fontWeight: 500,
        }}>{label}</button>
    );

    return (
        <>
            <PageHeader
                icon={<Calendar size={18} />}
                title="Agenda"
                subtitle="Calendário de compromissos e reuniões"
            />

            {/* Action Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.md, marginBottom: spacing.md }}>
                <button onClick={() => setShowModal(true)} style={{
                    display: "flex", alignItems: "center", gap: spacing.sm,
                    padding: `spacing.sm $spacing.lg`, borderRadius: borderRadius.md, border: "none",
                    background: T.accent, color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600,
                }}>
                    <Plus size={15} /> Nova Reunião
                </button>
            </div>

            {/* KPIs */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: spacing.lg, marginBottom: spacing.xxl }}>
                <KPI icon={Calendar} label="Total" value={meetings.length} color={T.accent} />
                <KPI icon={Clock} label="Hoje" value={todayMeetings.length} color={T.warning} />
                <KPI icon={Video} label="Próximas" value={upcomingMeetings.length} color={T.success} />
                <KPI icon={FileText} label="Propostas" value={meetings.filter(m => m.type === "proposta").length} color={T.text2} />
            </div>

            {/* View toggle + type filter */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg, flexWrap: "wrap", gap: spacing.md }}>
                <div style={{ display: "flex", gap: spacing.sm }}>
                    <TypeFilter val="todos" label="Todas" />
                    <TypeFilter val="discovery" label="Discovery" />
                    <TypeFilter val="demo" label="Demo" />
                    <TypeFilter val="proposta" label="Proposta" />
                    <TypeFilter val="outro" label="Outro" />
                </div>
                <div style={{ display: "flex", gap: spacing.sm }}>
                    <Tab val="lista" label="Lista" />
                    <Tab val="calendario" label="Calendário" />
                </div>
            </div>

            {view === "lista" ? (
                /* ── List view ── */
                <div>
                    {selectedDate && (
                        <div style={{ display: "flex", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md }}>
                            <span style={{ fontSize: 13, color: T.text2 }}>Filtrando: <strong>{new Date(selectedDate + "T12:00:00").toLocaleDateString("pt-BR")}</strong></span>
                            <button onClick={() => setSelectedDate(null)} style={{ fontSize: 12, color: T.accent, background: "none", border: "none", cursor: "pointer" }}>Limpar</button>
                        </div>
                    )}
                    {loading ? (
                        <div style={{ textAlign: "center", padding: "48px 0", color: T.text3 }}>
                            <p style={{ fontSize: 14 }}>Carregando reuniões…</p>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "48px 0", color: T.text3 }}>
                            <Calendar size={36} style={{ margin: "0 auto 12px", opacity: 0.4 }} />
                            <p style={{ fontSize: 14 }}>Nenhuma reunião encontrada.</p>
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: spacing.md }}>
                            {filtered.map(m => <MeetingCard key={m.id} m={m} onDelete={deleteMeeting} />)}
                        </div>
                    )}
                </div>
            ) : (
                /* ── Calendar view ── */
                <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: borderRadius.lg, overflow: "hidden" }}>
                    {/* Month nav */}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: `spacing.lg $spacing.lg`, borderBottom: `1px solid ${T.border}` }}>
                        <button onClick={() => setCurrentMonth(m => addMonths(m + "-01", -1))}
                            style={{ background: "none", border: "none", cursor: "pointer", color: T.text2, display: "flex" }}>
                            <ChevronLeft size={18} />
                        </button>
                        <span style={{ fontSize: 14, fontWeight: 600, color: T.text1, textTransform: "capitalize" }}>
                            {monthLabel(currentMonth)}
                        </span>
                        <button onClick={() => setCurrentMonth(m => addMonths(m + "-01", 1))}
                            style={{ background: "none", border: "none", cursor: "pointer", color: T.text2, display: "flex" }}>
                            <ChevronRight size={18} />
                        </button>
                    </div>

                    {/* Weekday headers */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", borderBottom: `1px solid ${T.border}` }}>
                        {WEEKDAYS.map(w => (
                            <div key={w} style={{ textAlign: "center", padding: "8px 0", fontSize: 11, fontWeight: 600, color: T.text3 }}>{w}</div>
                        ))}
                    </div>

                    {/* Days grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
                        {days.map((day, i) => {
                            const inMonth = day.startsWith(currentMonth);
                            const isToday2 = day === TODAY;
                            const isSelected = day === selectedDate;
                            const count = meetingsByDate[day] ?? 0;
                            return (
                                <div key={i} onClick={() => inMonth && setSelectedDate(isSelected ? null : day)}
                                    style={{
                                        padding: `spacing.md $spacing.sm`,
                                        borderRight: `1px solid ${T.border}`,
                                        borderBottom: `1px solid ${T.border}`,
                                        cursor: inMonth ? "pointer" : "default",
                                        background: isSelected ? T.accentBg : isToday2 ? T.bg2 : T.bg1,
                                        transition: "background 0.15s",
                                        minHeight: 56,
                                        display: "flex", flexDirection: "column", alignItems: "center", gap: spacing.xs,
                                    }}>
                                    <span style={{
                                        fontSize: 13, fontWeight: isToday2 ? 700 : 400,
                                        color: isToday2 ? T.accent : inMonth ? T.text1 : T.text3,
                                    }}>
                                        {Number(day.split("-")[2])}
                                    </span>
                                    {count > 0 && (
                                        <span style={{ fontSize: 10, background: T.accent, color: "#fff", borderRadius: borderRadius.lg, padding: `spacing.xs $spacing.sm`, fontWeight: 600 }}>
                                            {count}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Selected day meetings list below calendar */}
                    {selectedDate && filtered.length > 0 && (
                        <div style={{ padding: 20, borderTop: `1px solid ${T.border}` }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: T.text2, marginBottom: spacing.md }}>
                                {new Date(selectedDate + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
                            </p>
                            <div style={{ display: "flex", flexDirection: "column", gap: spacing.sm }}>
                                {filtered.map(m => <MeetingCard key={m.id} m={m} onDelete={deleteMeeting} />)}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {showModal && <NewMeetingModal onClose={() => setShowModal(false)} onSave={addMeeting} />}

            {/* Integration note */}
            <div style={{ marginTop: spacing.xxl, padding: "14px 18px", borderRadius: borderRadius.lg, background: T.bg2, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: spacing.md }}>
                <Video size={16} color={T.text3} />
                <p style={{ fontSize: 12, color: T.text3, margin: 0 }}>
                    <strong style={{ color: T.text2 }}>Integrações planejadas:</strong> Google Calendar e Microsoft Teams — clique em &quot;Entrar&quot; para abrir o link da reunião diretamente.
                </p>
            </div>
        </>
    );
}

