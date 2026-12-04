"use client";
import { useCallback,useEffect,useRef,useState } from 'react';
import { useOrganization } from './useOrganization';
import { EMPTY_SALES,salesWorkspaceRepository,type SalesData } from '@/domains/crm/infra/supabase/sales-workspace.repository';
export function useSalesWorkspace(){const {currentOrganizationId:organizationId,isAdmin}=useOrganization();const [data,setData]=useState<SalesData>(EMPTY_SALES);const [loading,setLoading]=useState(false);const [saving,setSaving]=useState(false);const [error,setError]=useState('');const sequence=useRef(0);const active=useRef(organizationId);active.current=organizationId;
const refresh=useCallback(async()=>{const request=++sequence.current;setData(EMPTY_SALES);setError('');if(!organizationId){setLoading(false);return;}setLoading(true);try{const loaded=await salesWorkspaceRepository.load(organizationId);if(request===sequence.current)setData(loaded);}catch(e){if(request===sequence.current)setError(e instanceof Error?e.message:'Não foi possível carregar os dados.');}finally{if(request===sequence.current)setLoading(false);}},[organizationId]);
useEffect(()=>{void refresh();return()=>{sequence.current++;};},[refresh]);
const run=async<T,>(operation:()=>Promise<T>):Promise<T|undefined>=>{if(!organizationId||saving)return;const org=organizationId;setSaving(true);setError('');try{const value=await operation();if(active.current===org)await refresh();return value;}catch(e){if(active.current===org)setError(e instanceof Error?e.message:'A operação falhou.');return undefined;}finally{if(active.current===org)setSaving(false);}};
return {data,organizationId,isAdmin,loading,saving,error,refresh,run};}
