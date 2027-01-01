/** /bot: short address for places where links are typed by hand (TikTok comments, bio). Opens WhatsApp with the phrase that starts the bot demo in pm-crm (`TRY` in worker/src/wa/entry.ts): keep "לנסות את הבוט" in it. */
const TEXT = 'היי, אפשר לנסות את הבוט?';

export const onRequestGet = () =>
  new Response(null, {
    status: 302,
    headers: {
      Location: `https://wa.me/972552546445?text=${encodeURIComponent(TEXT)}`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
