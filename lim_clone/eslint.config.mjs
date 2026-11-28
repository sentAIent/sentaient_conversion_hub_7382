export default [
  {
    files: ['**/*.{js,jsx,mjs,ts,tsx}'],
    ignores: ['**/dist/**', '**/node_modules/**', '**/ios/**', '**/android/**'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
    },
    rules: {
      'no-alert': 'error',
      'no-debugger': 'error',
      'no-eval': 'error',
    },
  },
];
