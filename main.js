// ── REX Trade v2 — AI-Powered Main JS ──

// ── Hamburger ──
const hamburger = document.querySelector('.hamburger');
const mobileMenu = document.querySelector('.mobile-menu');
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });
  document.querySelectorAll('.mobile-link').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
    });
  });
}

// ── Active nav on scroll ──
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link[data-section]');
window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(sec => { if (window.scrollY >= sec.offsetTop - 120) current = sec.id; });
  navLinks.forEach(link => link.classList.toggle('active', link.dataset.section === current));
});

// ── Static market price data (real AI fills the rest) ──
const mktPrices = {
  forex: {
    metrics: [
      { l: 'EUR/USD', v: '1.0842', c: '+0.18%', up: true },
      { l: 'GBP/USD', v: '1.2731', c: '-0.07%', up: false },
      { l: 'USD/JPY', v: '154.32', c: '+0.22%', up: true },
    ],
    trend: [1.071, 1.073, 1.076, 1.074, 1.079, 1.082, 1.080, 1.083, 1.084, 1.082, 1.085, 1.084],
    news: [
      { h: 'Fed holds rates steady, dollar softens across majors', t: '2h ago' },
      { h: 'ECB signals confidence in euro zone recovery', t: '4h ago' },
      { h: 'UK CPI data due Friday — GBP pairs on watch', t: '6h ago' },
    ],
  },
  crypto: {
    metrics: [
      { l: 'BTC/USD', v: '$97,420', c: '+2.41%', up: true },
      { l: 'ETH/USD', v: '$3,218', c: '+1.87%', up: true },
      { l: 'SOL/USD', v: '$172.4', c: '-0.93%', up: false },
    ],
    trend: [88000, 91000, 94000, 92000, 95000, 97000, 96000, 98000, 97500, 98200, 97800, 97420],
    news: [
      { h: 'BlackRock BTC ETF records third highest single-day inflow', t: '1h ago' },
      { h: 'Ethereum staking yields rise as network activity surges', t: '3h ago' },
      { h: 'Solana faces short-term resistance at the $175 zone', t: '5h ago' },
    ],
  },
  stocks: {
    metrics: [
      { l: 'S&P 500', v: '5,842', c: '+0.54%', up: true },
      { l: 'NASDAQ', v: '18,904', c: '+0.71%', up: true },
      { l: 'NVDA', v: '$924.3', c: '-1.12%', up: false },
    ],
    trend: [5700, 5720, 5740, 5730, 5760, 5790, 5780, 5810, 5820, 5815, 5830, 5842],
    news: [
      { h: 'Apple beats earnings estimates, guides higher next quarter', t: '30m ago' },
      { h: 'Tesla misses delivery numbers, stock slides after-hours', t: '2h ago' },
      { h: 'Fed minutes reveal cautious tone on rate cuts timeline', t: '5h ago' },
    ],
  },
};

// ── State ──
let trendChart = null;
let currentMkt = 'forex';
let aiCache = {}; // cache AI responses per market to save API calls

// ── Skeleton loader helper ──
function skeleton(lines = 3) {
  return Array(lines).fill(0).map(() => `
    <div style="height:14px; background:rgba(255,255,255,0.05); border-radius:4px; margin-bottom:10px; animation:shimmer 1.4s infinite;">
    </div>`).join('');
}

// ── Render static prices ──
function renderPrices(key) {
  const d = mktPrices[key];
  const metricsEl = document.getElementById('dash-metrics');
  if (!metricsEl) return;

  // Build metrics with AI score placeholder
  const metricsHTML = [
    ...d.metrics.map(m => `
      <div class="dash-metric">
        <div class="dm-label">${m.l}</div>
        <div class="dm-val">${m.v}</div>
        <div class="dm-chg ${m.up ? 'up' : 'dn'}">${m.up ? '▲' : '▼'} ${m.c}</div>
      </div>`),
    `<div class="dash-metric" id="ai-score-card">
      <div class="dm-label">AI Score</div>
      <div class="dm-val" id="ai-score-val" style="font-size:15px;color:var(--white-dimmer);">—</div>
      <div class="dm-chg" id="ai-score-bias" style="color:var(--white-dimmer);">Loading...</div>
    </div>`
  ].join('');
  metricsEl.innerHTML = metricsHTML;
}

// ── Render news (static headlines, AI sentiment labels) ──
function renderNews(key) {
  const newsEl = document.getElementById('dash-news');
  if (!newsEl) return;
  const news = mktPrices[key].news;
  newsEl.innerHTML = news.map((n, i) => `
    <div class="news-item-card">
      <div class="nic-headline">${n.h}</div>
      <div class="nic-meta">
        <span>${n.t}</span>
        <span class="badge badge-neutral news-sentiment-${i}" style="font-size:10px;padding:2px 8px;">Analyzing...</span>
      </div>
    </div>`).join('');
}

// ── Render trend chart ──
function renderChart(trend) {
  const canvas = document.getElementById('trend-chart');
  if (!canvas) return;
  if (trendChart) trendChart.destroy();
  const ctx = canvas.getContext('2d');
  trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: trend.map((_, i) => `${i + 1}h`),
      datasets: [{
        data: trend,
        borderColor: '#c9a84c',
        backgroundColor: 'rgba(201,168,76,0.06)',
        borderWidth: 2,
        pointRadius: 0,
        fill: true,
        tension: 0.4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a1a1a', borderColor: '#c9a84c', borderWidth: 0.5,
          titleColor: '#f5f2ec', bodyColor: '#c9a84c',
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#555', font: { size: 10 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#555', font: { size: 10 }, maxTicksLimit: 5 } },
      },
    },
  });
}

// ── Show loading skeletons ──
function showSkeletons() {
  const sigsEl = document.getElementById('dash-signals');
  const sentEl = document.getElementById('dash-sentiment');
  const insightEl = document.getElementById('dash-insight');
  if (sigsEl) sigsEl.innerHTML = skeleton(3);
  if (sentEl) sentEl.innerHTML = skeleton(3);
  if (insightEl) insightEl.textContent = 'REX AI is analyzing the market...';
}

// ── Fetch AI signals ──
async function fetchSignals(market) {
  const sigsEl = document.getElementById('dash-signals');
  if (!sigsEl) return;

  try {
    const res = await fetch('/.netlify/functions/ai-signals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ market }),
    });
    const data = await res.json();
    if (!data.signals) throw new Error('No signals');

    const cls = { BUY: 'sig-buy', SELL: 'sig-sell', HOLD: 'sig-hold' };
    sigsEl.innerHTML = data.signals.map(s => `
      <div class="sig-row">
        <span class="sig-name">${s.pair}</span>
        <span class="sig-pill ${cls[s.direction] || 'sig-hold'}">${s.direction}</span>
        <span class="sig-conf">${s.confidence}% conf.</span>
      </div>
      <div style="font-size:11px; color:var(--white-dimmer); padding:2px 0 8px; border-bottom:0.5px solid var(--border-dim);">${s.reason}</div>
    `).join('');
  } catch (err) {
    if (sigsEl) sigsEl.innerHTML = `<div style="font-size:12px;color:var(--white-dimmer);padding:8px 0;">Could not load signals. Check API key.</div>`;
  }
}

// ── Fetch AI insight + sentiment ──
async function fetchInsight(market) {
  const sentEl = document.getElementById('dash-sentiment');
  const insightEl = document.getElementById('dash-insight');
  const scoreEl = document.getElementById('ai-score-val');
  const biasEl = document.getElementById('ai-score-bias');

  try {
    const res = await fetch('/.netlify/functions/ai-insight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ market }),
    });
    const data = await res.json();
    if (!data.sentiment) throw new Error('No insight');

    // Sentiment bars
    const sentMap = [
      { l: 'Bullish', p: data.sentiment.bullish, t: 'bull-f' },
      { l: 'Bearish', p: data.sentiment.bearish, t: 'bear-f' },
      { l: 'Neutral', p: data.sentiment.neutral, t: 'neut-f' },
    ];
    if (sentEl) {
      sentEl.innerHTML = sentMap.map(s => `
        <div class="sent-bar-row">
          <div class="sent-label-row"><span>${s.l}</span><span>${s.p}%</span></div>
          <div class="sent-bg"><div class="sent-fill ${s.t}" style="width:${s.p}%"></div></div>
        </div>`).join('');
    }

    // Insight text
    if (insightEl) insightEl.textContent = data.insight;

    // AI Score card
    if (scoreEl) scoreEl.textContent = `${data.score} / 100`;
    if (biasEl) {
      const biasColor = data.bias.toLowerCase().includes('bull') ? 'var(--success)' : data.bias.toLowerCase().includes('bear') ? 'var(--danger)' : 'var(--gold)';
      biasEl.textContent = data.bias;
      biasEl.style.color = biasColor;
    }

    // News sentiment labels
    const newsLabels = [
      data.sentiment.bullish > 50 ? 'Bullish' : data.sentiment.bearish > 40 ? 'Bearish' : 'Neutral',
      data.sentiment.bullish > 60 ? 'Bullish' : 'Neutral',
      'Neutral',
    ];
    const badgeCls = ['badge-success', 'badge-success', 'badge-warning', 'badge-danger'];
    newsLabels.forEach((label, i) => {
      const el = document.querySelector(`.news-sentiment-${i}`);
      if (el) {
        const cls = label === 'Bullish' ? 'badge-success' : label === 'Bearish' ? 'badge-danger' : 'badge-warning';
        el.className = `badge ${cls} news-sentiment-${i}`;
        el.style.fontSize = '10px';
        el.style.padding = '2px 8px';
        el.textContent = label;
      }
    });

  } catch (err) {
    if (insightEl) insightEl.textContent = 'AI insight unavailable. Check your API key in Netlify environment variables.';
  }
}

// ── Fetch AI portfolio analysis ──
async function fetchPortfolioAnalysis() {
  const box = document.getElementById('ai-portfolio-analysis');
  const healthEl = document.getElementById('portfolio-health');
  const recsEl = document.getElementById('ai-recommendations');
  if (!box) return;

  box.innerHTML = '<div style="font-size:13px;color:var(--white-dimmer);">REX AI is analyzing your portfolio...</div>';

  try {
    const res = await fetch('/.netlify/functions/ai-portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!data.analysis) throw new Error('No analysis');

    box.innerHTML = data.analysis;

    if (healthEl) {
      const hColor = { Excellent: 'var(--success)', Good: 'var(--success)', Average: 'var(--gold)', Weak: 'var(--danger)', Critical: 'var(--danger)' };
      healthEl.textContent = data.health;
      healthEl.style.color = hColor[data.health] || 'var(--gold)';
    }

    if (recsEl && data.recommendations) {
      const actCls = { EXIT: 'sig-sell', HOLD: 'sig-hold', ADD: 'sig-buy' };
      recsEl.innerHTML = data.recommendations.map(r => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:0.5px solid var(--border-dim);">
          <span style="font-weight:500;font-size:13px;min-width:80px;">${r.asset}</span>
          <span class="sig-pill ${actCls[r.action] || 'sig-hold'}">${r.action}</span>
          <span style="font-size:12px;color:var(--white-dim);">${r.reason}</span>
        </div>`).join('');
    }
  } catch (err) {
    box.innerHTML = 'Portfolio analysis unavailable. Ensure your Anthropic API key is set in Netlify.';
  }
}

// ── Switch market ──
function switchMarket(key, btn) {
  currentMkt = key;
  document.querySelectorAll('.mkt-tab').forEach(t => t.classList.remove('on'));
  btn.classList.add('on');

  // Render static first (instant)
  renderPrices(key);
  renderNews(key);
  renderChart(mktPrices[key].trend);
  showSkeletons();

  // Then fetch AI (async)
  if (aiCache[key]) {
    applyCache(key);
  } else {
    Promise.all([fetchSignals(key), fetchInsight(key)]).then(() => {
      aiCache[key] = true;
    });
  }
}

function applyCache(key) {
  // Re-fetch since we don't store full responses in cache (keep it simple)
  fetchSignals(key);
  fetchInsight(key);
}

// ── Paywall ──
function openPaywall(plan) {
  const overlay = document.getElementById('paywall-overlay');
  if (!overlay) return;
  overlay.classList.add('open');
  if (plan) {
    document.querySelectorAll('.paywall-plan').forEach(p =>
      p.classList.toggle('selected', p.dataset.plan === plan));
  }
  document.body.style.overflow = 'hidden';
}

function closePaywall() {
  const overlay = document.getElementById('paywall-overlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

// ── Portfolio donut chart ──
function initPortfolioChart() {
  const portCanvas = document.getElementById('portfolio-chart');
  if (!portCanvas) return;
  new Chart(portCanvas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: ['Crypto', 'Stocks', 'Forex'],
      datasets: [{
        data: [52, 31, 17],
        backgroundColor: ['#c9a84c', '#1d9e75', '#4a90d9'],
        borderWidth: 0,
        hoverOffset: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#f5f2ec', font: { size: 12 }, padding: 16, boxWidth: 10, boxHeight: 10 } },
        tooltip: { backgroundColor: '#1a1a1a', borderColor: '#c9a84c', borderWidth: 0.5, titleColor: '#f5f2ec', bodyColor: '#c9a84c' },
      },
      cutout: '70%',
    },
  });
}

// ── Shimmer animation ──
const shimmerStyle = document.createElement('style');
shimmerStyle.textContent = `
  @keyframes shimmer {
    0% { opacity: 0.4; }
    50% { opacity: 0.8; }
    100% { opacity: 0.4; }
  }
`;
document.head.appendChild(shimmerStyle);

// ── Intersection observer for fade-up ──
function initAnimations() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.animate-up').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
}

// ── Paywall plan selection ──
function initPaywall() {
  document.querySelectorAll('.paywall-plan').forEach(plan => {
    plan.addEventListener('click', () => {
      document.querySelectorAll('.paywall-plan').forEach(p => p.classList.remove('selected'));
      plan.classList.add('selected');
    });
  });
  const overlay = document.getElementById('paywall-overlay');
  if (overlay) overlay.addEventListener('click', e => { if (e.target === overlay) closePaywall(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePaywall(); });
}

// ── Init on load ──
document.addEventListener('DOMContentLoaded', () => {
  initAnimations();
  initPaywall();
  initPortfolioChart();

  // Init dashboard
  if (document.getElementById('dash-metrics')) {
    renderPrices('forex');
    renderNews('forex');
    renderChart(mktPrices['forex'].trend);
    showSkeletons();
    fetchSignals('forex');
    fetchInsight('forex');
  }

  // Init portfolio AI analysis
  if (document.getElementById('ai-portfolio-analysis')) {
    fetchPortfolioAnalysis();
  }

  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
    });
  });
});
