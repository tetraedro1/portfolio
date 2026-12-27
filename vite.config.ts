import { defineConfig } from 'vitest/config';
import { pagePlugin } from './build/page-plugin';

export default defineConfig({
  base: './',
  plugins: [pagePlugin()],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
