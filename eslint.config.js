import neostandard from 'neostandard'
import { defineConfig } from 'eslint/config'

export default defineConfig([
  ...neostandard(),
  {
    files: ['html/**/*.js'],
    languageOptions: {
      globals: {
        document: 'readonly',
        window: 'readonly',
        localStorage: 'readonly',
        location: 'readonly'
      }
    }
  },
  {
    files: ['test/**/*.js'],
    languageOptions: {
      globals: {
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        vi: 'readonly'
      }
    }
  },
  {
    ignores: ['node_modules/**', 'coverage/**', 'docs/**', '.eslintrc.cjs']
  }
])
