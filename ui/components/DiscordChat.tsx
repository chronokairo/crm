'use client';

import React from 'react';
import { Icon } from '@chronokairo/ui';

const DISCORD_URL = 'https://discord.com/channels/1364968917864288290';

const openExternal = (url: string): void => { window.open(url, '_blank', 'noopener,noreferrer'); };

const DiscordLogoSVG = ({
  size = 24,
  fill = 'currentColor',
}: {
  size?: number;
  fill?: string;
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 127.14 96.36"
    width={size}
    height={size}
    style={{ flexShrink: 0 }}
  >
    <path
      fill={fill}
      d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"
    />
  </svg>
);

// ─── Browser fallback (web) ─────────────────────────────────────────────────

const DiscordBrowserFallback: React.FC = () => (
  <div
    className="w-full h-full flex flex-col items-center justify-center gap-8 p-6"
  >
    <div className="flex flex-col items-center gap-3">
      <DiscordLogoSVG size={96} />
      <h2 className="text-3xl font-medium tracking-tight">Discord</h2>
      <p className="text-sm text-muted-foreground text-center max-w-[440px]">
        Acesse o Discord pelo navegador ou pelo aplicativo oficial.
      </p>
    </div>

    <div className="flex flex-col sm:flex-row items-center gap-3">
      <button
        onClick={() => openExternal(DISCORD_URL)}
        className="inline-flex items-center gap-2 px-6 py-3 text-base font-medium bg-primary text-primary-foreground hover:bg-primary-hover rounded-md transition-colors cursor-pointer"
      >
        <DiscordLogoSVG size={18} />
        Abrir Discord no browser
      </button>

      <button
        onClick={() => openExternal('https://discord.com/download')}
        className="inline-flex items-center gap-2 px-6 py-3 text-base font-medium rounded-md border border-border text-foreground hover:bg-muted transition-colors cursor-pointer"
      >
        <Icon name="MonitorSmartphone" size={18} />
        Baixar app desktop
      </button>
    </div>

    <div className="flex items-center gap-1.5 opacity-60">
      <Icon name="MonitorSmartphone" size={14} className="text-muted-foreground" />
      <span className="text-xs text-muted-foreground">
        Acesso integrado completo disponível no app desktop (shell desktop)
      </span>
    </div>
  </div>
);

// ─── Entry point ───────────────────────────────────────────────────────────

const DiscordChat: React.FC = () => <DiscordBrowserFallback />;

export default DiscordChat;