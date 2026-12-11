import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
   allowedDevOrigins: ['micurso.saikoo.com'],
  async redirects() {
    return [{ source: '/catalogs', destination: '/courses', permanent: true }];
  },
};

export default nextConfig;
