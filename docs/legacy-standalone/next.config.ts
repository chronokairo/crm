import path from 'path';
import { fileURLToPath } from 'url';
import { loadSharedEnv } from './config/env.ts';
import { withStaticExport } from './config/next-config.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
loadSharedEnv();

const nextConfig = {
  output: 'export',
  trailingSlash: true,
  turbopack: {
    // A raiz do monorepo: o app vive em apps/crm e as libs em packages/, que
    // ficam fora do diretorio do app. Sem isso o Turbopack nao resolve a
    // lib next nem os pacotes do workspace.
    root: __dirname,
  },
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    '@chronokairo/auth',
    '@chronokairo/database',
    '@chronokairo/ui',
    '@chronokairo/sdk',
    '@chronokairo/security',
    '@chronokairo/contracts',
    '@chronokairo/utils',
    '@chronokairo/observability',
  ],
};

export default withStaticExport(nextConfig);
