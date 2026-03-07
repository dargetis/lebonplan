import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
};

export default nextConfig;
