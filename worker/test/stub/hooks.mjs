// Для тестов в Node: 'cloudflare:workers' → заглушка; импорты без расширения ('./tgcore') → '.ts'.
export async function resolve(spec, ctx, next) {
  if (spec === 'cloudflare:workers') return { url: new URL('./cf.mjs', import.meta.url).href, shortCircuit: true };
  if (spec.startsWith('.') && !/\.[a-z]+$/.test(spec) && ctx.parentURL?.endsWith('.ts')) return next(spec + '.ts', ctx);
  return next(spec, ctx);
}
