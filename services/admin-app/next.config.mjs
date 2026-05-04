import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const useApiProxy = process.env.NEXT_PUBLIC_USE_API_PROXY === 'true';
const apiProxyTarget = (
  process.env.API_PROXY_TARGET || 'https://api.lebonplan.cm'
)
  .replace(/\/+$/, '')
  .replace(/api\.lebonplan\.com/gi, 'api.lebonplan.cm');

// Use 'standalone' for Docker/Node server, 'export' for static (e.g. Netlify)
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.NEXT_STANDALONE === '1' ? 'standalone' : 'export',
  images: {
    unoptimized: true
  },
  transpilePackages: ['@lebonplan/shared-address-selector'],
  turbopack: {
    root: path.join(__dirname, '../..'),
  },
  /**
   * Même origine que le front → pas de préflight CORS depuis localhost.
   * Utile en `next dev` ; avec `output: export` en prod statique, vérifiez le
   * comportement de votre hébergeur (rewrites parfois indispos).
   */
  async rewrites() {
    if (!useApiProxy) return [];
    return [
      {
        source: '/api/backend/:path*',
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },
};

export default nextConfig;
