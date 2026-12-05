import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated Prisma client
    "lib/generated/**",
  ]),
  {
    // Tenant isolation: the raw Prisma client is reachable only through lib/db (forSite, platform
    // queries) and the auth adapter. See docs/architecture.md §7.
    files: ["**/*.{ts,tsx,mts}"],
    ignores: ["lib/db/**", "lib/auth/server.ts", "prisma/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@/lib/db/client", message: "Use forSite(siteId) from @/lib/db/tenant or a function in @/lib/db/platform." },
          ],
          patterns: [
            { group: ["@/lib/generated/prisma/client", "**/generated/prisma/client"], message: "Import enums/types from @/lib/generated/prisma/enums; queries go through @/lib/db." },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
