// The front page: the small mailing with plus and minus.
import { money } from './charts.js';
import { change, follow, settings, size, total } from './mailing.js';

const $ = (id) => document.getElementById(id);

const step = (by) => change({ send: Math.max(0, Math.min(size, Math.round((settings.send + by) / 50) * 50)) });
$('less').addEventListener('click', () => step(-50));
$('more').addEventListener('click', () => step(50));
follow(() => {
  const profit = Math.round(total());
  $('mine-send').textContent = settings.send.toLocaleString('en-US');
  $('mine-profit').textContent = profit < 0 ? `${money(-profit, 0)} loss` : `${money(profit, 0)} profit`;
  $('less').disabled = !settings.send;
  $('more').disabled = settings.send >= size;
});
