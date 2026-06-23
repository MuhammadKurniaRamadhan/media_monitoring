// ============================================================
// HELPERS
// ============================================================
function extractArray(json) {
  const keys = Object.keys(json);
  return json[keys[0]] || [];
}

function timeAgo(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} hari lalu`;
  const months = Math.floor(days / 30);
  return `${months} bulan lalu`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { year:'numeric', month:'long', day:'numeric' });
}

function sentimentPill(s) {
  if (s === 'positive') return '<span class="pill pill-pos">Positive</span>';
  if (s === 'negative') return '<span class="pill pill-neg">Negative</span>';
  return '<span class="pill pill-neu">Neutral</span>';
}

function platformPill(p) {
  const isNews = ['online','printed','tv'].includes(p);
  return `<span class="pill ${isNews ? 'pill-news' : 'pill-sosmed'}">${isNews ? 'News' : 'Sosmed'}</span>`;
}

function alertPill(level) {
  if (level == null) return '<span class="pill pill-neu">0</span>';
  if (level < 30) return `<span class="pill pill-alert-safe">${level} - Aman</span>`;
  if (level < 50) return `<span class="pill pill-alert-warn">${level} - Waspada</span>`;
  if (level < 70) return `<span class="pill pill-alert-high">${level} - Siaga Tinggi</span>`;
  return `<span class="pill pill-alert-crit">${level} - Kritis</span>`;
}

function cleanLink(raw) {
  if (!raw) return '#';
  return raw.replace(/^\{|\}$/g, '');
}

function capitalize(s) {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ============================================================
// CHARTS
// ============================================================
function renderExposureChart(data) {
  const chart = echarts.init(document.getElementById('chartExposure'));
  const total = data.reduce((s, d) => s + d.total_ekspos, 0);
  document.getElementById('totalExposure').textContent = total.toLocaleString('id-ID') + ' total';

  const colors = ['#7c3aed', '#d97706', '#dc2626', '#2563eb'];
  chart.setOption({
    tooltip: { trigger:'item', formatter:'{b}: {c} ({d}%)', backgroundColor:'#1a2035', borderColor:'rgba(255,255,255,.1)', textStyle:{color:'#f1f5f9',fontSize:12} },
    legend: { bottom:0, textStyle:{color:'#94a3b8',fontSize:11}, itemWidth:12, itemHeight:12 },
    color: colors,
    series: [{
      type:'pie', radius:['42%','72%'], center:['50%','45%'],
      avoidLabelOverlap:true,
      itemStyle:{ borderRadius:6, borderColor:'#111827', borderWidth:2 },
      label:{ show:true, color:'#f1f5f9', fontSize:11, formatter:'{d}%' },
      labelLine:{ lineStyle:{color:'rgba(255,255,255,.2)'} },
      emphasis:{ label:{show:true, fontSize:14, fontWeight:'bold'},
        itemStyle:{ shadowBlur:20, shadowColor:'rgba(0,0,0,.4)' } },
      data: data.map((d,i) => ({ value:d.total_ekspos, name:d.topic_name, itemStyle:{color:colors[i]} }))
    }]
  });
  window.addEventListener('resize', () => chart.resize());
}

function renderSentimentChart(data) {
  const chart = echarts.init(document.getElementById('chartSentiment'));
  const topics = data.map(d => d.topic_name);

  function pct(arr, key) {
    return arr.map(d => {
      const t = d.positive + d.neutral + d.negative;
      return t ? +((d[key] / t) * 100).toFixed(1) : 0;
    });
  }

  chart.setOption({
    tooltip: { trigger:'axis', axisPointer:{type:'shadow'}, backgroundColor:'#1a2035',
      borderColor:'rgba(255,255,255,.1)', textStyle:{color:'#f1f5f9',fontSize:12},
      formatter: params => {
        let s = `<b>${params[0].axisValue}</b><br/>`;
        params.forEach(p => { s += `${p.marker} ${p.seriesName}: ${p.value}%<br/>`; });
        return s;
      }
    },
    legend: { bottom:0, textStyle:{color:'#94a3b8',fontSize:11}, itemWidth:12, itemHeight:12 },
    grid: { left:16, right:24, top:16, bottom:40, containLabel:true },
    xAxis: { type:'value', max:100, axisLabel:{color:'#64748b',fontSize:11,formatter:'{value}%'},
      splitLine:{lineStyle:{color:'rgba(255,255,255,.05)'}}, axisLine:{show:false} },
    yAxis: { type:'category', data:topics, axisLabel:{color:'#94a3b8',fontSize:11,width:160,overflow:'truncate'},
      axisLine:{show:false}, axisTick:{show:false} },
    series: [
      { name:'Positive', type:'bar', stack:'pct', data:pct(data,'positive'),
        itemStyle:{color:'#22c55e',borderRadius:[0,0,0,0]}, barWidth:28, emphasis:{focus:'series'} },
      { name:'Neutral', type:'bar', stack:'pct', data:pct(data,'neutral'),
        itemStyle:{color:'#64748b'}, emphasis:{focus:'series'} },
      { name:'Negative', type:'bar', stack:'pct', data:pct(data,'negative'),
        itemStyle:{color:'#ef4444',borderRadius:[0,4,4,0]}, emphasis:{focus:'series'} }
    ]
  });
  window.addEventListener('resize', () => chart.resize());
}

// ============================================================
// ISSUE CARDS
// ============================================================
function renderIssueCard(item, index, topicKey) {
  return `
    <div class="issue-card" data-topic="${topicKey}" data-index="${index}">
      <div class="issue-title">${item.main_issue || 'Untitled'}</div>
      <div class="issue-summary">${item.summary || ''}</div>
      <div class="issue-meta">
        ${platformPill(item.platform)}
        ${sentimentPill(item.sentiment)}
        ${alertPill(item.alert_level)}
        <span class="issue-date">${timeAgo(item.created_at)}</span>
      </div>
      <div class="issue-actions">
        <button class="action-btn" onclick="openModal('${topicKey}',${index})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          View Details
        </button>
        <a class="action-btn" href="${cleanLink(item.link)}" target="_blank" rel="noopener noreferrer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          View Source
        </a>
      </div>
    </div>`;
}

function renderTopicList(containerId, data, topicKey) {
  const el = document.getElementById(containerId);
  if (!data || !data.length) {
    el.innerHTML = '<p style="color:var(--t3);text-align:center;padding:24px;">Tidak ada data</p>';
    return;
  }
  const countNote = data.length >= 100
    ? 'Berita yang ditampilkan merupakan sample 100 berita terbaru'
    : `Berita yang ditampilkan merupakan ${data.length} berita terbaru`;
  el.innerHTML = data.map((item, i) => renderIssueCard(item, i, topicKey)).join('')
    + `<p style="color:var(--t3);font-size:12px;text-align:center;padding:8px;font-weight:500;">${countNote}</p>`;
}

// ============================================================
// MODAL
// ============================================================
const ALL_DATA = {};

function openModal(topicKey, index) {
  const item = ALL_DATA[topicKey][index];
  if (!item) return;

  const overlay = document.getElementById('modalOverlay');
  const box = document.getElementById('modalBox');

  box.innerHTML = `
    <div class="modal-header">
      <h3>${item.main_issue || 'Detail Isu'}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="modal-body">
      <div class="modal-info-row">
        <div class="modal-info-item">
          <span>📍 Lokasi:</span><span>${item.province_name || ''}, ${item.city_name || ''}</span>
        </div>
        <div class="modal-info-item">
          <span>📅 Tanggal:</span><span>${formatDate(item.created_at)}</span>
        </div>
        <div class="modal-info-item">
          <span>📡 Platform:</span><span>${capitalize(item.platform)}</span>
        </div>
        <div class="modal-info-item">
          <span>🏷️ Topik:</span><span>${item.topic_name || ''}</span>
        </div>
      </div>

      <div class="issue-meta" style="margin-bottom:16px;">
        ${sentimentPill(item.sentiment)}
        ${alertPill(item.alert_level)}
      </div>

      <div class="modal-section" style="margin-bottom:16px;">
        <h4>Summary</h4>
        <p>${item.summary || '-'}</p>
      </div>

      <div class="modal-row">
        <div class="modal-section">
          <h4>Penjelasan Alert Score</h4>
          <p>${item.alert_level_explanation || '-'}</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="modal-section">
            <h4>Skor Relevan</h4>
            <p style="font-size:24px;font-weight:700;color:var(--accent2);">${item.relevance_score ?? '-'}</p>
          </div>
          <div class="modal-section" style="flex:1;">
            <h4>Penjelasan Skor Relevan</h4>
            <p>${item.relevance_score_reasonings || '-'}</p>
          </div>
        </div>
      </div>

      <div class="modal-row" style="margin-top:12px;">
        <div class="modal-section"><h4>What</h4><p>${item.what || '-'}</p></div>
        <div class="modal-section"><h4>Who</h4><p>${item.who || '-'}</p></div>
      </div>
      <div class="modal-row">
        <div class="modal-section"><h4>Where</h4><p>${item.where || '-'}</p></div>
        <div class="modal-section"><h4>When</h4><p>${item.when || '-'}</p></div>
      </div>
      <div class="modal-row">
        <div class="modal-section"><h4>Why</h4><p>${item.why || '-'}</p></div>
        <div class="modal-section"><h4>How</h4><p>${item.how || '-'}</p></div>
      </div>

      ${item.link ? `<a class="action-btn" href="${cleanLink(item.link)}" target="_blank" rel="noopener noreferrer" style="margin-top:16px;justify-content:center;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        View Source
      </a>` : ''}
    </div>`;

  overlay.classList.add('active');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ============================================================
// DATA LOADING & INIT
// ============================================================
async function loadJSON(path) {
  const res = await fetch(path);
  const json = await res.json();
  return extractArray(json);
}

async function init() {
  try {
    const [eksposur, sentimen, bencana, kemendagri, satgas, presiden] = await Promise.all([
      loadJSON('data/data_sample_eksposur.json'),
      loadJSON('data/data_sample_sentimen.json'),
      loadJSON('data/data_sample_topik_penanganan_bencana_sumatera.json'),
      loadJSON('data/data_sample_topik_kemendagri.json'),
      loadJSON('data/data_sample_topik_satgas_bencana.json'),
      loadJSON('data/data_sample_topik_presiden_dalam_konteks_kebencanaan.json'),
    ]);

    // Store for modal access
    ALL_DATA.bencana = bencana;
    ALL_DATA.kemendagri = kemendagri;
    ALL_DATA.satgas = satgas;
    ALL_DATA.presiden = presiden;

    // Render charts
    renderExposureChart(eksposur);
    renderSentimentChart(sentimen);

    // Render topic lists
    renderTopicList('listBencana', bencana, 'bencana');
    renderTopicList('listKemendagri', kemendagri, 'kemendagri');
    renderTopicList('listSatgas', satgas, 'satgas');
    renderTopicList('listPresiden', presiden, 'presiden');

  } catch (err) {
    console.error('Failed to load data:', err);
    document.getElementById('dashboard').innerHTML = `
      <div style="text-align:center;padding:80px 24px;">
        <p style="font-size:48px;margin-bottom:16px;">⚠️</p>
        <h2 style="margin-bottom:8px;">Gagal Memuat Data</h2>
        <p style="color:var(--t2);font-size:14px;">Pastikan file JSON tersedia di folder data/. Jika membuka langsung, gunakan local server (Live Server / npx http-server).</p>
        <p style="color:var(--t3);font-size:12px;margin-top:12px;">${err.message}</p>
      </div>`;
  }
}

window.addEventListener('DOMContentLoaded', init);
