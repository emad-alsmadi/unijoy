import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // ~150 existing `any`s: keep them visible as warnings so CI can enforce
      // real errors now; tighten back to "error" once they are cleaned up.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    // Data fetching lives in features/<domain>/ (api.ts + React Query hooks).
    // Pages and components only render: they use the feature hooks, never the HTTP client.
    // Every page is migrated: a direct API call in UI code now fails the lint (and CI).
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/api", "@/lib/api/*", "@/lib/api/**"],
              message:
                "Fetch data through a hook from '@/features/<domain>/hooks' instead of calling the API from UI code.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Use the API functions of '@/features/<domain>/api' through their React Query hooks.",
        },
      ],
    },
  },
];

export default eslintConfig;
