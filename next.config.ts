import type { NextConfig } from "next";

const isGhPages = process.env.DEPLOY_TARGET === "gh-pages" || process.env.GITHUB_ACTIONS === "true";
const repoName = "Golf-Score-Calculator";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  ...(isGhPages
    ? {
        basePath: `/${repoName}`,
        assetPrefix: `/${repoName}/`,
      }
    : {}),
};

export default nextConfig;
