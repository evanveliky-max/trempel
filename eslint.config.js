import i18next from 'eslint-plugin-i18next';
import hooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import ts from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist', 'design', 'test-results', 'playwright-report', '.superpowers'] },
  ...ts.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': hooks },
    rules: hooks.configs.recommended.rules,
  },
  {
    // Every visible word lives in src/locales.
    files: ['src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    plugins: { i18next },
    rules: { 'i18next/no-literal-string': ['error', { mode: 'jsx-text-only' }] },
  },
  {
    // Screens know the API contract only. The stub is swapped for a real client in src/api/client.ts.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/api/**', '**/*.test.tsx'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['**/api/stub', '**/api/stub/**'] }] },
  },
);
