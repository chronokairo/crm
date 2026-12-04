import { createVersionHandler } from '@chronokairo/observability';

export const dynamic = 'force-static';

export const GET = createVersionHandler({
  appId: 'crm',
  appName: 'ChronoKairo CRM',
  version: '1.4.2',
});
