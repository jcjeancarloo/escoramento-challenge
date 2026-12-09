import baseConfig from '@escoramento/eslint-config';

export default [
  { ignores: ['dist/', 'node_modules/'] },
  ...baseConfig,
  {
    files: ['src/**/*.ts', 'tests/**/*.ts'],
  },
];