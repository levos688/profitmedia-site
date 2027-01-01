import { fromCrm, type CrmEnv } from '../../lib/crm';

type Ctx = { request: Request; env: CrmEnv };

export const onRequestGet = ({ request, env }: Ctx) => fromCrm(env, `/api/public/booking${new URL(request.url).search}`);

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  const body = await request.text();
  if (body.length > 4000) return Response.json({ error: 'details' }, { status: 400 });
  return fromCrm(env, '/api/public/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
}
