/**
 * Config do Next compartilhada pela camada web do monorepo.
 *
 * O shell nativo (ios/ na raiz) empacota o app web como um
 * export estatico: o app vira um conjunto de HTML/JS/CSS servido localmente,
 * sem servidor. Isso exige:
 *
 *  - `output: 'export'` quando STATIC_EXPORT_BUILD esta ligado;
 *  - `outputFileTracingRoot` na raiz do monorepo (as libs ficam em packages/);
 *  - imagens sem otimizador (o otimizador e um servidor);
 *  - `headers()` e `rewrites()` desligados no export (nao funcionam sem
 *    servidor) e as server actions desativadas.
 *
 *   // apps/<app>/next.config.mjs
 *   import { withStaticExport } from '../../apps/web/next-config.ts';
 *   export default withStaticExport({ reactStrictMode: true });
 */
import path from 'path';
import { fileURLToPath } from 'url';

const webDir = path.dirname(fileURLToPath(import.meta.url));

/** Raiz do monorepo (products/sst/web/ fica dois niveis abaixo da raiz). */
export const monorepoRoot = path.resolve(webDir, '..');

/**
 * Aplica a config de export estatico do shell nativo.
 *
 * @param {object} nextConfig config do app
 * @param {{isStaticExport?: boolean}} [options] `isStaticExport` forca o export (util no build)
 */
export function withStaticExport(
  nextConfig: Record<string, any> = {},
  options: { isStaticExport?: boolean } = {},
) {
  const isStaticExport = options.isStaticExport ?? !!process.env.STATIC_EXPORT_BUILD;

  const config: Record<string, any> = {
    ...nextConfig,
    ...(process.env.CK_MODULE_BASE_PATH ? {
      basePath: process.env.CK_MODULE_BASE_PATH,
      trailingSlash: true,
    } : {}),
    output: isStaticExport ? 'export' : nextConfig.output,
    outputFileTracingRoot: nextConfig.outputFileTracingRoot ?? monorepoRoot,
    images: { unoptimized: true, ...(nextConfig.images ?? {}) },
    // Composicao transitoria no `products/sst/web`: um modulo legado com erro de tipo
    // nao pode impedir o export dos demais. O build individual do modulo
    // continua checando tipos quando rodado fora de CK_MODULE_BUILD.
    ...(process.env.CK_MODULE_BUILD === '1' ? {
      typescript: { ignoreBuildErrors: true, ...(nextConfig.typescript ?? {}) },
    } : {}),
  };

  // headers() e rewrites() dependem de servidor: fora do export eles quebram
  // o build. As server actions tambem nao existem em export estatico.
  if (isStaticExport) {
    delete config.headers;
    delete config.rewrites;
    delete config.redirects;
    if (config.experimental?.serverActions) {
      config.experimental = { ...config.experimental, serverActions: undefined };
    }
  }

  return config;
}

export default withStaticExport;
