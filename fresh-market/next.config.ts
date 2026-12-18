import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  turbopack: { root: process.cwd() },
  experimental: { agentUpgrade: false },
};
export default nextConfig;
