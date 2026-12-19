/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mongodb"],
  transpilePackages: ["@openwidget/shared"],
};

export default nextConfig;
