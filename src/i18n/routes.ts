import type { Locale } from './config';

/** Cloudflare Pages serves folders with a trailing slash; a path without it is a 308 redirect. */
export const routePairs = {
  aranCucineArticle: {
    he: '/blog/aran-cucine-case-study/',
    ru: '/ru/blog/kejs-aran-cucine/',
  },
  home: { he: '/', ru: '/ru/' },
  about: { he: '/about/', ru: '/ru/about/' },
  blog: { he: '/blog/', ru: '/ru/blog/' },
  conversionArticle: {
    he: '/blog/shipur-yahas-hamara/',
    ru: '/ru/blog/povyshenie-konversii/',
  },
  digitalAgencyArticle: {
    he: '/blog/ekh-livkhor-sohnut-pirsum-digitali/',
    ru: '/ru/blog/kak-vybrat-digital-agentstvo/',
  },
  agencyPricingArticle: {
    he: '/blog/kamah-oleh-sohnut-pirsum-digitali/',
    ru: '/ru/blog/skolko-stoit-digital-agentstvo/',
  },
  agencyProposalArticle: {
    he: '/blog/hatzaat-mehir-ve-hozeh-sohnut/',
    ru: '/ru/blog/kommercheskoe-predlozhenie-i-dogovor/',
  },
  landingArticle: {
    he: '/blog/daf-nechita-mul-daf-habayit/',
    ru: '/ru/blog/lending-ili-glavnaya/',
  },
  paidCampaignsArticle: {
    he: '/blog/kampeinim-memumanim-madrich/',
    ru: '/ru/blog/kontekstnaya-reklama/',
  },
  cacVsCplArticle: {
    he: '/blog/lama-cpl-namukh-lo-maspik/',
    ru: '/ru/blog/pochemu-deshevyy-lid-ne-vygoda/',
  },
  metaCrmFeedbackArticle: {
    he: '/blog/pidbak-eihut-me-crm-le-meta/',
    ru: '/ru/blog/obratnaya-peredacha-kachestva-lidov-v-meta/',
  },
  whatsappBotPricingArticle: {
    he: '/blog/kama-ole-bot-whatsapp/',
    ru: '/ru/blog/skolko-stoit-whatsapp-bot/',
  },
  whatsappBot: { he: '/whatsapp-bot/', ru: '/ru/whatsapp-bot/' },
  thankYou: { he: '/thank-you/', ru: '/ru/thank-you/' },
  privacy: { he: '/prat/', ru: '/ru/prat/' },
  accessibility: { he: '/hatzara/', ru: '/ru/hatzara/' },
  notFound: { he: '/404', ru: '/ru/404' },
} as const;

export type RouteId = keyof typeof routePairs;

export function getLocalizedPath(routeId: RouteId, locale: Locale): string {
  return routePairs[routeId][locale];
}

export function findRouteId(pathname: string): RouteId | undefined {
  const normalized = pathname !== '/' ? pathname.replace(/\/$/, '') : '/';
  return (Object.keys(routePairs) as RouteId[]).find((id) =>
    Object.values(routePairs[id]).some((path) =>
      (path !== '/' ? path.replace(/\/$/, '') : '/') === normalized
    )
  );
}
