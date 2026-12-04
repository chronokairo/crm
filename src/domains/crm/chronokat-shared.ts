export type UserRole = 'admin' | 'member';
export type Sector = 'comercial' | 'financeiro' | 'marketing' | 'operacional' | 'vendas';
export interface User { id: string; email: string; role: UserRole; }
export interface ToolDefinition { name: string; description: string; parameters: Record<string, unknown>; }
export interface ChatMessage { role: 'user' | 'assistant' | 'system'; content: string; }
export interface ChatRequest { messages: ChatMessage[]; sector?: Sector; }
export interface ChatResponse { reply: string; }
export interface MatriculaData { aluno: string; curso: string; turma: string; }
export interface CalendarEvent { id: string; title: string; start: string; end: string; }
export interface Bolsista { id: string; nome: string; curso: string; turno: string; }
export type ChronokatShared = { user: User; tools: ToolDefinition[] };
