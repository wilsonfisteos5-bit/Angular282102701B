import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const appId = process.env.OPEN_EXCHANGE_RATES_APP_ID;
const cacheDurationMs = 5 * 60 * 1000;
let cachedRates;
let cacheExpiresAt = 0;

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

function isValidRatesResponse(value) {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const rates = value.rates;
  return (
    value.base === 'USD' &&
    typeof value.timestamp === 'number' &&
    Number.isFinite(value.timestamp) &&
    typeof rates === 'object' &&
    rates !== null &&
    typeof rates.IDR === 'number' &&
    rates.IDR > 0 &&
    Object.values(rates).every((rate) => typeof rate === 'number' && Number.isFinite(rate) && rate > 0)
  );
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? host}`);

  if (requestUrl.pathname !== '/api/exchange-rates') {
    sendJson(response, 404, { error: 'Endpoint tidak ditemukan.' });
    return;
  }

  if (request.method !== 'GET') {
    sendJson(response, 405, { error: 'Metode tidak diizinkan.' });
    return;
  }

  if (!appId) {
    sendJson(response, 503, { error: 'OPEN_EXCHANGE_RATES_APP_ID belum dikonfigurasi pada server.' });
    return;
  }

  if (cachedRates && Date.now() < cacheExpiresAt) {
    sendJson(response, 200, cachedRates);
    return;
  }

  try {
    const upstreamUrl = new URL('https://openexchangerates.org/api/latest.json');
    upstreamUrl.searchParams.set('app_id', appId);
    const upstreamResponse = await fetch(upstreamUrl, { signal: AbortSignal.timeout(10000) });

    if (!upstreamResponse.ok) {
      sendJson(response, 502, { error: `Penyedia kurs mengembalikan status ${upstreamResponse.status}.` });
      return;
    }

    const rates = await upstreamResponse.json();
    if (!isValidRatesResponse(rates)) {
      sendJson(response, 502, { error: 'Format data kurs dari penyedia tidak valid atau tidak menyertakan kurs IDR.' });
      return;
    }

    cachedRates = rates;
    cacheExpiresAt = Date.now() + cacheDurationMs;
    sendJson(response, 200, cachedRates);
  } catch {
    sendJson(response, 502, { error: 'Tidak dapat mengambil data kurs dari penyedia.' });
  }
});

server.listen(port, host, () => {
  console.log(`Exchange rates proxy listening on http://${host}:${port}`);
});
