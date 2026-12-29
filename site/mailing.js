// The visitor's next mailing: how many booklets go out, and what they should bring in. The same sums as the pipeline.
// The settings stay in this browser tab and are gone when it closes.

const START = { send: 1000, cost: 1.5, margin: 0.28, weeks: 7, trust: 0.95 };

function saved() {
  try {
    const old = JSON.parse(sessionStorage.getItem('mailing')) ?? {};
    return Object.fromEntries(Object.entries(old).filter(([k, v]) => k in START && Number.isFinite(v)));
  } catch { return {}; }
}

export const settings = { ...START, ...saved() };
const followers = [];
export const follow = (f) => { followers.push(f); f(); };

export function change(next) {
  Object.assign(settings, next);
  try { sessionStorage.setItem('mailing', JSON.stringify(settings)); } catch { /* private window: it works, but isn't kept */ }
  followers.forEach((f) => f());
}

const [households, results] = await Promise.all(['households.json', 'data.json'].map(async (f) => (await fetch(f)).json()));
export { households, results };
export const size = households.uplift.length;

export const order = (key) => key.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i);
export const bestFirst = order(households.uplift);

// what a booklet should make with each household
export function profits({ cost, margin, weeks, trust } = settings) {
  const { average, center } = results.model;
  return households.uplift.map((u) => (average + trust * (u - center)) * weeks * margin - cost);
}

export function total(profit = profits(), list = bestFirst, send = settings.send) {
  return list.slice(0, send).reduce((sum, i) => sum + profit[i], 0);
}
