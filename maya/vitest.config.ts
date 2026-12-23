import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react()],
  test: {
    root: path.resolve(__dirname),
    include: ['tests/unit/**/*.{test,spec}.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/out/**', '**/.next/**', '**/voice-backend/**', '**/admin-tools/**', '**/ios/**', '**/android/**', '**/playwright-report/**', '**/test-results/**'],
    environment: 'node',
    globals: true,
    testTimeout: 20000,
    hookTimeout: 20000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/components/**/*.tsx', 'src/app/api/**/*.ts', 'src/lib/**/*.ts'],
      exclude: ['node_modules/', 'src/components/ui/**/*.tsx'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80
      }
    },
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
