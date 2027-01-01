#!/usr/bin/env node
/**
 * Submits every ProfitMedia sitemap URL to IndexNow (Bing, Yandex, ChatGPT Search via Bing index).
 * Run after production deploy: node scripts/ping-indexnow.mjs
 */
const HOST = 'profitmedia.co.il';
const KEY = 'pm-indexnow-8f3c2a91b4e7d605a1f2c8e4b9073d52';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

// Every indexable page comes from the live sitemap, so a new article is never forgotten.
const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
if (urlList.length < 20) throw new Error(`Sitemap looks wrong: ${urlList.length} URLs`);
console.log(`Submitting ${urlList.length} URLs`);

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
