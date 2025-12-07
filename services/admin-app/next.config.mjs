import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true
  },
  transpilePackages: ['@lebonplan/shared-address-selector'],
  turbopack: {
    root: path.join(__dirname, '../..'),
  },
};

export default nextConfig;
