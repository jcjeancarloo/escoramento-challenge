import baseConfig from '@escoramento/eslint-config';

export default [
  ...baseConfig,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    ignores: ['.next/', 'node_modules/', 'dist/', 'e2e/**', '*.config.*'],
  },
];