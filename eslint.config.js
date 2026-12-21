import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/**
 * Architectural boundaries are enforced by the linter, not only by convention.
 * Dependency direction: app -> features -> core -> shared.
 * A feature may never import another feature; cross-feature collaboration is
 * wired in the composition root (src/app/listeners.ts).
 */
const FEATURES = ['auth', 'dashboard', 'experiments', 'notifications', 'settings', 'admin', 'training-log'];

const restrict = (files, patterns) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: patterns.map((group) => ({
          group: [group],
          message: 'Architecture boundary violation (see docs/ARCHITECTURE.md#dependency-rules).',
        })),
      },
    ],
  },
});

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
    },
  },
  restrict(['src/shared/**'], ['@/core/*', '@/features/*', '@/app/*', '@/mocks/*']),
  restrict(['src/core/**'], ['@/features/*', '@/app/*', '@/mocks/*']),
  restrict(['src/mocks/**'], ['@/features/*', '@/app/*']),
  ...FEATURES.map((feature) =>
    restrict(
      [`src/features/${feature}/**`],
      [
        '@/app/*',
        '@/mocks/*',
        ...FEATURES.filter((f) => f !== feature).map((f) => `@/features/${f}`),
        ...FEATURES.filter((f) => f !== feature).map((f) => `@/features/${f}/*`),
      ],
    ),
  ),
);
