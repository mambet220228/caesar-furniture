import type { NextConfig } from "next";

const previewHost = process.env.E2B_SANDBOX_ID
  ? `3000-${process.env.E2B_SANDBOX_ID}.e2b.app`
  : undefined;

const nextConfig: NextConfig = {
  // Vercel manages its own server output; standalone remains for the offline ZIP.
  ...(process.env.VERCEL === "1" ? {} : { output: "standalone" as const }),
  // Arena проксирует dev-сервер через отдельный e2b.app origin.
  // Без этого Next.js отдаёт 403 на /_next/* и HMR, и preview выглядит сломанным.
  allowedDevOrigins: previewHost ? [previewHost, "*.e2b.app"] : ["*.e2b.app"],
};

export default nextConfig;
