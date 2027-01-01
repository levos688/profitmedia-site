// The booking page lives in the CRM. The site serves it under its own address, so visitors never see the CRM one.
export interface CrmEnv {
  PM_CRM_INTAKE_URL?: string;
}

export async function fromCrm(env: CrmEnv, path: string, init?: RequestInit): Promise<Response> {
  const url = env.PM_CRM_INTAKE_URL?.trim();
  if (!url) return new Response('Booking is not configured', { status: 503 });
  const res = await fetch(new URL(path, new URL(url).origin), init);
  return new Response(res.body, {
    status: res.status,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'X-Robots-Tag': 'noindex',
    },
  });
}
