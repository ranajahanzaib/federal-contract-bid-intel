import type { NextConfig } from "next";
const config: NextConfig = {
  output: "standalone",
  webpack(current) {
    current.watchOptions = {
      ...current.watchOptions,
      ignored: [
        "**/node_modules/**",
        "**/.git/**",
        "**/.venv/**",
        "**/.next/**",
        "**/coverage/**",
        "**/data/**",
        "**/pipelines/**",
      ],
      poll: 1000,
    };
    return current;
  },
};
export default config;
