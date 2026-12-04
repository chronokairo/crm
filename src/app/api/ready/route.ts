import { createReadyHandler } from '@chronokairo/observability';

export const dynamic = 'force-static';

export const GET = createReadyHandler({
  appId: 'crm',
  appName: 'ChronoKairo CRM',
  version: '1.4.2',
});
