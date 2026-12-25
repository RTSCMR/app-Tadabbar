const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  { ignores: ['.expo/*', 'dist/*', 'admin/*', 'site/*', 'supabase/functions/*/index.ts'] },
  expo,
  { files: ['*.js'], languageOptions: { globals: { __dirname: 'readonly' } } },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    rules: {
      // A promise nobody waits for hides its failure. Await it, catch it, or mark it with `void`.
      '@typescript-eslint/no-floating-promises': 'error',
      // React Native's own way to hold an Animated.Value is useRef(new Animated.Value(0)).current.
      'react-hooks/refs': 'off',
    },
  },
]);
