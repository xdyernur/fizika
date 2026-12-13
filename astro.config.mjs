import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://xdyernur.github.io',
  base: '/fizika',
  trailingSlash: 'always',
  markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] },
});
