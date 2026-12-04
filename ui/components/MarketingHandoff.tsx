"use client";
import { useEffect } from 'react';
import { marketingDestination } from '@/domains/crm/config/marketing';
export function MarketingHandoff({ path }: { path: string }) {
  const href = marketingDestination(path);
  useEffect(() => { window.location.replace(marketingDestination(path, window.location.search, window.location.hash)); }, [path]);
  return <section><h1>Marketing</h1><p>Esta funcionalidade está no aplicativo dedicado de Marketing.</p><a href={href}>Abrir Marketing</a></section>;
}
