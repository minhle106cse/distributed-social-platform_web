// @ts-check
import eslint from '@eslint/js'
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Matches the backend services' eslint.config.mjs shape (tseslint.config(...),
// eslint recommended + typescript-eslint recommended + prettier) so this monorepo has
// one lint "shape" across every workspace — only the plugin set differs (React here,
// no NestJS-specific rules since this is a plain Vite SPA, no server-side layers to
// boundary-check).
export default tseslint.config(
  {
    ignores: ['eslint.config.mjs', 'dist/**', 'node_modules/**', 'coverage/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        // Required in monorepos where multiple tsconfig candidates exist.
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Vite Fast Refresh only works when a component file exports ONLY components —
      // warn (not error) on a stray non-component export, matching Vite's own React
      // template default.
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
)
