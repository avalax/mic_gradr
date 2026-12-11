import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier';
import importX from 'eslint-plugin-import-x';
import promise from 'eslint-plugin-promise';
import playwright from 'eslint-plugin-playwright';
import regexp from 'eslint-plugin-regexp';
import security from 'eslint-plugin-security';
import unicorn from 'eslint-plugin-unicorn';
import vue from 'eslint-plugin-vue';
import vueA11y from 'eslint-plugin-vuejs-accessibility';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      'local-data/**',
      'playwright-report/**',
      'test-results/**',
      // The mockups are plain pages for the browser, not code of the app.
      'docs/mockups/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  ...vue.configs['flat/recommended'],
  ...vueA11y.configs['flat/recommended'],
  unicorn.configs.recommended,
  regexp.configs['flat/recommended'],
  promise.configs['flat/recommended'],
  security.configs.recommended,
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.vue'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      complexity: ['error', 10],
      'unicorn/prevent-abbreviations': 'off',
      'unicorn/filename-case': ['error', { cases: { kebabCase: true, pascalCase: true } }],
      // Many false positives with typed arrays and index access; TypeScript already checks the types.
      'security/detect-object-injection': 'off',
      'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }],
      'unicorn/no-null': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^_', argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      // Early returns create unreachable guard branches that needlessly burden the 100 % coverage.
      'unicorn/prefer-early-return': 'off',
      // Purely stylistic rules that tend to get in the way.
      'unicorn/prefer-continue': 'off',
      'unicorn/prefer-ternary': 'off',
      'unicorn/consistent-boolean-name': 'off',
      'unicorn/name-replacements': 'off',
      'unicorn/numeric-separators-style': 'off',
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'import-x/no-cycle': 'error',
      'import-x/no-duplicates': 'error',
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
        },
      ],
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    rules: {
      // The top level of <script setup> runs once per component instance, not once per module: a
      // plain `let` there is the honest choice for state that nothing renders or watches.
      'unicorn/no-top-level-assignment-in-function': 'off',
    },
  },
  {
    // User-visible texts live in src/lang/ and are used through t(): no bare text in templates, and
    // no German in the string literals of the code (messages for developers are English).
    files: ['src/**/*.{ts,vue}'],
    ignores: ['src/**/*.test.ts', 'src/test-support/**'],
    rules: {
      'vue/no-bare-strings-in-template': [
        'error',
        {
          allowlist: [
            // Punctuation and symbols such as ×, ✕ and ·, file extensions, the host of a link and
            // the "i" of an info icon.
            String.raw`/^[\p{P}\p{S}]+$/u`,
            String.raw`/^\.\w+$/`,
            String.raw`/^[\w-]+(\.[\w-]+)+$/`,
            'i',
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/[äöüÄÖÜß]/]',
          message: 'User-visible texts belong in src/lang/ and are used through t().',
        },
        {
          selector: 'TemplateElement[value.raw=/[äöüÄÖÜß]/]',
          message: 'User-visible texts belong in src/lang/ and are used through t().',
        },
        {
          // Outside a function the text would be fixed once and not follow a language switch.
          selector: 'CallExpression[callee.name="t"]:not(:function CallExpression)',
          message:
            'Translate inside a function or computed, so that the text follows the language.',
        },
      ],
    },
  },
  {
    // Architecture rule: the storage must not import anything from the UI. Every folder with pure
    // logic of the app gets a zone of its own here.
    files: ['src/storage/**/*.ts'],
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        { zones: [{ target: './src/storage', from: './src/ui' }] },
      ],
    },
  },
  {
    // Architecture rule: the level logic knows neither Vue nor the browser. It imports nothing from
    // the components, the texts, the appearance or the storage.
    files: ['src/level/**/*.ts'],
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            { target: './src/level', from: './src/ui' },
            { target: './src/level', from: './src/lang' },
            { target: './src/level', from: './src/theme' },
            { target: './src/level', from: './src/storage' },
          ],
        },
      ],
    },
  },
  {
    // Architecture rule: the microphone (adapter of the browser and store) serves the components and
    // imports none of them.
    files: ['src/microphone/**/*.ts'],
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/microphone',
              from: './src/ui',
              // Keeping a choice in the browser is no component; it only lives with them.
              except: ['./stored-preference.ts'],
            },
          ],
        },
      ],
    },
  },
  {
    ...vitest.configs.recommended,
    files: ['**/*.test.ts'],
    rules: {
      ...vitest.configs.recommended.rules,
      // Helpers that assert are named here, so that a test using only them counts as asserting.
      'vitest/expect-expect': ['error', { assertFunctionNames: ['expect', 'rejects'] }],
      // Nested calls and local helper functions are common in tests.
      'unicorn/max-nested-calls': 'off',
      'unicorn/consistent-function-scoping': 'off',
    },
  },
  {
    ...playwright.configs['flat/recommended'],
    files: ['e2e/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Page objects and scenarios are deliberately verbose and deeply nested.
      'unicorn/max-nested-calls': 'off',
      'unicorn/no-top-level-side-effects': 'off',
      'unicorn/prefer-module': 'off',
      'security/detect-non-literal-fs-filename': 'off',
      'playwright/expect-expect': 'error',
    },
  },
  {
    files: ['*.config.{js,ts}'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      'import-x/no-unresolved': 'off',
      'import-x/no-named-as-default': 'off',
      'import-x/no-named-as-default-member': 'off',
      'unicorn/prefer-module': 'off',
      'unicorn/no-top-level-side-effects': 'off',
    },
  },
  { files: ['**/*.js'], ...tseslint.configs.disableTypeChecked },
  prettier,
);
