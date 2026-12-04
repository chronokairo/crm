"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TopNavBar } from "@chronokairo/ui";
import { useAuth, useUser } from "@chronokairo/auth";
import { SidebarAccount } from './SidebarAccount';
import { crmNavigationGroups, getActiveNavigationItem, NavSubItem } from "@/domains/crm/config/navigation";
import { Icon } from '@chronokairo/ui';
import { Icon as UiSvgIcon } from '@chronokairo/ui';


export type { NavSubItem as NavItem };

export const CrmSidebar: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const user = useUser();
  const { signOut } = useAuth();
  const userName = (user?.user_metadata?.full_name || user?.user_metadata?.display_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Minha conta') as string;
  const avatarUrl = (user?.user_metadata?.avatar_url || user?.user_metadata?.picture || user?.user_metadata?.photoURL) as string | undefined;
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    comercial: true,
    vendas: true,
    relacionamento: true,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleSection = (sectionId: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const activeItem = getActiveNavigationItem(pathname);
  const isItemActive = (item: NavSubItem) => item.id === activeItem?.id;

  return (
    <div className="flex h-dvh w-full bg-[var(--background)] text-[var(--on-background)] overflow-hidden transition-colors duration-200">
      {/* SIDEBAR LATERAL PANTONE — drawer no mobile, fixa no desktop */}
      <aside
        className={`shrink-0 bg-[var(--surface)] border-r border-[var(--outline)] flex flex-col justify-between transition-transform duration-300 z-40 lg:z-30 select-none
        fixed lg:static inset-y-0 left-0 w-72 lg:w-auto
        ${drawerOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        ${collapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        {/* CABEÇALHO COM LOGO E SWITCHER */}
        <div className="flex flex-col shrink-0">
          <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--outline)] bg-[var(--surface)]">
            <Link href="/" className="flex items-center gap-3 no-underline min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center font-black text-sm shadow-md shrink-0">
                CK
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <span className="font-bold text-sm tracking-tight text-[var(--on-surface)] block truncate">
                    Chronokairo
                  </span>
                  <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)] uppercase tracking-wider block truncate font-semibold">
                    CRM · Vendas
                  </span>
                </div>
              )}
            </Link>

            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-lg text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)] transition-colors cursor-pointer"
              title={collapsed ? "Expandir menu" : "Recolher menu"}
              type="button"
            >
            <UiSvgIcon name={collapsed ? "PanelRight" : "PanelLeft"} size="1em" className="text-lg" />
            </button>
          </div>

          {/* APP SWITCHER REMOVIDO — CRM 100% INDEPENDENTE */}
        </div>

        {/* ITENS DE NAVEGAÇÃO AGRUPADOS COM SCROLL */}
        <div className="flex-1 overflow-y-auto min-h-0 py-3 px-3 space-y-4">
          {crmNavigationGroups.map((group) => {
            const isOpen = openSections[group.id] ?? true;
            const hasActiveItem = group.items.some(isItemActive);

            return (
              <div key={group.id} className="space-y-1">
                {/* TÍTULO DA SEÇÃO (EXPANDIDO) */}
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[10px] tabular-nums font-bold uppercase tracking-wider text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <UiSvgIcon name={group.icon} size="1em" className="text-sm shrink-0" />
                      <span className="truncate">{group.name}</span>
                      {hasActiveItem && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] shrink-0" />
                      )}
                    </div>
                    <UiSvgIcon name={isOpen ? "ChevronUp" : "ChevronDown"} size="1em" className="text-xs text-[var(--on-surface-variant)]" />
                  </button>
                ) : (
                  /* DIVISOR SUTIL NO MODO COLAPSADO */
                  <div className="pt-2 pb-1 flex justify-center">
                    <div
                      className="w-6 border-t border-[var(--outline)]"
                      title={group.name}
                    />
                  </div>
                )}

                {/* ITENS DA SEÇÃO */}
                {(collapsed || isOpen) && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = isItemActive(item);

                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all no-underline ${
                            active
                              ? "bg-[var(--primary)] text-[var(--on-primary)] shadow-sm font-bold"
                              : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)]"
                          }`}
                          title={collapsed ? `${group.name} › ${item.name}` : undefined}
                        >
                          <UiSvgIcon name={item.icon} size="1em" className="text-lg shrink-0" />
                          {!collapsed && (
                            <span className="truncate flex-1">{item.name}</span>
                          )}
                          {!collapsed && item.badge && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${
                                active
                                  ? "border-[var(--on-primary)]/30 text-[var(--on-primary)]"
                                  : "border-[var(--outline)] text-[var(--on-surface-variant)]"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* CONTA DO USUÁRIO */}
        <div className="p-3 border-t border-[var(--outline)] bg-[var(--surface)] shrink-0">
          <SidebarAccount name={userName} email={user?.email as string | undefined} avatarUrl={avatarUrl} collapsed={collapsed} onSignOut={signOut}/>
        </div>
      </aside>

      {/* BACKDROP DO DRAWER (mobile) */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0 bg-[var(--background)]">
        {/* BARRA SUPERIOR MOBILE */}
        <div className="lg:hidden h-14 flex items-center justify-between px-4 border-b border-[var(--outline)] bg-[var(--surface)] shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="p-2 rounded-lg text-[var(--on-surface)] hover:bg-[var(--surface-container)] transition-colors cursor-pointer"
              aria-label="Abrir menu"
            >
              <Icon name="Menu" className="text-xl" />
            </button>
            <span className="font-bold text-sm text-[var(--on-surface)]">Chronokairo CRM</span>
          </div>

        </div>
        <div className="hidden lg:block">
          <TopNavBar />
        </div>

        {/* CANVAS DINÂMICO */}
        <main className="flex-1 overflow-auto p-4 md:p-6 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
