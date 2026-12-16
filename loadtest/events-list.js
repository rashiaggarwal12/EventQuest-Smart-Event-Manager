// k6 load test for the event-listing API (GET /api/v1/events).
//
// Logs in once, then hammers the listing endpoint with a fixed number of
// virtual users. Run it twice - with Redis and without - to compare.
//
//   k6 run -e LABEL=redis    loadtest/events-list.js
//   k6 run -e LABEL=no-redis loadtest/events-list.js
//
// Env options (all optional):
//   BASE_URL  default http://localhost:8080
//   EMAIL     default agent@demo.com
//   PASSWORD  default Admin@123
//   VUS       default 100      concurrent virtual users
//   DURATION  default 30s
//   LABEL     default run      name of the results file in loadtest/results/

import http from 'k6/http';
import { check, fail } from 'k6';
import { Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const EMAIL = __ENV.EMAIL || 'agent@demo.com';
const PASSWORD = __ENV.PASSWORD || 'Admin@123';
const LABEL = __ENV.LABEL || 'run';

// Share of responses served from Redis (the handler marks them "(Cached)")
const cacheHits = new Rate('cache_hits');

export const options = {
  scenarios: {
    events_list: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 100),
      duration: __ENV.DURATION || '30s',
    },
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    http_req_failed: ['rate<0.01'], // fewer than 1% errors
  },
};

export function setup() {
  const res = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  const body = res.json() || {};
  const token = body.token || (body.data && body.data.token);
  if (res.status !== 200 || !token) {
    fail(`login failed (${res.status}): ${res.body}`);
  }
  return { token };
}

export default function (data) {
  const res = http.get(`${BASE_URL}/api/v1/events`, {
    headers: { Authorization: `Bearer ${data.token}` },
    tags: { name: 'GET /api/v1/events' },
  });
  check(res, { 'status is 200': (r) => r.status === 200 });
  cacheHits.add(res.status === 200 && res.body.includes('(Cached)'));
}

export function handleSummary(data) {
  // Always keep the raw data, even if the text summary below fails
  // (e.g. a k6 version with a different summary format).
  const out = { [`loadtest/results/${LABEL}.json`]: JSON.stringify(data, null, 2) };
  try {
    out[`loadtest/results/${LABEL}.txt`] = textSummary(data);
    out.stdout = '\n' + out[`loadtest/results/${LABEL}.txt`];
  } catch (e) {
    out.stdout = `\nCould not build text summary (${e}); raw data saved to loadtest/results/${LABEL}.json\n`;
  }
  return out;
}

function textSummary(data) {
  const m = data.metrics;
  const d = m.http_req_duration.values;
  const fmt = (v) => `${v.toFixed(2)} ms`;
  return [
    `EventQuest load test - ${LABEL}`,
    `date:        ${new Date().toISOString()}`,
    `endpoint:    GET ${BASE_URL}/api/v1/events`,
    `vus:         ${options.scenarios.events_list.vus}, duration ${options.scenarios.events_list.duration}`,
    `requests:    ${m.http_reqs.values.count}`,
    `throughput:  ${m.http_reqs.values.rate.toFixed(0)} req/s`,
    `latency:     avg ${fmt(d.avg)} | p50 ${fmt(d.med)} | p95 ${fmt(d['p(95)'])} | p99 ${fmt(d['p(99)'])}`,
    `errors:      ${(m.http_req_failed.values.rate * 100).toFixed(2)}%`,
    `cache hits:  ${(m.cache_hits.values.rate * 100).toFixed(1)}%`,
    '',
  ].join('\n');
}
