export const MARKETING_APP_URL = process.env.NEXT_PUBLIC_MARKETING_APP_URL || 'https://marketing.chronokairo.com.br';
export function marketingDestination(path: string, search = '', hash = '') {
  const base = MARKETING_APP_URL.replace(/\/$/, '');
  return `${base}/app${path.startsWith('/marketing') ? path : '/marketing'}${search}${hash}`;
}
