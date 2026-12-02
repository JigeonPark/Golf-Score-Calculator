import type { NextConfig } from "next";

const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true, // 정적 배포 시 이미지 최적화 기능 비활성화 필수
  },
};
export default nextConfig;