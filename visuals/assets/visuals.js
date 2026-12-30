/* Finance Atlas · shared helpers + global search */
(function (global) {
  const PRIMARY = [
    ['index.html', '门户'],
    ['compound-interest.html', '复利定投'],
    ['risk-return.html', '风险收益'],
    ['valuation.html', '估值分位'],
    ['china-market-map.html', '中国体系'],
    ['behavioral-biases.html', '行为实验'],
    ['kelly-position.html', '凯利回撤'],
    ['quant-backtest.html', '回测沙盒']
  ];
  const ALL = [
    ['门户', 'index.html', '可视化实验室'],
    ['基础', 'compound-interest.html', '复利与定投模拟器'],
    ['基础', 'risk-return.html', '风险—收益光谱'],
    ['基础', 'valuation.html', '估值分位可视化'],
    ['基础', 'market-cycle.html', '市场周期与情绪曲线'],
    ['市场', 'china-market-map.html', '中国金融体系与市场结构'],
    ['心理', 'behavioral-biases.html', '行为金融实验室'],
    ['风控', 'kelly-position.html', '凯利公式与回撤模拟'],
    ['量化', 'quant-backtest.html', '均线策略回测沙盒'],
    ['定价', 'efficient-frontier.html', 'Markowitz 有效前沿'],
    ['统计', 'factor-validation.html', '因子验证与多重检验'],
    ['统计', 'bayesian-update.html', '贝叶斯更新与收缩估计'],
    ['统计', 'stats-map.html', '选股统计方法地图'],
    ['微观', 'orderbook-depth.html', '订单簿与冲击成本'],
    ['固收', 'yield-curve.html', '收益率曲线与久期凸性'],
    ['归因', 'attribution.html', '绩效归因分解'],
    ['速查', 'glossary.html', '术语与俗语速查表'],
    ['测验', 'quiz.html', '金融通识自测题库']
  ];

  function initShell(active) {
    const saved = localStorage.getItem('fa-theme');
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    const cur = document.querySelector('meta[name="fa-page"]');
    const page = active || (cur && cur.content) || 'index.html';
    const bar = document.getElementById('topbar');
    if (bar) {
      const links = PRIMARY.map(([f, label]) =>
        `<a href="${f}" class="${f === page ? 'active' : ''}">${label}</a>`).join('');
      bar.innerHTML = `<div class="topbar-inner">
        <a class="brand" href="index.html">
          <span class="brand-mark">金</span>
          <span>金融通识图谱<small>FINANCE ATLAS · VISUAL LAB</small></span>
        </a>
        <nav class="nav-links" aria-label="可视化导航">${links}</nav>
        <div style="position:relative;margin-left:auto">
          <input id="fa-search" type="text" placeholder="搜索全站… (/)" aria-label="全站搜索"
                 style="width:180px;padding:5px 10px;font-size:12.5px" autocomplete="off">
          <div id="fa-results" style="display:none;position:absolute;right:0;top:calc(100% + 6px);width:340px;max-height:420px;overflow:auto;z-index:50;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);padding:6px"></div>
        </div>
        <button class="theme-btn" id="theme-toggle" title="切换明暗主题" aria-label="切换明暗主题">◐</button>
      </div>`;
      document.getElementById('theme-toggle').addEventListener('click', () => {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
          (!document.documentElement.getAttribute('data-theme') &&
            matchMedia('(prefers-color-scheme: dark)').matches);
        const next = dark ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('fa-theme', next);
      });
      initSearch();
    }
  }

  function initSearch() {
    const input = document.getElementById('fa-search');
    const box = document.getElementById('fa-results');
    if (!input || !box) return;
    function showResults() {
      const q = input.value.trim().toLowerCase();
      if (!q) { box.style.display = 'none'; return; }
      const idx = global.FA_SEARCH_INDEX || [];
      const hits = idx.filter(x => (x.t + ' ' + x.k + ' ' + x.u).toLowerCase().includes(q)).slice(0, 12);
      box.innerHTML = hits.length
        ? hits.map(x => `<a href="${x.u}" style="display:block;padding:7px 10px;border-radius:8px;color:var(--ink)">
            <div style="font-size:13px;font-weight:600">${x.t}</div>
            <div style="font-size:11px;color:var(--ink-3)">${x.c} · ${x.u}</div></a>`).join('')
        : '<div style="padding:10px;color:var(--ink-3);font-size:12.5px">没有匹配结果</div>';
      box.style.display = 'block';
    }
    input.addEventListener('input', showResults);
    input.addEventListener('focus', showResults);
    document.addEventListener('click', e => {
      if (!e.target.closest('#fa-search') && !e.target.closest('#fa-results')) box.style.display = 'none';
    });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== input && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault(); input.focus();
      }
      if (e.key === 'Escape') { box.style.display = 'none'; input.blur(); }
    });
    if (!global.FA_SEARCH_INDEX) {
      const s = document.createElement('script');
      s.src = 'assets/search-index.js';
      s.onload = () => { if (document.activeElement === input) showResults(); };
      document.head.appendChild(s);
    }
  }

  const fmt = {
    pct: (v, d = 1) => (v >= 0 ? '+' : '') + (v * 100).toFixed(d) + '%',
    pct0: (v) => (v * 100).toFixed(1) + '%',
    money: (v) => '¥' + Math.round(v).toLocaleString('zh-CN'),
    num: (v, d = 2) => Number(v).toFixed(d)
  };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  /** Simple line/area chart into an <svg class="chart"> */
  function drawLines(svg, series, opts = {}) {
    const W = opts.width || 880, H = opts.height || 320;
    const m = opts.margin || { top: 16, right: 16, bottom: 32, left: 54 };
    const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
    const all = series.flatMap(s => s.data);
    let lo = opts.min !== undefined ? opts.min : Math.min(...all, 0);
    let hi = opts.max !== undefined ? opts.max : Math.max(...all, 1);
    if (hi === lo) hi = lo + 1;
    const pad = (hi - lo) * 0.06;
    if (opts.min === undefined) lo -= pad;
    if (opts.max === undefined) hi += pad;
    const n = Math.max(...series.map(s => s.data.length), 2);
    const X = i => m.left + (i / (n - 1)) * iw;
    const Y = v => m.top + ih - (v - lo) / (hi - lo) * ih;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';

    for (let k = 0; k <= 4; k++) {
      const v = lo + (hi - lo) * k / 4, y = Y(v);
      svg.appendChild(svgEl('line', { x1: m.left, x2: W - m.right, y1: y, y2: y, class: 'gridline' }));
      const t = svgEl('text', { x: m.left - 8, y: y + 4, 'text-anchor': 'end', class: 'axis-text' });
      t.textContent = opts.yFormat ? opts.yFormat(v) : (opts.yUnit === '%' ? (v * 100).toFixed(0) + '%' : Math.round(v).toLocaleString('zh-CN'));
      svg.appendChild(t);
    }
    if (opts.xLabels) {
      opts.xLabels.forEach(([i, label]) => {
        const t = svgEl('text', { x: X(i), y: H - 8, 'text-anchor': i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle'), class: 'axis-text' });
        t.textContent = label;
        svg.appendChild(t);
      });
    }
    series.forEach(s => {
      const pts = s.data.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
      if (s.fill) {
        const base = Y(Math.max(lo, 0));
        svg.appendChild(svgEl('polygon', {
          points: `${X(0)},${base} ${pts} ${X(s.data.length - 1)},${base}`,
          fill: s.color, opacity: s.fillOpacity || 0.12
        }));
      }
      svg.appendChild(svgEl('polyline', {
        points: pts, fill: 'none', stroke: s.color,
        'stroke-width': s.width || 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
        'stroke-dasharray': s.dash || ''
      }));
      if (s.marker !== false && s.data.length <= 40) {
        s.data.forEach((v, i) => svg.appendChild(svgEl('circle', { cx: X(i), cy: Y(v), r: 2.5, fill: s.color })));
      }
    });
    return { X, Y, lo, hi, n };
  }

  function maxDrawdown(equity) {
    let peak = equity[0] ?? 1, mdd = 0;
    for (const v of equity) { peak = Math.max(peak, v); mdd = Math.min(mdd, v / peak - 1); }
    return mdd;
  }

  /* Deterministic PRNG for reproducible synthetic teaching data */
  function mulberry32(seed) {
    return function () {
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    return Math.sqrt(-2 * Math.log(Math.max(rng(), 1e-9))) * Math.cos(2 * Math.PI * rng());
  }

  global.FA = { initShell, fmt, svgEl, drawLines, maxDrawdown, mulberry32, gaussian, ALL, PRIMARY };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initShell());
  else initShell();
})(window);
