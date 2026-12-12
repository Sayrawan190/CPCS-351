import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['dist/**', 'coverage/**', 'src/types/api.generated.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
];
