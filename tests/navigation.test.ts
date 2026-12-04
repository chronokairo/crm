import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { crmNavigation, getActiveNavigationItem } from '../config/navigation';

test('sidebar selects only the most specific matching route', () => {
  for (const [pathname, expected] of [
    ['/leads', 'lead-discovery'],
    ['/leads/', 'lead-discovery'],
    ['/leads/enrichment', 'lead-enrichment'],
    ['/leads/enrichment/', 'lead-enrichment'],
    ['/leads/enrichment/details', 'lead-enrichment'],
    ['/leads/details', 'lead-discovery'],
    ['/leads-other', undefined],
  ] as const) {
    assert.equal(getActiveNavigationItem(pathname, crmNavigation)?.id, expected, pathname);
  }
  assert.equal(getActiveNavigationItem(null, crmNavigation), undefined);
});

test('appbar leaves the account control exclusively in the sidebar', () => {
  const source = readFileSync(resolve(__dirname, '../ui/components/CrmSidebar.tsx'), 'utf8');
  assert.match(source, /<SidebarAccount\b/);
  assert.match(source, /<TopNavBar\s*\/>/);
  assert.doesNotMatch(source, /account_circle|aria-label="Conta e menu"/);
});
