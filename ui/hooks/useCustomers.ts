"use client";

import { useEffect, useState, useCallback } from 'react';
import { customersRepository, CustomerEntity } from '@/domains/crm/infra/supabase/customers.repository';
import { useOrganization } from './useOrganization';

export type { CustomerEntity };

export function useCustomers() {
  const { currentOrganizationId } = useOrganization();
  const [customers, setCustomers] = useState<CustomerEntity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomers = useCallback(async () => {
    if (!currentOrganizationId) {
      setCustomers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await customersRepository.getByOrganizationId(currentOrganizationId);
      setCustomers(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  }, [currentOrganizationId]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const addCustomer = async (data: Omit<CustomerEntity, 'id' | 'organization_id' | 'created_at' | 'updated_at'>) => {
    if (!currentOrganizationId) throw new Error('Nenhuma organização selecionada');
    const newCustomer = await customersRepository.create({
      ...data,
      organization_id: currentOrganizationId,
    });
    await fetchCustomers();
    return newCustomer;
  };

  const updateCustomer = async (id: string, updates: Partial<CustomerEntity>) => {
    const updated = await customersRepository.update(id, updates);
    await fetchCustomers();
    return updated;
  };

  const deleteCustomer = async (id: string) => {
    await customersRepository.delete(id);
    await fetchCustomers();
  };

  return {
    customers,
    loading,
    error,
    refreshCustomers: fetchCustomers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  };
}
