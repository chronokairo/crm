import { createHealthHandler } from '@chronokairo/observability';

export const dynamic = 'force-static';

export const GET = createHealthHandler({
  appId: 'crm',
  appName: 'ChronoKairo CRM',
  version: '1.4.2',
});
