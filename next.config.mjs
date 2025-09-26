import path from "node:path";
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Явно укажем корень трейсинга, чтобы не прыгал на чужие lock-файлы
  outputFileTracingRoot: path.join(process.cwd()),
};
export default nextConfig;
