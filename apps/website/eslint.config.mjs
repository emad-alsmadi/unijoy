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
];

export default eslintConfig;
