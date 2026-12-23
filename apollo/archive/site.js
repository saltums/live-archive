(() => {
  "use strict";
  // SiX-DOG ARCHIVE(six-dog の docs/site.js)と同じ作り。投稿・反応の部品は持たない
  const view = document.getElementById("view");
  const DOW = ["日", "月", "火", "水", "木", "金", "土"];
  const DOW_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const BASE_FROM = "2014-01-01";   // この日から APOLLO BASE。それまでは APOLLO THEATER
  const venueOf = d => d < BASE_FROM ? "APOLLO THEATER" : "APOLLO BASE";
  const in3D = window.parent !== window;   // 3D の受付の本から開かれている
  const tell = m => window.parent.postMessage(m, location.origin);
  let rawList = [], links = {}, events = [], byDate = new Map(), artists = [], artistByName = new Map(), months = [], YEARS = [], rent = 0;
  const post = [];
  const after = fn => post.push(fn);

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (id, cls) => `<svg class="ic ${cls || ""}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const pad = n => String(n).padStart(2, "0");
  const dow = d => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay();
  const fmtYM = ym => `${ym.slice(0, 4)}年${+ym.slice(5, 7)}月`;
  const fmtD = d => `${d.slice(0, 4)}.${d.slice(5, 7)}.${d.slice(8, 10)}`;
  const title = ev => ev.t || (ev.p.length ? ev.p.slice(0, 3).join(" / ") + (ev.p.length > 3 ? " ほか" : "") : "(公演名なし)");

  // ---------- data ----------
  // data/events.json: d 日付 / t 公演名 / b 出演者 / s 出演者ごとのセットリスト / x 台帳になく投稿から足した夜
  function build() {
    const hall = e => /^\s*RENT\s*HALL\s*$/i.test(e.t) && !e.b.length;   // 貸し切り(公演ではない日)
    rent = rawList.filter(hall).length;
    events = rawList.filter(e => !hall(e)).map(e => ({ d: e.d, t: e.t || "", p: e.b, s: e.s || null, x: !!e.x })).sort((x, y) => x.d.localeCompare(y.d));
    byDate = new Map(); artistByName = new Map(); months = [];
    events.forEach(ev => byDate.set(ev.d, ev));
    const m = new Map();
    events.forEach(ev => ev.p.forEach(name => {
      if (!m.has(name)) m.set(name, { name, dates: [] });
      m.get(name).dates.push(ev.d);
    }));
    artists = [...m.values()].sort((x, y) => y.dates.length - x.dates.length || x.name.localeCompare(y.name, "ja"));
    // URLには名前を使う(データが増えても同じ出演者ページを指し続けるように)
    artists.forEach(a => { a.id = encodeURIComponent(a.name); artistByName.set(a.name, a); });
    YEARS = []; for (let y = +events[0].d.slice(0, 4); y <= +events[events.length - 1].d.slice(0, 4); y++) YEARS.push(y);
    const first = events[0].d.slice(0, 7), last = events[events.length - 1].d.slice(0, 7);
    let [y, mo] = first.split("-").map(Number);
    for (;;) {
      const k = `${y}-${pad(mo)}`;
      months.push(k);
      if (k === last) break;
      if (++mo > 12) { mo = 1; y++; }
    }
  }
  const countIn = ym => events.filter(e => e.d.startsWith(ym)).length;
  const setsOf = ev => ev.s ? ev.p.filter(n => ev.s[n]).concat(Object.keys(ev.s).filter(n => !ev.p.includes(n))) : [];
  const marks = d => { const n = setsOf(byDate.get(d)).length; return n ? `<span class="mk"><span>${ic("music", "s")}セットリスト ${n}組</span></span>` : ""; };
  function row(ev, full) {
    const w = dow(ev.d);
    const db = full
      ? `<span class="db full"><small class="num">${ev.d.slice(0, 4)}</small><b>${ev.d.slice(5, 7)}.${ev.d.slice(8, 10)}</b><small>${DOW[w]}</small></span>`
      : `<span class="db"><b>${+ev.d.slice(8, 10)}</b><small>${DOW[w]}</small></span>`;
    return `<a class="erow" href="#event-${ev.d}">${db}<span><span class="et">${esc(title(ev))}</span>${ev.p.length && (ev.t || ev.p.length > 3) ? `<span class="ep">${esc(ev.p.join(" / "))}</span>` : ""}${marks(ev.d)}</span>${ic("next", "s")}</a>`;
  }
  const sh = (jp, en, more) => `<div class="sh"><h2>${jp}</h2><span class="en">${en}</span>${more || ""}</div>`;

  // ---------- views ----------
  function vTop() {
    const byYear = new Map();
    events.forEach(e => byYear.set(+e.d.slice(0, 4), (byYear.get(+e.d.slice(0, 4)) || 0) + 1));
    const years = YEARS;
    const max = Math.max(...byYear.values());
    const now = new Date(), md = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    let today = events.filter(e => e.d.slice(5) === md), todayLabel = `${now.getMonth() + 1}月${now.getDate()}日`;
    for (let k = 1; !today.length && k <= 7; k++) {
      const t = new Date(now.getTime() + k * 864e5), md2 = `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
      today = events.filter(e => e.d.slice(5) === md2);
      todayLabel = `${t.getMonth() + 1}月${t.getDate()}日`;
    }
    return `
      <section class="sec">
        <p class="lead">名古屋・新栄のビルの地下にあったライブハウス、<br>APOLLO THEATER。のちの APOLLO BASE。</p>
        <p class="lead">2022年3月に閉店するまでの約22年間に、<br>ここで開かれた公演と、そこに立ったバンドの記録を、<br>当時の公式サイトや投稿から集めています。</p>
        <div class="stats">
          <div class="stat"><b class="num">${events.length.toLocaleString()}</b><span>公演</span></div>
          <div class="stat"><b class="num">${artists.length.toLocaleString()}</b><span>出演者(名義)</span></div>
          <div class="stat"><b class="num">22</b><span>年(2000.08–2022.03)</span></div>
        </div>
      </section>
      <section class="sec">
        ${sh("探す", "SEARCH")}
        <label class="search"><span class="sr" hidden>バンド名・公演名で探す</span>${ic("search")}<input id="q" type="search" placeholder="バンド名・公演名で探す(例:04 Limited Sazabys)" autocomplete="off" enterkeyhint="search"></label>
        <div class="qres" id="qres"></div>
      </section>
      <section class="sec">
        ${sh("年ごとの公演数", "YEARS", `<a class="more" href="#schedule">スケジュールへ ›</a>`)}
        <div class="years">${years.map(y => {
          const c = byYear.get(y) || 0;
          return `<a class="ycol" href="#schedule-${busiest(y)}" aria-label="${y}年 ${c}件"><span class="c num">${c}</span><span class="b" style="height:${Math.max(2, c / max * 140)}px"></span></a>`;
        }).join("")}</div>
        <div class="ylab">${years.map(y => `<span>${String(y).slice(2)}</span>`).join("")}</div>
        <p class="note" style="margin-top:8px">棒を押すと、その年でいちばん公演が多かった月を開きます。</p>
      </section>
      <section class="sec">
        ${sh(`この日のAPOLLO`, todayLabel)}
        <div class="rows">${today.length ? today.map(e => row(e, true)).join("") : `<p class="empty">近い日付の公演は記録にありません。</p>`}</div>
      </section>
      <section class="sec">
        ${sh("よく出ていた出演者", "REGULARS", `<a class="more" href="#artists">一覧 ›</a>`)}
        <div class="chips">${artists.slice(0, 12).map(a => `<a class="chip" href="#artist-${a.id}">${esc(a.name)}<small>${a.dates.length}回</small></a>`).join("")}</div>
      </section>`;
  }
  function busiest(y) {
    let best = `${y}-01`, n = -1;
    months.filter(m => m.startsWith(y)).forEach(m => { const c = countIn(m); if (c > n) { n = c; best = m; } });
    return best;
  }
  function bindSearch() {
    const q = document.getElementById("q"), out = document.getElementById("qres");
    if (!q) return;
    q.addEventListener("input", () => {
      const s = q.value.trim().toLowerCase();
      if (!s) { out.innerHTML = ""; return; }
      const as = artists.filter(a => a.name.toLowerCase().includes(s)).slice(0, 12);
      const es = events.filter(e => (e.t + " " + e.p.join(" ")).toLowerCase().includes(s));
      out.innerHTML = `
        ${as.length ? `<p class="qcount">出演者</p><div class="chips" style="margin-bottom:18px">${as.map(a => `<a class="chip" href="#artist-${a.id}">${esc(a.name)}<small>${a.dates.length}回</small></a>`).join("")}</div>` : ""}
        <p class="qcount">公演 ${es.length}件${es.length > 40 ? "(新しい順に40件まで表示)" : ""}</p>
        <div class="rows">${es.length ? es.slice(-40).reverse().map(e => row(e, true)).join("") : `<p class="empty">「${esc(q.value)}」に一致する公演は見つかりませんでした。</p>`}</div>`;
    });
  }

  function vSchedule(ym) {
    if (!ym || !months.includes(ym)) ym = lastYM || "2015-08";
    lastYM = ym;
    const i = months.indexOf(ym), prev = months[i - 1], next = months[i + 1];
    const [y, m] = ym.split("-").map(Number);
    const first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate();
    const list = events.filter(e => e.d.startsWith(ym));
    let cells = DOW.map(d => `<div class="dw">${d}</div>`).join("");
    for (let k = 0; k < first; k++) cells += `<div class="cc pad"></div>`;
    for (let d = 1; d <= days; d++) {
      const key = `${ym}-${pad(d)}`, ev = byDate.get(key);
      cells += ev
        ? `<a class="cc ev" href="#event-${key}" aria-label="${d}日 ${esc(title(ev))}"><span class="cd">${d}</span><span class="ct">${esc(title(ev))}</span></a>`
        : `<div class="cc"><span class="cd">${d}</span></div>`;
    }
    const opts = months.map(k => `<option value="${k}"${k === ym ? " selected" : ""}>${fmtYM(k)}(${countIn(k)})</option>`).join("");
    return `
      <div class="mhead">
        <a class="mnav" href="#schedule-${prev || ym}" aria-label="前の月"${prev ? "" : ' aria-disabled="true"'}>${ic("prev")}</a>
        <h1><small>${y}</small>${pad(m)}</h1>
        <a class="mnav" href="#schedule-${next || ym}" aria-label="次の月"${next ? "" : ' aria-disabled="true"'}>${ic("next")}</a>
        <select class="msel" id="msel" aria-label="年月を選ぶ">${opts}</select>
      </div>
      <div class="cal">${cells}</div>
      <section class="sec">
        ${sh(`この月の公演 ${list.length}件`, "LIST")}
        <div class="rows">${list.length ? list.map(e => row(e, false)).join("") : `<p class="empty">この月の公演は記録に残っていません。</p>`}</div>
      </section>`;
  }
  let lastYM = null;


  // 出典つきのセットリスト(出演者ごと)
  function setList(ev, n) {
    const s = ev.s[n];
    const from = [...new Set([s.u, ...(s.p || [])].filter(Boolean))].map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">出典${i + 1}</a>`).join(" ・ ");
    return `<details class="setl"><summary>${ic("music", "s")}<b>${esc(n)}</b><small>${(s.l || []).length}曲</small></summary>
      <ol>${(s.l || []).map(t => `<li>${esc(t)}</li>`).join("")}</ol>
      <p class="note">${s.n ? esc(s.n) + "<br>" : ""}${from}</p></details>`;
  }
  const shareUrl = d => "https://saltums.github.io/live-archive/apollo/s/?d=" + d;
  function shareText(ev) {
    const ps = ev.p.slice(0, 4).join("／") + (ev.p.length > 4 ? " ほか" : "");
    return `${fmtD(ev.d)} ${venueOf(ev.d)}${ev.t ? `「${ev.t.length > 30 ? ev.t.slice(0, 29) + "…" : ev.t}」` : ""}${ps ? "\n" + (ps.length > 70 ? ps.slice(0, 69) + "…" : ps) : ""}\n#APOLLOBASE\n${shareUrl(ev.d)}`;
  }
  function vEvent(d) {
    const ev = byDate.get(d);
    if (!ev) return vNoEvent(d);
    lastYM = d.slice(0, 7);
    const w = dow(d), idx = events.indexOf(ev), pv = events[idx - 1], nx = events[idx + 1], sets = setsOf(ev);
    after(() => {
      const b = document.getElementById("night");
      b && in3D && b.addEventListener("click", e => { e.preventDefault(); tell({ arc: "night", d }); });
      document.getElementById("copy").addEventListener("click", e => {
        const t = e.currentTarget.lastElementChild;
        navigator.clipboard.writeText(shareUrl(d)).then(() => { t.textContent = "コピーしました"; }, () => { t.textContent = shareUrl(d); });
      });
    });
    return `
      <a class="back" href="#schedule-${d.slice(0, 7)}">${ic("prev", "s")}${fmtYM(d.slice(0, 7))}のスケジュール</a>
      <div class="ehead">
        <div class="edate"><span class="num">${d.slice(0, 4)}</span><b class="num">${d.slice(5, 7)}.${d.slice(8, 10)}</b><span>${DOW_EN[w]}</span></div>
        <h1>${esc(title(ev))}</h1>
      </div>
      <div class="react">
        <a class="rbtn go" id="night" href="../#d-${d}" target="_top">${ic("cube")}<span>この夜の会場に入る</span></a>
        <a class="rbtn" href="https://x.com/intent/tweet?${esc(new URLSearchParams({ text: shareText(ev) }).toString())}" target="_blank" rel="noopener">${ic("chat")}<span>𝕏で共有</span></a>
        <a class="rbtn" href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl(d))}" target="_blank" rel="noopener">${ic("chat")}<span>LINEで共有</span></a>
        <button type="button" class="rbtn" id="copy">${ic("link")}<span>リンクをコピー</span></button>
      </div>
      ${ev.x ? `<p class="caution">この公演は、公演の台帳に無かったため、当時の投稿から補いました。公演名・出演者に抜けがあるかもしれません。</p>` : ""}
      <dl class="kv"><dt>VENUE</dt><dd>${venueOf(d)}</dd></dl>
      <section class="sec">
        ${sh(`出演 ${ev.p.length}組`, "LINE UP")}
        ${ev.p.length ? `<div class="lineup">${ev.p.map(n => { const a = artistByName.get(n); return `<a class="lchip" href="#artist-${a.id}"><span>${esc(n)}</span><small>APOLLO出演 ${a.dates.length}回</small>${ic("next", "s")}</a>`; }).join("")}</div>` : `<p class="empty">出演者の記録は残っていません。</p>`}
      </section>
      ${sets.length ? `<section class="sec">${sh("セットリスト", "SET LIST")}${sets.map(n => setList(ev, n)).join("")}</section>` : ""}
      <nav class="pn" aria-label="前後の公演">
        ${pv ? `<a href="#event-${pv.d}"><small>‹ PREV ${fmtD(pv.d)}</small><span>${esc(title(pv))}</span></a>` : "<span></span>"}
        ${nx ? `<a class="nx" href="#event-${nx.d}"><small>NEXT ${fmtD(nx.d)} ›</small><span>${esc(title(nx))}</span></a>` : "<span></span>"}
      </nav>`;
  }
  function vNoEvent(d) {
    if (isNaN(new Date(d).getTime())) return `<p class="empty">日付が正しくありません。</p>`;
    lastYM = d.slice(0, 7);
    return `
      <a class="back" href="#schedule-${d.slice(0, 7)}">${ic("prev", "s")}${fmtYM(d.slice(0, 7))}のスケジュール</a>
      <p class="empty">${fmtD(d)} の公演は記録に残っていません。</p>`;
  }


  const LINK_NAME = { site: "公式サイト", x: "X", instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok" };
  function vArtists() {
    const max = artists[0].dates.length;
    const rows = list => list.map(a => `<a class="arow" href="#artist-${a.id}"><span>${esc(a.name)}</span><span class="tr"><i style="width:${a.dates.length / max * 100}%"></i></span><b class="num">${a.dates.length}</b></a>`).join("");
    setTimeout(() => {
      const f = document.getElementById("af"), out = document.getElementById("alist");
      f && f.addEventListener("input", () => {
        const s = f.value.trim().toLowerCase();
        out.innerHTML = rows((s ? artists.filter(a => a.name.toLowerCase().includes(s)) : artists).slice(0, 60)) || `<p class="empty">見つかりませんでした。</p>`;
      });
    });
    return `
      <p class="note" style="margin:0 0 26px;font-size:.88rem">同じバンドの表記ゆれ(大文字小文字・空白など)は1つにまとめていないため、回数は名義ごとの数です。</p>
      <section class="sec">
        ${sh("出演回数の多い順", "ARTISTS")}
        <label class="search filter">${ic("search")}<input id="af" type="search" placeholder="出演者名でしぼりこむ" autocomplete="off"></label>
        <div class="rows" id="alist">${rows(artists.slice(0, 60))}</div>
      </section>`;
  }
  function vArtist(id) {
    const a = artistByName.get(id);
    if (!a) return `<p class="empty">出演者が見つかりませんでした。</p>`;
    const evs = a.dates.map(d => byDate.get(d));
    const co = new Map();
    evs.forEach(ev => ev.p.forEach(n => { if (n !== a.name) co.set(n, (co.get(n) || 0) + 1); }));
    const top = [...co.entries()].filter(([, c]) => c >= 2).sort((x, y) => y[1] - x[1]).slice(0, 10);
    const years = YEARS, own = links[a.name] || [];
    return `
      <a class="back" href="#artists">${ic("prev", "s")}出演者一覧</a>
      <div class="ahead"><h1>${esc(a.name)}</h1></div>
      <div class="astats">
        <div><b class="num">${a.dates.length}</b><span>APOLLO出演回数</span></div>
        <div><b class="num">${fmtD(a.dates[0])}</b><span>初めての出演</span></div>
        <div><b class="num">${fmtD(a.dates[a.dates.length - 1])}</b><span>最後の出演</span></div>
      </div>
      <section class="sec">
        ${sh("年ごとの出演", "TIMELINE")}
        <div class="ydots">${years.map(y => `<div title="${y}年">${"<i></i>".repeat(a.dates.filter(d => d.startsWith(y)).length)}</div>`).join("")}</div>
        <div class="ylab">${years.map(y => `<span>${String(y).slice(2)}</span>`).join("")}</div>
      </section>
      ${top.length ? `<section class="sec">${sh("よく一緒に出ていた相手", "SAME NIGHT", `<a class="more" href="#encounter-${a.id}">邂逅分析で見る ›</a>`)}<div class="chips">${top.map(([n, c]) => `<a class="chip" href="#artist-${artistByName.get(n).id}">${esc(n)}<small>${c}回</small></a>`).join("")}</div></section>` : ""}
      ${own.length ? `<section class="sec">${sh("公式リンク", "LINK")}<ul class="links">${own.map(([k, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">${ic("link")}<span>${LINK_NAME[k] || "リンク"}</span></a></li>`).join("")}</ul></section>` : ""}
      <section class="sec">${sh(`出演した公演 ${evs.length}件`, "SHOWS")}<div class="rows">${evs.slice().reverse().map(e => row(e, true)).join("")}</div></section>`;
  }

  // 見取り図: 3D の床(歩ける所)を 10cm 刻みで写したもの。30 = 1m
  const PLAN = {"hall": "M276 90h30v90h-30zM513 99h6v72h-6zM552 99h81v72h-81zM240 111h36v69h-36zM519 120h33v9h-33zM519 156h33v15h-33zM306 168h3v3h-3zM519 171h24v30h-24zM561 171h72v9h-72zM240 180h24v57h-24zM288 180h18v57h-18zM567 180h66v6h-66zM573 186h60v9h-60zM543 192h6v9h-6zM579 195h54v6h-54zM549 198h6v3h-6zM552 201h3v81h-3zM585 201h48v9h-48zM264 204h24v33h-24zM555 207h6v75h-6zM591 210h42v6h-42zM561 213h3v69h-3zM465 216h9v156h-9zM519 216h33v42h-33zM597 216h39v9h-39zM564 222h6v60h-6zM603 225h33v6h-33zM570 228h6v54h-6zM606 231h30v9h-30zM306 234h15v48h-15zM474 234h45v24h-45zM297 237h9v45h-9zM576 237h6v45h-6zM612 240h24v6h-24zM582 243h6v39h-6zM618 246h18v9h-18zM588 252h6v30h-6zM624 255h12v39h-12zM474 258h30v12h-30zM531 258h21v15h-21zM594 258h6v24h-6zM321 264h144v18h-144zM600 267h6v15h-6zM546 273h6v9h-6zM606 273h18v9h-18zM339 282h126v15h-126zM516 282h6v54h-6zM609 282h15v12h-15zM630 294h6v9h-6zM342 297h123v54h-123zM522 297h21v39h-21zM543 300h63v3h-63zM636 300h24v3h-24zM543 303h60v30h-60zM648 303h12v66h-12zM240 312h15v3h-15zM474 315h42v21h-42zM300 330h42v18h-42zM543 333h39v36h-39zM474 336h36v36h-36zM534 336h9v33h-9zM345 351h120v21h-120zM660 354h27v15h-27zM582 357h21v12h-21zM510 360h24v9h-24zM654 369h27v12h-27zM345 372h24v63h-24zM300 420h45v15h-45zM369 426h141v9h-141z", "stage": "M495 90h12v18h-12zM318 99h18v9h-18zM489 99h6v9h-6zM507 99h6v9h-6zM354 126h24v75h-24zM450 126h27v75h-27zM318 135h36v36h-36zM477 135h36v36h-36zM378 147h72v54h-72zM342 171h12v30h-12zM477 171h6v30h-6z", "room": "M195 30h30v33h-30zM240 57h105v21h-105zM387 57h42v21h-42zM471 57h36v21h-36zM195 63h12v174h-12zM345 69h42v9h-42zM429 69h42v9h-42zM282 78h18v12h-18zM495 78h12v12h-12zM207 114h18v42h-18zM159 141h6v60h-6zM120 156h39v45h-39zM207 156h3v81h-3zM165 168h30v33h-30zM210 168h30v69h-30zM168 201h27v36h-27zM153 213h15v45h-15zM105 216h48v33h-48zM168 237h3v24h-3zM120 249h33v9h-33zM159 258h9v3h-9zM228 312h12v21h-12zM60 315h168v27h-168zM240 315h21v33h-21zM261 327h33v21h-33zM294 330h6v18h-6zM228 333h3v9h-3zM237 333h3v9h-3zM60 342h156v6h-156zM60 348h33v102h-33zM654 381h27v81h-27zM105 387h15v63h-15zM531 390h21v27h-21zM681 390h63v6h-63zM681 396h33v66h-33zM198 417h24v15h-24zM531 417h6v48h-6zM222 420h78v12h-78zM573 429h81v12h-81zM297 432h3v3h-3zM573 441h12v21h-12zM648 441h6v21h-6zM537 456h36v6h-36zM537 462h21v3h-21zM678 462h21v3h-21z"};
  const SPOTS = [{"n": "扉の前", "x": 249, "y": 339, "note": "階段を降りた先の、赤いじゅうたんの前室"}, {"n": "受付", "x": 267, "y": 332, "note": "ホールの扉の手前、右手の窓口"}, {"n": "後方の段", "x": 390, "y": 345, "note": "一段高い木の床から、ステージ全体"}, {"n": "柱のあいだ", "x": 412, "y": 300, "note": "フロア中央、2本の柱のあいだ"}, {"n": "柵の前", "x": 412, "y": 270, "note": "最前"}, {"n": "ステージの上", "x": 395, "y": 182, "note": "出演者から見た客席"}, {"n": "下手の小部屋", "x": 210, "y": 144, "note": "ステージの下手の脇"}, {"n": "幕の裏", "x": 408, "y": 69, "note": "ステージの奥の幕の裏"}, {"n": "トイレの前", "x": 225, "y": 202, "note": "下手前"}, {"n": "PA・照明席", "x": 440, "y": 366, "note": "後方の中央"}, {"n": "カウンター", "x": 408, "y": 430, "note": "後方の長いカウンター"}, {"n": "楽屋", "x": 570, "y": 442, "note": "上手の奥の出演者控室"}, {"n": "物販", "x": 574, "y": 333, "note": "上手後方の段の上"}];
  function vVenue() {
    after(() => document.getElementById("enter3d").addEventListener("click", () => { if (in3D) tell({ arc: "close" }); else location.href = "../"; }));
    return `
      <div class="wip">${ic("cone")}<div><h2>3Dの会場について</h2><p>店内の3Dスキャンの寸法に合わせ、閉店間際(2019〜2022年)の写真・動画・来場者の記録をもとに組んだ3Dです。内装の細かい所は推測です。</p></div></div>
      <div class="enter">${ic("cube")}<p><b>ENTER APOLLO BASE</b>地上の赤い看板の下から階段を降りて、受付・ホール・ステージ・楽屋まで歩けます。スマホは左下のスティック、パソコンは W A S D で歩いて、画面をなぞって見回します。入ると、店内に薄く曲が流れます(音を出さずに入ることもできます)。楽屋には、選んだ夜の出演者がいます。</p><button type="button" id="enter3d">${ic("cube", "s")}中に入る</button><a class="sub" href="../old.html" target="_top">以前の3Dで歩く</a></div>
      <section class="sec">
        ${sh("会場の略図", "FLOOR MAP")}
        <div class="planbox"><svg class="plan" viewBox="70 40 710 430" role="img" aria-label="APOLLO BASEの見取り図。上がステージ、中央がホール、左が階段と受付、右下が楽屋">
          <path class="p-room" d="${PLAN.room}"/><path class="p-hall" d="${PLAN.hall}"/><path class="p-stage" d="${PLAN.stage}"/>
          ${SPOTS.map((s, i) => `<g class="stop"><circle cx="${s.x}" cy="${s.y}" r="10"/><text x="${s.x}" y="${s.y}">${i + 1}</text></g>`).join("")}
        </svg></div>
        <p class="note">3Dの中で歩ける床を、そのままの縮尺で写したものです。</p>
      </section>
      <section class="sec">
        ${sh("歩ける場所", "SPOTS")}
        <ol class="stops">${SPOTS.map(s => `<li><span>${esc(s.n)}<small>${esc(s.note)}</small></span></li>`).join("")}</ol>
      </section>`;
  }


  // ---------- 邂逅(かいこう)分析:選んだ出演者が、いつ出ていて、どの夜に同じステージに立ったか ----------
  let encSel = [];
  const ENC_MAX = 6;
  function coStars(name) {
    const co = new Map();
    artistByName.get(name).dates.forEach(d => byDate.get(d).p.forEach(n => { if (n !== name) co.set(n, (co.get(n) || 0) + 1); }));
    return [...co.entries()].sort((a, b) => b[1] - a[1]);
  }
  // 起点の出演者と、いちばん多く一緒に出ていた2組
  const encSeed = name => [name, ...coStars(name).slice(0, 2).map(x => x[0])];

  function vData(seedId) {
    if (seedId != null && artistByName.has(seedId)) encSel = encSeed(seedId);
    encSel = encSel.filter(n => artistByName.has(n));
    if (!encSel.length) encSel = encSeed(artists[0].name);
    const max = artists[0].dates.length;
    setTimeout(bindEnc);
    return `
      <section class="sec">
        ${sh("邂逅分析", "ENCOUNTERS")}
        <p class="note" style="margin:-6px 0 16px;font-size:.9rem">出演者を並べると、それぞれがいつAPOLLOに出ていて、どの夜に同じステージに立っていたかが分かります。点を押すとその公演へ。</p>
        <div class="encpick">
          <label class="search">${ic("search")}<input id="encq" type="search" placeholder="出演者を追加(最大${ENC_MAX}組)" autocomplete="off"></label>
          <div class="chips encsug" id="encsug"></div>
          <div class="chips" id="encsel"></div>
        </div>
        <div id="enc"></div>
      </section>
      <section class="sec">
        ${sh("出演回数 TOP10", "RANKING")}
        <div class="rows">${artists.slice(0, 10).map(a => `<a class="arow" href="#artist-${a.id}"><span>${esc(a.name)}</span><span class="tr"><i style="width:${a.dates.length / max * 100}%"></i></span><b class="num">${a.dates.length}</b></a>`).join("")}</div>
      </section>
      ${dataTrend()}
      <p class="note">記録は当時の公式サイトや投稿から集めたもので、抜けを含みます。数字は「残っている記録の中では」という目安です。</p>`;
  }
  // 年ごとの公演数と、その年に出ていた出演者(名義)の数
  function dataTrend() {
    const ys = new Map();
    events.forEach(e => {
      const y = +e.d.slice(0, 4), o = ys.get(y) || { n: 0, who: new Set(), fresh: 0 };
      o.n++; e.p.forEach(p => o.who.add(p)); ys.set(y, o);
    });
    artists.forEach(a => { const o = ys.get(+a.dates[0].slice(0, 4)); if (o) o.fresh++; });
    const list = [...ys.entries()].sort((a, b) => a[0] - b[0]);
    const max = Math.max(...list.map(([, o]) => o.n));
    return `<section class="sec">
        ${sh("年ごとの推移", "TREND")}
        <div class="trend" role="table" aria-label="年ごとの公演数・出演者数・初登場の数">
          <div class="tr-h" role="row"><span role="columnheader">年</span><span role="columnheader">公演数</span><span role="columnheader" class="num">出演者</span><span role="columnheader" class="num">初登場</span></div>
          ${list.map(([y, o]) => `<a class="tr-r" role="row" href="#schedule-${busiest(y)}"><span role="cell" class="en">${y}</span><span role="cell" class="tr-bar"><i style="width:${o.n / max * 100}%"></i><b class="num">${o.n}</b></span><span role="cell" class="num">${o.who.size}</span><span role="cell" class="num">${o.fresh}</span></a>`).join("")}
        </div>
        <p class="note">「初登場」は、その年に初めてAPOLLOの記録に出てくる出演者の数です。行を押すと、その年でいちばん公演が多かった月を開きます。</p>
      </section>`;
  }
  function bindEnc() {
    const q = document.getElementById("encq"), sug = document.getElementById("encsug");
    if (!q) return;
    renderEnc();
    q.addEventListener("input", () => {
      const s = q.value.trim().toLowerCase();
      sug.innerHTML = !s ? "" : artists.filter(a => a.name.toLowerCase().includes(s) && !encSel.includes(a.name)).slice(0, 8)
        .map(a => `<button type="button" class="chip" data-add="${esc(a.name)}">${ic("plus", "s")}${esc(a.name)}<small>${a.dates.length}回</small></button>`).join("");
    });
    if (bindEnc.done) return;
    bindEnc.done = true;
    view.addEventListener("click", e => {
      const q = document.getElementById("encq"), sug = document.getElementById("encsug");
      if (!q) return;
      const add = e.target.closest("[data-add]"), del = e.target.closest("[data-del]");
      if (add && encSel.length < ENC_MAX && !encSel.includes(add.dataset.add)) { encSel.push(add.dataset.add); q.value = ""; sug.innerHTML = ""; renderEnc(); }
      else if (add && encSel.length >= ENC_MAX) { sug.innerHTML = `<p class="note">並べられるのは${ENC_MAX}組までです。どれかを外してから追加してください。</p>`; }
      if (del) { encSel = encSel.filter(n => n !== del.dataset.del); renderEnc(); }
    });
  }
  function renderEnc() {
    const selEl = document.getElementById("encsel"), out = document.getElementById("enc");
    if (!out) return;
    selEl.innerHTML = encSel.map(n => `<span class="chip on">${esc(n)}<button type="button" data-del="${esc(n)}" aria-label="${esc(n)}を外す">${ic("x", "s")}</button></span>`).join("");
    if (!encSel.length) { out.innerHTML = `<p class="empty">出演者を追加すると、ここに並びます。</p>`; return; }
    const sets = encSel.map(n => new Set(artistByName.get(n).dates));
    // 2組以上がそろった夜
    const shared = new Map();
    sets.forEach((st, i) => st.forEach(d => { if (!shared.has(d)) shared.set(d, []); shared.get(d).push(i); }));
    const together = [...shared.entries()].filter(([, idx]) => idx.length >= 2).sort((a, b) => a[0].localeCompare(b[0]));
    // 時間軸(選んだ出演者の出演期間を年単位で)
    const all = [...shared.keys()].sort();
    const y0 = +all[0].slice(0, 4), y1 = +all[all.length - 1].slice(0, 4) + 1;
    const t = d => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getTime();
    const T0 = new Date(y0, 0, 1).getTime(), T1 = new Date(y1, 0, 1).getTime();
    const W = 900, L = 170, R = 20, top = 30, rowH = 40, H = top + encSel.length * rowH + 10;
    const X = d => L + (t(d) - T0) / (T1 - T0) * (W - L - R);
    const Y = i => top + i * rowH + rowH / 2;
    let svg = "";
    for (let y = y0; y <= y1; y++) {
      const x = L + (new Date(y, 0, 1).getTime() - T0) / (T1 - T0) * (W - L - R);
      svg += `<line class="gl" x1="${x}" y1="${top - 6}" x2="${x}" y2="${H - 6}"/>`;
      if (y < y1 && (y1 - y0 <= 14 || (y - y0) % 2 === 0)) svg += `<text class="yl" x="${x + 4}" y="${top - 12}">${y}</text>`;
    }
    together.forEach(([d, idx]) => { svg += `<line class="link" x1="${X(d)}" y1="${Y(Math.min(...idx))}" x2="${X(d)}" y2="${Y(Math.max(...idx))}"/>`; });
    encSel.forEach((n, i) => {
      const a = artistByName.get(n);
      svg += `<text class="nm" x="${L - 12}" y="${Y(i) + 4}">${esc(n.length > 13 ? n.slice(0, 12) + "…" : n)} <tspan class="ct">${a.dates.length}</tspan></text>`;
      svg += `<line class="lane" x1="${L}" y1="${Y(i)}" x2="${W - R}" y2="${Y(i)}"/>`;
      a.dates.forEach(d => {
        const ev = byDate.get(d), hit = shared.get(d).length >= 2;
        svg += `<a href="#event-${d}"><circle class="dot${hit ? " hit" : ""}" cx="${X(d)}" cy="${Y(i)}" r="${hit ? 6 : 5}"><title>${fmtD(d)} ${esc(title(ev))}</title></circle></a>`;
      });
    });
    // 組み合わせごとの回数
    const pairs = [];
    for (let i = 0; i < encSel.length; i++) for (let j = i + 1; j < encSel.length; j++) {
      let c = 0; sets[i].forEach(d => { if (sets[j].has(d)) c++; });
      if (c) pairs.push([encSel[i], encSel[j], c]);
    }
    pairs.sort((a, b) => b[2] - a[2]);
    // 選んだ出演者たちと、何組とも同じ夜に出ていた相手(次に並べる候補)
    const bridge = new Map();
    encSel.forEach((n, i) => artistByName.get(n).dates.forEach(d => byDate.get(d).p.forEach(o => {
      if (encSel.includes(o)) return;
      const b = bridge.get(o) || { who: new Set(), nights: new Set() };
      b.who.add(i); b.nights.add(d); bridge.set(o, b);
    })));
    const need = Math.min(2, encSel.length);
    const bridges = [...bridge.entries()].filter(([, b]) => b.who.size >= need)
      .sort((a, b) => b[1].who.size - a[1].who.size || b[1].nights.size - a[1].nights.size).slice(0, 8);
    out.innerHTML = `
      <p class="encsum">${encSel.length >= 2 ? `この${encSel.length}組のうち2組以上が同じ夜に出ていたのは <b class="num">${together.length}</b> 回。` : `${esc(encSel[0])}の出演は <b class="num">${artistByName.get(encSel[0]).dates.length}</b> 回。もう1組足すと、同じ夜が線でつながります。`}</p>
      <div class="encbox"><svg class="encsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="出演者ごとの出演日と、同じ夜に出ていた日のつながり">${svg}</svg></div>
      <p class="note">点がそれぞれの出演日、赤い点と縦線が「同じ夜に出ていた」日です。</p>
      ${pairs.length ? `<h3 class="enc-h">組み合わせごとの共演回数</h3><ul class="pairs">${pairs.map(([a, b, c]) => `<li><span>${esc(a)}</span><i>×</i><span>${esc(b)}</span><b class="num">${c}回</b></li>`).join("")}</ul>` : ""}
      ${together.length ? `<h3 class="enc-h">同じ夜 ${together.length}回</h3><div class="rows">${together.slice().reverse().slice(0, 30).map(([d]) => row(byDate.get(d), true)).join("")}</div>${together.length > 30 ? `<p class="note">ほか${together.length - 30}回</p>` : ""}` : ""}
      ${bridges.length ? `<h3 class="enc-h">この顔ぶれとつながっていた相手</h3><p class="note" style="margin:-4px 0 10px">${encSel.length >= 2 ? "並べた出演者のうち2組以上と同じ夜に出ていた相手です。" : "同じ夜に出ていた回数の多い相手です。"}押すと並べられます。</p><div class="chips">${bridges.map(([n, b]) => `<button type="button" class="chip" data-add="${esc(n)}">${ic("plus", "s")}${esc(n)}<small>${b.nights.size}夜</small></button>`).join("")}</div>` : ""}`;
  }
  function vHowto() {
    after(fillChangelog);
    return `
      <section class="sec howto">
        ${sh("使い方", "HOW TO")}
        <h3>見る</h3><p>SCHEDULEで年と月を選ぶと、その月の公演が並びます。公演を開くと出演者と、分かっている夜はセットリストを見られます。出演者名を押すと、そのバンドがAPOLLOに出たすべての日と、よく一緒に出ていた相手が分かります。</p>
        <h3>会場に入る</h3><p>公演ページの「この夜の会場に入る」を押すと、その夜のAPOLLOを3Dで歩けます。楽屋に、その夜の出演者がいます。3Dの受付にある本を押すと、このARCHIVEが開きます。</p>
        <h3>調べる</h3><p>DATAの「邂逅分析」で出演者を並べると、それぞれがいつ出ていて、どの夜に同じステージに立っていたかが分かります。ヘッダーの月を押すと、公演記録について質問できます(このページの中で記録を調べて答えます。AIは使っていません)。</p>
        <p class="note">貸し切りの日(RENT HALL)${rent}日は、公演に数えていません。データは有志による調査のため、抜けや読み違いを含みます。</p>
      </section>
      <section class="sec">
        ${sh("更新履歴", "CHANGELOG")}
        <div id="changelog"><p class="note">読み込んでいます…</p></div>
      </section>`;
  }
  let logP = null;
  function fillChangelog() {
    logP = logP || fetch("data/changelog.json", { cache: "no-cache" }).then(r => r.json()).catch(() => null);
    logP.then(log => {
      const box = document.getElementById("changelog");
      if (!box) return;
      if (!log || !log.length) { box.innerHTML = `<p class="note">更新履歴を読み込めませんでした。</p>`; return; }
      box.innerHTML = log.map((day, i) => `
        <details class="log"${i < 3 ? " open" : ""}>
          <summary><span class="en num">${esc(day.date.replace(/-/g, "."))}</span>${day.title ? `<b>${esc(day.title)}</b>` : ""}</summary>
          <ul>${day.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        </details>`).join("");
    });
  }

  // ---------- router ----------
  const TAB_TITLE = { top: "", schedule: "スケジュール", artists: "出演者", venue: "3D会場", data: "データ", howto: "使い方" };
  function render() {
    let h = "top";
    try { h = decodeURIComponent(location.hash.slice(1)) || "top"; } catch (e) { /* 壊れたURLはトップへ */ }
    let html, tab = "top", m, name = "";
    post.length = 0;
    if (h === "top") html = vTop();
    else if ((m = h.match(/^schedule(?:-(\d{4}-\d{2}))?$/))) { html = vSchedule(m[1]); tab = "schedule"; name = lastYM ? fmtYM(lastYM) : ""; }
    else if ((m = h.match(/^event-(\d{4}-\d{2}-\d{2})$/))) { html = vEvent(m[1]); tab = "schedule"; const ev = byDate.get(m[1]); name = `${fmtD(m[1])} ${ev ? title(ev) : "記録なし"}`; }
    else if (h === "artists") { html = vArtists(); tab = "artists"; }
    else if ((m = h.match(/^artist-(.+)$/))) { html = vArtist(m[1]); tab = "artists"; name = m[1]; }
    else if (h === "venue") { html = vVenue(); tab = "venue"; }
    else if (h === "data") { html = vData(); tab = "data"; }
    else if ((m = h.match(/^encounter-(.+)$/))) { html = vData(m[1]); tab = "data"; }
    else if (h === "howto") { html = vHowto(); tab = "howto"; }
    else html = vTop();
    document.body.classList.toggle("compact", tab !== "top");
    view.classList.remove("fade"); void view.offsetWidth; view.classList.add("fade");
    view.innerHTML = html;
    document.title = [name || TAB_TITLE[tab], "APOLLO BASE ARCHIVE"].filter(Boolean).join(" — ");
    document.querySelectorAll("#tabs a").forEach(a => a.removeAttribute("aria-current"));
    document.querySelectorAll('#tabs a[data-tab="' + tab + '"]').forEach(a => a.setAttribute("aria-current", "page"));
    const navTop = document.querySelector("nav.tabs").offsetTop;
    if (window.scrollY > navTop) window.scrollTo(0, navTop);
    bindSearch();
    const sel = document.getElementById("msel");
    sel && sel.addEventListener("change", () => { location.hash = "schedule-" + sel.value; });
    post.splice(0).forEach(fn => fn());
  }

  // ---------- 月:押すと、公演記録の質問画面を開く ----------
  const dogwin = document.getElementById("dogwin"), headDog = document.getElementById("dog");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bark(el) {
    el.classList.remove("say"); void el.offsetWidth; el.classList.add("say");
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("say"), 1200);
  }
  headDog.addEventListener("click", () => { bark(dogwin); openChat(); });

  // ---------- 月:公演記録に答える(ページの中だけで調べる。AIや外部サービスは使わない) ----------
  const chat = document.getElementById("chat"), chatLog = document.getElementById("chatLog");
  const chatForm = document.getElementById("chatForm"), chatIn = document.getElementById("chatIn"), chatSend = document.getElementById("chatSend");
  const SUGG = ["いちばん多く出ていたバンドは?", "2016年8月の公演は?", "04 Limited Sazabysはいつ出てた?", "閉店前の最後の1週間は何があった?"];
  function fmtAnswer(text) {
    return esc(text).replace(/(\d{4})[.\-\/年](\d{1,2})[.\-\/月](\d{1,2})日?/g, (m, y, mo, d) => {
      const key = `${y}-${pad(mo)}-${pad(d)}`;
      return byDate.has(key) ? `<a href="#event-${key}">${m}</a>` : m;
    }).replace(/\n/g, "<br>");
  }
  function bubble(cls, html) {
    const el = document.createElement("div");
    el.className = "msg " + cls; el.innerHTML = html;
    chatLog.appendChild(el); chatLog.scrollTop = chatLog.scrollHeight;
    return el;
  }
  function openChat() {
    chat.hidden = false;
    if (!chatLog.children.length) {
      bubble("bot", `APOLLOの記録のことを聞いてください。${events.length.toLocaleString()}件の公演から調べて答えます。バンド名、年月、「8周年」「閉店」などで聞いてください。`);
      const s = document.createElement("div");
      s.className = "sugg";
      s.innerHTML = SUGG.map(q => `<button type="button">${esc(q)}</button>`).join("");
      s.addEventListener("click", e => { const b = e.target.closest("button"); if (b) ask(b.textContent); });
      chatLog.appendChild(s);
    }
    if (matchMedia("(pointer:fine)").matches) chatIn.focus();
  }
  document.getElementById("chatClose").addEventListener("click", () => { chat.hidden = true; });
  // ---- ページの中だけで答える(AIを使わない・利用枠を使わない) ----
  const z2h = s => String(s).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  const lineOf = e => `・${fmtD(e.d)} ${e.t || "(公演名なし)"}${e.p.length ? `\n  出演:${e.p.join(" / ")}` : ""}`;
  const listOf = (evs, max) => evs.slice(0, max).map(lineOf).join("\n") + (evs.length > max ? `\n…ほか${evs.length - max}件` : "");
  const annivNo = e => { const m = z2h(e.t).match(/(\d+)\s*(?:[周週]年|(?:st|nd|rd|th)\s*Anniversary)/i); return m ? +m[1] : null; };
  function localAnswer(raw) {
    const q = z2h(raw).trim(), lq = q.toLowerCase();
    const ym = q.match(/(\d{4})\s*年\s*(\d{1,2})\s*月(?:\s*(\d{1,2})\s*日)?/);
    const yOnly = !ym && q.match(/(\d{4})\s*年/);
    const md = !ym && q.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
    const prefix = ym ? `${ym[1]}-${pad(ym[2])}${ym[3] ? "-" + pad(ym[3]) : ""}` : yOnly ? yOnly[1] : "";

    // 周年イベント(「8周年」「12th Anniversary」など)
    if (/周年|週年|anniversary/i.test(q)) {
      const n = (q.match(/(\d+)\s*周年/) || [])[1];
      const hits = events.filter(e => annivNo(e) != null && (!n || annivNo(e) === +n) && (!prefix || e.d.startsWith(prefix)));
      if (hits.length) return `${n ? n + "周年" : "周年"}の記念イベントの記録は${hits.length}件あります。\n${listOf(hits, 10)}`;
    }
    // 閉店前・開店直後
    if (/閉店|最後|ラスト|ファイナル/.test(q) && !prefix) {
      const lastD = events[events.length - 1].d, from = new Date(lastD); from.setDate(from.getDate() - 7);
      const f = `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())}`;
      const hits = events.filter(e => e.d >= f);
      return `APOLLO BASEは2022年3月に閉店しました。最後の1週間の記録はこれ。\n${listOf(hits, 10)}`;
    }
    if (/開店|オープン|最初|いちばん古|一番古/.test(q) && !prefix) {
      return `記録が残っているいちばん古い公演はこれです。\n${listOf(events.slice(0, 5), 5)}`;
    }
    // 出演回数のランキング(年の指定があればその年)
    if (/(いちばん|一番|最も|もっとも|多く|ランキング|常連|トップ|top)/i.test(q) && /(出|バンド|出演|アーティスト|常連)/.test(q)) {
      const pool = prefix ? events.filter(e => e.d.startsWith(prefix)) : events;
      const cnt = new Map();
      pool.forEach(e => e.p.forEach(n => cnt.set(n, (cnt.get(n) || 0) + 1)));
      const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
      if (top.length) return `${prefix ? prefix.replace("-", "年") + (prefix.length > 4 ? "月" : "年") + "に" : ""}いちばん多く出ていたのは「${top[0][0]}」で${top[0][1]}回です。\n${top.map(([n, c], i) => `${i + 1}. ${n}(${c}回)`).join("\n")}\n※表記ゆれは別名義として数えています。`;
    }
    // 出演者の名前が質問に入っている
    const named = artists.filter(a => a.name.length >= 2 && lq.includes(a.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length);
    if (named.length) {
      const a = named[0];
      const evs = a.dates.filter(d => !prefix || d.startsWith(prefix)).map(d => byDate.get(d));
      if (!evs.length) return `「${a.name}」は${prefix}の記録には見つかりませんでした。全期間では${a.dates.length}回出ています。`;
      const co = new Map();
      a.dates.forEach(d => byDate.get(d).p.forEach(n => { if (n !== a.name) co.set(n, (co.get(n) || 0) + 1); }));
      const often = [...co.entries()].filter(([, c]) => c >= 2).sort((x, y) => y[1] - x[1]).slice(0, 3);
      return `「${a.name}」はAPOLLOに${a.dates.length}回出ています。はじめては${fmtD(a.dates[0])}、最後は${fmtD(a.dates[a.dates.length - 1])}。\n${listOf(evs.slice().reverse(), 8)}${often.length ? `\nよく一緒に出ていた相手:${often.map(([n, c]) => `${n}(${c}回)`).join("、")}` : ""}`;
    }
    // 日付・月・年
    if (prefix) {
      const hits = events.filter(e => e.d.startsWith(prefix));
      if (!hits.length) return `${raw.match(/\d{4}\s*年[^のはにでを?？]*/)[0]}の公演は記録に見つかりませんでした。`;
      if (prefix.length === 4) {
        const byM = new Map(); hits.forEach(e => byM.set(e.d.slice(5, 7), (byM.get(e.d.slice(5, 7)) || 0) + 1));
        const best = [...byM.entries()].sort((a, b) => b[1] - a[1])[0];
        return `${prefix}年の公演の記録は${hits.length}件。いちばん多いのは${+best[0]}月の${best[1]}件です。月ごとの一覧はSCHEDULEから見られます。`;
      }
      return `${prefix.slice(0, 4)}年${+prefix.slice(5, 7)}月${prefix.length > 7 ? +prefix.slice(8) + "日" : ""}の記録は${hits.length}件です。\n${listOf(hits, 12)}`;
    }
    if (md) {
      const key = `-${pad(md[1])}-${pad(md[2])}`;
      const hits = events.filter(e => e.d.endsWith(key));
      return hits.length ? `${+md[1]}月${+md[2]}日の公演は、年をまたいで${hits.length}件あります。\n${listOf(hits, 10)}` : `${+md[1]}月${+md[2]}日の公演は記録に見つかりませんでした。`;
    }
    // 言葉で探す(公演名・出演者名に含まれる語)
    const stop = /(は|が|を|に|の|で|と|って|いつ|どこ|何|なに|どんな|だれ|誰|出て|出た|出てた|出演|ライブ|イベント|公演|ですか|でしたか|ました|教えて|ください|ある|あった|あります|知りたい|について|[?？!！。、\s])/g;
    const words = q.replace(stop, " ").split(" ").filter(w => w.length >= 2);
    for (const w of words) {
      const hits = events.filter(e => (e.t + " " + e.p.join(" ")).toLowerCase().includes(w.toLowerCase()));
      if (hits.length) return `「${w}」が入っている公演の記録は${hits.length}件です。\n${listOf(hits.slice().reverse(), 10)}`;
    }
    return null;
  }

  function ask(q) {
    q = String(q || "").trim();
    if (!q) return;
    bubble("me", esc(q));
    chatIn.value = "";
    const local = localAnswer(q);
    if (local) { bubble("bot", fmtAnswer(local)); return; }
    bubble("bot", "記録からは見つけられませんでした。バンド名や「2015年5月」「8周年」「閉店」のように聞いてみてください。");
  }
  chatForm.addEventListener("submit", e => { e.preventDefault(); ask(chatIn.value); });

  async function init() {
    try {
      const get = f => fetch("data/" + f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
      [rawList, links] = await Promise.all([get("events.json"), get("links.json").catch(() => ({}))]);
    } catch (e) {
      view.innerHTML = `<p class="empty">公演データを読み込めませんでした。ページを再読み込みしてください。</p>`;
      return;
    }
    build();
    window.addEventListener("hashchange", render);
    render();
  }
  init();
})();
