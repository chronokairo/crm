# Visão Geral do Projeto Sales

Este repositório contém múltiplos projetos e versões de um sistema de gestão de vendas/contatos, integrando frontend, backend e banco de dados.

## 🏗️ Estrutura dos Projetos

### 1. Backend (`server-src/`)
O coração da aplicação. É um servidor **Node.js** utilizando **Express** e **Socket.io** para comunicação em tempo real.
- **Responsabilidades:** Autenticação, gestão de contas, conversas, contatos, inboxes, etiquetas (labels) e templates de mensagens.
- **Banco de Dados:** Utiliza **Prisma ORM** (configurado em `/prisma` e `/packages/database`).
- **Funcionalidades:** API REST v1 e WebSocket para atualizações instantâneas.

### 2. Frontend Next.js (`src/`)
A versão mais moderna do frontend, construída com **Next.js 16**, **React 19** e **Tailwind CSS 4**.
- **Características:** Utiliza a `app router` do Next.js, suporte a Capacitor (para transformar em app mobile), Zustand para gestão de estado e Axios para requisições.
- **Estrutura:** Organizado em `app/` (páginas), `components/` (UI modular), `hooks/` e `store/`.

### 3. Frontend Vite (`client-vite/`)
Uma versão alternativa do frontend utilizando **React** com **Vite**.
- **Características:** Abordagem Single Page Application (SPA) tradicional com `react-router-dom`.
- **Estado:** Parece ser uma versão anterior ou paralela ao projeto Next.js.

### 4. Outros Diretórios
- `packages/`: Contém bibliotecas compartilhadas (database, lib, stores, ui) seguindo a lógica de monorepo.
- `apps/`: Diretórios que parecem ser resquícios de tentativas de organização de monorepo (alguns vazios ou duplicados).
- `prisma/`: Definições do esquema do banco de dados e migrações.

---

## 🚀 Qual é o projeto mais evoluído?

O projeto mais evoluído é a combinação do **Backend (`server-src/`)** com o **Frontend Next.js (`src/`)**.

**Por que?**
1. **Tecnologias:** O frontend em `src/` utiliza as versões mais recentes do ecossistema (Next.js 16, React 19, Tailwind 4), enquanto a versão Vite é mais simples.
2. **Capacidades:** A versão Next.js já possui integração com **Capacitor**, permitindo a expansão para Android/iOS.
3. **Sincronia:** O backend está robusto, com rotas completas para todas as entidades do sistema e integração de WebSockets, servindo perfeitamente a arquitetura do Next.js.

**Resumo do Fluxo:**
`Frontend (Next.js)` $\rightarrow$ `Backend (Express/Socket.io)` $\rightarrow$ `Prisma ORM` $\rightarrow$ `Banco de Dados`
