#!/usr/bin/env node
/**
 * Submits core ProfitMedia URLs to IndexNow (Bing, Yandex, ChatGPT Search via Bing index).
 * Run after production deploy: node scripts/ping-indexnow.mjs
 */
const HOST = 'profitmedia.co.il';
const KEY = 'pm-indexnow-8f3c2a91b4e7d605a1f2c8e4b9073d52';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const urlList = [
  `https://${HOST}/`,
  `https://${HOST}/about/`,
  `https://${HOST}/blog/`,
  `https://${HOST}/whatsapp-bot/`,
  `https://${HOST}/ru/whatsapp-bot/`,
  `https://${HOST}/ru/`,
  `https://${HOST}/ru/about/`,
  `https://${HOST}/ru/blog/`,
  `https://${HOST}/blog/aran-cucine-case-study/`,
  `https://${HOST}/blog/pidbak-eihut-me-crm-le-meta/`,
  `https://${HOST}/blog/lama-cpl-namukh-lo-maspik/`,
];

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
});

console.log(`IndexNow status: ${res.status} ${res.statusText}`);
if (!res.ok) {
  console.error(await res.text());
  process.exit(1);
}
