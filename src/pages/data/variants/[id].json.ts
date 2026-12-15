// Вопросы пробного варианта: /data/variants/{id}.json (уже в HTML с формулами).
import type { APIRoute } from 'astro';
import { variants } from '../../../lib/variants';
export function getStaticPaths() { return variants.map(v => ({ params: { id: v.id } })); }
export const GET: APIRoute = ({ params }) => {
  const v = variants.find(x => x.id === params.id)!;
  return new Response(JSON.stringify(v.questions), { headers: { 'Content-Type': 'application/json' } });
};
