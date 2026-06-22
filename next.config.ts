import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    unoptimized: true, // Отключаем оптимизацию Next.js для внешних изображений
    qualities: [75, 90],
    remotePatterns: [
      // Бэкенд на VPS доступен по голому IP без HTTPS — разрешаем картинки с любого http-хоста.
      { protocol: "http", hostname: "**" },
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
