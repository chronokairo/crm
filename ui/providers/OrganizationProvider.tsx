'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '@/shared/database';

export interface Organization {
  id: string;
  name: string;
  slug?: string;
  role?: string;
}

interface OrganizationContextValue {
  organizations: Organization[];
  currentOrganization: Organization | null;
  currentOrganizationId: string | null;
  loading: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  setCurrentOrganization: (org: Organization) => void;
  refreshOrganizations: () => Promise<void>;
}

const STORAGE_KEY = 'ck:current-organization-id';

const OrganizationContext = createContext<OrganizationContextValue>({
  organizations: [],
  currentOrganization: null,
  currentOrganizationId: null,
  loading: true,
  isOwner: false,
  isAdmin: false,
  setCurrentOrganization: () => {},
  refreshOrganizations: async () => {},
});

interface MembershipRow {
  organization_id: string;
  role: string | null;
  organizations: { id: string; name: string; slug: string | null } | null;
}

export function OrganizationProvider({ children }: { children: React.ReactNode }) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrganization, setCurrentOrganizationState] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        setOrganizations([]);
        setCurrentOrganizationState(null);
        return;
      }

      const { data, error } = await supabase
        .from('organization_members')
        .select('organization_id, role, organizations(id, name, slug)')
        .eq('user_id', userId)
        .eq('status', 'active');

      if (error) {
        console.warn('Organizações do usuário:', error.message);
        setOrganizations([]);
        setCurrentOrganizationState(null);
        return;
      }

      const orgs: Organization[] = ((data ?? []) as unknown as MembershipRow[])
        .filter((row) => row.organizations)
        .map((row) => ({
          id: row.organizations!.id,
          name: row.organizations!.name,
          slug: row.organizations!.slug ?? undefined,
          role: row.role ?? undefined,
        }));

      setOrganizations(orgs);
      const stored = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      setCurrentOrganizationState(
        orgs.find((org) => org.id === stored) ?? orgs[0] ?? null,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      void load();
    });
    return () => subscription.unsubscribe();
  }, [load]);

  const setCurrentOrganization = useCallback((org: Organization) => {
    setCurrentOrganizationState(org);
    try {
      window.localStorage.setItem(STORAGE_KEY, org.id);
    } catch {
      // storage indisponível (SSR/privado): mantém só em memória
    }
  }, []);

  return (
    <OrganizationContext.Provider
      value={{
        organizations,
        currentOrganization,
        currentOrganizationId: currentOrganization?.id ?? null,
        loading,
        isOwner: currentOrganization?.role === 'owner',
        isAdmin: currentOrganization?.role === 'admin' || currentOrganization?.role === 'owner',
        setCurrentOrganization,
        refreshOrganizations: load,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization() {
  return useContext(OrganizationContext);
}
