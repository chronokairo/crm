# 0014 — Pipeline de build iOS 15 no aparelho

Data: 2026-10-19. Status: aceito.

O CRM passa a ter um pipeline de build para iOS 15 que não depende de Xcode nem de macOS: uma casca nativa em Swift (WKWebView) é compilada no próprio iPhone com `swiftc` (target `arm64-apple-ios15.0`), assinada com `ldid` e instalada pelo TrollStore como `com.chronokairo.crm`. A casca serve o export estático do Next.js (`out/`, contrato de publicação do ADR-0001) por um scheme handler customizado `crm://`, sem servidor embutido e sem rede no carregamento inicial.

A origem estável `crm://app` substitui `file://` (origem opaca, sem garantia de `localStorage`). O handler resolve as rotas do export com `trailingSlash` (diretório → `index.html`, path + `.html`, 404 servindo `/404.html`) e responde de forma síncrona — respostas assíncronas causam loop no WebKit do iOS 15. A criação da webview é atrasada 0,2s após o splash nativo para não estourar o watchdog de launch; scroll, gestos de volta e status bar permanecem habilitados. Um log de diagnósticos em `Documents/crm-diagnostics.log` registra um probe de origem, `localStorage` e `document.cookie` no primeiro carregamento.

Risco documentado: o `@supabase/ssr` persiste a sessão em cookies. O CORS do Supabase aceita qualquer origem, então as chamadas de API funcionam; se o probe mostrar `cookie: false` no aparelho, a persistência da sessão migra para `localStorage` no pacote do banco (fallback descrito em `ios/README.md`).

O fluxo de build vive em `ios/`: `stage_payload.py` copia `out/` para `ios/Payload/`, `make_icons.py` gera os ícones a partir do favicon, e `build_and_install.py` orquestra upload via bridge MCP, compilação no aparelho (`device_build.sh`), instalação e verificação (frontmost, screenshot, diagnósticos). Atalhos: `npm run ios:stage`, `ios:icons`, `ios:build`. Arquivos de texto do pipeline usam LF — CRLF no script de build derruba o `sh` do aparelho (`set: Illegal option -`), falha identificada na primeira tentativa e corrigida.
