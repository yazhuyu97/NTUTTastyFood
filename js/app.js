/* 北科覓食 主程式 */
    const CATS = ['全部', '牛肉麵', '麵食', '水餃包點', '台式小吃', '飯類', '咖哩', '日式料理', '義式料理', '異國料理', '火鍋', '中式合菜', '早餐', '咖啡', '甜點', '飲料'];
    const blankF = () => ({min: '', max: '', cats: [], walk: null, scene: null, rate: null});
    const st = {tab: 'swipe', deck: [], deckTotal: 0, hidden: new Set(), f: blankF(), rev: {}, recRv: {}, lm: 'store', replyOpen: null, favs: new Set(), skips: new Set(), swiped: 0, cat: '全部', q: '', step: 1, form: {}, recs: [], chat: [], toastT: null, me: {name: '小瑜', bio: '愛吃麵也愛吃甜點，專門挖北科周邊的小店。', av: {type: 'ini', v: ''}, titleId: 'new'}, meTab: 'rec', favMeta: {}, hist: [], unl: new Set(), auth: {in: false, name: '', email: ''}};
    const SC = {'早餐': ['早餐'], '正餐': ['牛肉麵', '麵食', '水餃包點', '台式小吃', '飯類', '咖哩', '日式料理', '義式料理', '異國料理', '火鍋', '中式合菜'], '點心': ['甜點'], '飲品': ['飲料', '咖啡'], '其他': []};
    const BASE_CATS = CATS.slice(1), BASE_N = BASE_CATS.length;
    Object.assign(st, {sort: 'default', catOpen: false, board: 'like', stamps: new Set(), fl: blankF(), myCats: [], custom: {}});
    const catKey = v => String(v).replace(/\s+/g, '').toLowerCase();
    /* 自訂類別：去空白、長度限制、擋掉重複或太像的名稱；新類別會同步出現在推薦、篩選與總覽分類列 */
    /* 類別防重複：同義詞自動歸類、名稱相似提示改用現有類別、每人新增有上限、沒人用的自訂類別會自動清掉 */
    const CAT_ALIAS = {
      '牛肉麵': ['牛肉湯麵', '紅燒牛肉麵'], '麵食': ['乾麵', '涼麵', '湯麵', '麵條'],
      '水餃包點': ['水餃', '包子', '小籠包', '湯包', '煎包', '包點'], '台式小吃': ['小吃', '夜市小吃', '古早味'],
      '飯類': ['便當', '炒飯', '滷肉飯', '燴飯'], '咖哩': ['咖哩飯', '日式咖哩'],
      '日式料理': ['日式', '日本料理', '丼飯', '拉麵', '壽司', '日料'], '義式料理': ['義大利麵', '義式', '披薩', 'pasta', '燉飯'],
      '異國料理': ['泰式', '南洋', '越南', '韓式', '東南亞', '異國'], '火鍋': ['鍋物', '麻辣鍋', '涮涮鍋'],
      '中式合菜': ['合菜', '熱炒', '中式餐廳', '家常菜'], '早餐': ['早午餐', '早點', '蛋餅'],
      '咖啡': ['咖啡廳', '咖啡店', '咖啡館', 'cafe'], '甜點': ['蛋糕', '甜食', '烘焙', '點心', '冰品', '下午茶'],
      '飲料': ['手搖', '茶飲', '飲品', '手搖飲', '果汁']
    };
    function aliasOf(k) {for (const [c, list] of Object.entries(CAT_ALIAS)) {if (!CATS.includes(c)) continue; if (list.some(a => {const ak = catKey(a); return k === ak || (k.includes(ak) && k.length <= ak.length + 1)})) return c} return null}
    function lev(a, b) {const m = a.length, n = b.length, d = Array.from({length: m + 1}, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]}
    function catCheck(raw) {
      const n = String(raw || '').replace(/\s+/g, ' ').trim(), k = catKey(n);
      if (n.length < 2) return {ok: false, msg: '類別名稱至少 2 個字'};
      if (n.length > 8) return {ok: false, msg: '類別名稱最多 8 個字'};
      if (/[<>"'&]/.test(n)) return {ok: false, msg: '類別名稱不能包含 < > " \' & 等符號'};
      const ex = CATS.slice(1).find(c => catKey(c) === k); if (ex) return {ok: true, cat: ex, dup: true};
      const al = aliasOf(k); if (al) return {ok: true, cat: al, dup: true, via: true};
      if (k === '全部') return {ok: false, msg: '「全部」是保留名稱，請換一個'};
      const sim = CATS.slice(1).find(c => (catKey(c).length >= 2 && (k.includes(catKey(c)) || catKey(c).includes(k))) || (k.length >= 3 && catKey(c).length >= 3 && lev(k, catKey(c)) <= 1));
      if (sim) return {ok: false, msg: '「' + n + '」跟現有的「' + sim + '」很像，請直接點選現有類別，避免重複', sim};
      return {ok: true, cat: n}
    }
    function addCat(raw) {
      const r = catCheck(raw); if (!r.ok || r.dup) return r;
      if (st.myCats.length >= 3) return {ok: false, msg: '每人最多新增 3 個新類別，請改用現有類別'};
      CATS.push(r.cat); SC['其他'].push(r.cat); st.custom[r.cat] = 1; st.myCats.push(r.cat); return r
    }
    function pruneCats() {
      const keep = c => S.some(s => s.cat === c) || (st.form && st.form.cat === c);
      Object.keys(st.custom).forEach(c => {
        if (keep(c)) return; delete st.custom[c]; const i = CATS.indexOf(c); if (i > 0) CATS.splice(i, 1); const j = SC['其他'].indexOf(c); if (j >= 0) SC['其他'].splice(j, 1);
        st.myCats = st.myCats.filter(x => x !== c); [st.f, st.fl].forEach(f => {f.cats = f.cats.filter(x => x !== c)})
      })
    }
    function pass(s, f) {f = f || st.f; if (f.max !== '' && s.price > +f.max) return false; if (f.min !== '' && s.price < +f.min) return false; if (f.cats.length && !f.cats.includes(s.cat)) return false; if (f.walk && (s.walk == null || s.walk > f.walk)) return false; if (f.scene && !SC[f.scene].includes(s.cat)) return false; if (f.rate && s.rate < f.rate) return false; return true}
    const fcount = (f0) => {const f = f0 || st.f; return (f.min !== '' || f.max !== '' ? 1 : 0) + (f.cats.length ? 1 : 0) + (f.walk ? 1 : 0) + (f.scene ? 1 : 0) + (f.rate ? 1 : 0)};
    function buildDeck(all) {st.deck = S.filter(s => pass(s) && (all || (!st.hidden.has(s.id) && !st.favs.has(s.id)))).map(s => s.id); st.deckTotal = st.deck.length}
    const fbtn = () => `<button class="chip" id="openF" style="margin-left:6px">篩選${fcount() ? `（${fcount()}）` : ''}</button>`;
    function bindF() {const b = $('#openF'); if (b) b.onclick = () => openFilter('f')}
    const $ = s => document.querySelector(s);
    const byId = id => S.find(s => s.id === id);
    const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const imgBg = u => `linear-gradient(180deg,rgba(0,0,0,.14),rgba(0,0,0,0) 40%,rgba(0,0,0,.5)),url('${u}') center/cover`;
    const grad = s => s.fp ? imgBg(s.fp) : `linear-gradient(150deg,${s.c[0]},${s.c[1]})`;
    const bgb = s => s.bp ? imgBg(s.bp) : grad(s);
    const wk = s => s.walk == null ? '未提供' : s.walk + ' 分鐘';
    const who = s => s.mine ? st.me.name : s.who;
    function toast(m) {clearTimeout(st.toastT); let t = $('#toast'); if (!t) {t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); $('#app').appendChild(t)} t.textContent = m; st.toastT = setTimeout(() => t && t.remove(), 1800)}
    const reduceM = () => window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    function burst(sym, el) {
      if (reduceM()) return; const app = $('#app'), a = app.getBoundingClientRect(), r = (el || app).getBoundingClientRect();
      const cx = r.left - a.left + r.width / 2, cy = el ? r.top - a.top + r.height / 2 : a.height / 2;
      for (let i = 0; i < 8; i++) {const p = document.createElement('span'); p.className = 'burst'; p.setAttribute('aria-hidden', 'true'); p.textContent = sym; p.style.cssText = `left:${cx}px;top:${cy}px;color:${sym === '♥' ? '#E77C73' : '#FAC240'};--dx:${Math.round(Math.random() * 180 - 90)}px;--dy:${-Math.round(70 + Math.random() * 110)}px;animation-delay:${i * 45}ms`; app.appendChild(p); setTimeout(() => p.remove(), 1400)}
    }
    function countUp(root) {
      if (reduceM()) return;
      root.querySelectorAll('.stats b').forEach(el => {const n = +el.textContent; if (!n) return; const t0 = performance.now(); const step = t => {const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step)}; requestAnimationFrame(step)})
    }
    const icons = {swipe: '<path d="M4 9l8-6 8 6v11H4z"/><path d="M9 20v-6h6v6"/>', list: '<path d="M4 6h16M4 12h16M4 18h16"/>', add: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'};
    const tabs = [['swipe', '美食滑卡'], ['list', '總覽店家'], ['add', '我要推薦'], ['me', '個人頁面']];
    function renderNav() {
      $('#nav').innerHTML = tabs.map(([k, l]) => `<button data-tab="${k}" ${st.tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>${l}</button>`).join('');
      $('#nav').querySelectorAll('button').forEach(b => b.onclick = () => {st.tab = b.dataset.tab; render()})
    }
    function toggleFav(id, on) {const had = st.favs.has(id); const want = on === undefined ? !had : on; if (want && !st.auth.in) {askLogin('收藏喜歡的店家'); return } if (want) st.favs.add(id); else st.favs.delete(id); toast(want ? '已加入喜歡清單' : '已取消收藏')}
    /* 滑卡 */
    function cardHTML(s, back) {
      return `<div class="card ${back ? 'back' : ''}" data-id="${s.id}">
 <div class="photo" style="background:${grad(s)}"><span class="tag">${esc(who(s))}的推薦</span><span class="big">${esc(s.dish)}</span></div>
 <div class="info"><div class="row"><span class="dish">${esc(s.name)} ${ctag(s)}</span><span class="price">NT$${s.price}</span></div>
 <div class="meta">整體推薦 ${s.rate.toFixed(1)}（${s.cnt} 人）・步行 ${wk(s)}</div></div>
 <span class="stamp l">略過</span><span class="stamp r">喜歡</span></div>`}
    function renderSwipe() {
      const left = st.deck.length, total = st.deckTotal;
      let h = `<h2>今天想吃點什麼？</h2><p class="sub">為你發現　${String(Math.min(total - left + 1, total)).padStart(2, '0')} / ${String(total).padStart(2, '0')}${fbtn()}</p>`;
      if (!left) {
        h += `<div class="panel empty"><div class="bowl"></div>${st.deckTotal === 0 ? '<h3>沒有符合條件的店家</h3><p class="sub">試著放寬預算、距離或推薦指數。</p>' : `<h3>今天的探索完成了</h3><p class="sub">喜歡 ${st.favs.size} 家、略過 ${st.skips.size} 家。重新探索不會刪除你的收藏與紀錄。</p>`}<button class="btn p w" id="again">${st.deckTotal === 0 ? '調整篩選' : '重新探索'}</button><p></p><button class="btn w" id="golist">查看喜歡清單</button></div>`;
        $('#main').innerHTML = h; bindF(); $('#again').onclick = () => {if (st.deckTotal === 0) {openFilter(); return } st.hidden.clear(); buildDeck(false); if (!st.deck.length) buildDeck(true); toast('已重新整理，收藏仍保留'); render()}; $('#golist').onclick = () => {st.tab = 'me'; st.meTab = 'fav'; render()}; return
      }
      const cur = byId(st.deck[0]), nxt = st.deck[1] && byId(st.deck[1]);
      h += `<div class="deckwrap" id="deck">${nxt ? cardHTML(nxt, true) : ''}${cardHTML(cur, false)}</div>
 <div class="actions"><button class="btn" id="skip">略過</button><button class="btn" id="info">詳情</button><button class="btn g" id="like">♥ 喜歡</button></div>
 <p class="note" style="text-align:center">拖曳卡片左右滑，或按下方按鈕。點卡片看店家詳情。</p>`;
      $('#main').innerHTML = h;
      bindF(); const card = $('#deck .card:last-child'); let sx = 0, dx = 0, down = false, moved = false;
      const ids = cur.id;
      card.onpointerdown = e => {down = true; moved = false; sx = e.clientX; card.classList.add('drag'); card.setPointerCapture(e.pointerId)};
      card.onpointermove = e => {if (!down) return; dx = e.clientX - sx; if (Math.abs(dx) > 5) moved = true; card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.querySelector('.stamp.r').style.opacity = Math.max(0, Math.min(1, dx / 90)); card.querySelector('.stamp.l').style.opacity = Math.max(0, Math.min(1, -dx / 90))};
      card.onpointerup = () => {if (!down) return; down = false; card.classList.remove('drag'); if (dx > 90) doSwipe(1); else if (dx < -90) doSwipe(-1); else {card.style.transform = ''; card.querySelectorAll('.stamp').forEach(x => x.style.opacity = 0); if (!moved) openDetail(ids)} dx = 0};
      $('#skip').onclick = () => doSwipe(-1); $('#like').onclick = () => doSwipe(1); $('#info').onclick = () => openDetail(ids);
    }
    function doSwipe(dir) {
      const card = $('#deck .card:last-child'); if (!card) return; const id = st.deck[0];
      if (dir > 0 && !st.auth.in) {card.classList.remove('drag'); card.style.transform = ''; card.querySelectorAll('.stamp').forEach(x => x.style.opacity = 0); askLogin('收藏喜歡的店家'); return }
      card.classList.remove('drag'); card.style.transform = `translateX(${dir * 480}px) rotate(${dir * 20}deg)`; card.style.opacity = 0;
      if (dir > 0) {burst('♥', $('#deck')); st.favs.add(id); st.skips.delete(id); toast('♥ 已加入喜歡清單，探索紀錄已保留')} else {st.skips.add(id); toast('已略過，近期不再出現；原收藏不受影響')}
      st.hist = st.hist.filter(h => h.id !== id); st.hist.unshift({id, act: dir > 0 ? 'like' : 'skip', when: md()}); checkAch();
      setTimeout(() => {st.hidden.add(st.deck.shift()); st.swiped++; renderSwipe()}, 300)
    }
    /* 總覽 */
    function itemHTML(s) {return `<div class="item"><button class="item" style="margin:0;padding:0;box-shadow:none;background:none;flex:1;min-width:0" data-open="${s.id}"><div class="thumb" style="background:${grad(s)}">${s.fp ? '' : esc(s.dish.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)} ${ctag(s)}</div><div class="meta">${esc(s.dish)}　NT$${s.price}</div><div class="meta">整體推薦 ${s.rate.toFixed(1)}（${s.cnt} 人）・步行 ${wk(s)}</div></div></button><button class="heart" data-fav="${s.id}" aria-pressed="${st.favs.has(s.id)}" aria-label="收藏${esc(s.name)}">${st.favs.has(s.id) ? '♥' : '♡'}</button></div>`}
    function bindItems(root) {root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openDetail(b.dataset.open)); root.querySelectorAll('[data-fav]').forEach(b => b.onclick = () => {const fid = b.dataset.fav; toggleFav(fid); const keep = $('#main').scrollTop; render(); $('#main').scrollTop = keep; const nb = document.querySelector('[data-fav="' + fid + '"]'); if (nb) {nb.classList.add('pop'); setTimeout(() => nb.classList.remove('pop'), 500)}})}
    /* 排序 */
    const SORTS = [['default', '預設排序'], ['rate', '評分高到低'], ['pa', '價格低到高'], ['pd', '價格高到低'], ['walk', '步行最近']];
    const wkN = s => s.walk == null ? 999 : s.walk;
    function sortBy(arr, sOf, pOf) {
      const a = [...arr]; if (st.sort === 'default') return a;
      const f = {rate: (x, y) => sOf(y).rate - sOf(x).rate, pa: (x, y) => pOf(x) - pOf(y), pd: (x, y) => pOf(y) - pOf(x), walk: (x, y) => wkN(sOf(x)) - wkN(sOf(y))}[st.sort];
      return f ? a.sort(f) : a
    }
    /* 每週榜單：人氣數字為示意資料（依店家與週次產生），你的收藏與推薦會即時加進去；「新發現」用真實的評分與評分人數 */
    const hsh = t => {let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h};
    function weekInfo() {
      const d = new Date(), a = new Date(d); a.setDate(d.getDate() - (d.getDay() + 6) % 7); const b = new Date(a); b.setDate(a.getDate() + 6);
      const f = x => (x.getMonth() + 1) + '/' + String(x.getDate()).padStart(2, '0');
      return {key: a.getFullYear() + f(a), label: f(a) + '–' + f(b)}
    }
    const wLikes = (s, wi) => (s.user ? 0 : 4 + hsh(s.id + wi.key) % 37) + (st.favs.has(s.id) ? 1 : 0);
    const wRecs = (s, wi) => (s.user ? 0 : hsh(s.id + wi.key + 'r') % 8) + st.recs.filter(r => r.storeId === s.id).length;
    const BOARDS = [['like', '最多人喜歡'], ['rec', '最多人推薦'], ['new', '新發現']];
    function boardRows(ok) {
      const wi = weekInfo(), pool = S.filter(ok); let rows;
      if (st.board === 'like') rows = pool.map(s => [s, wLikes(s, wi)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || b[0].rate - a[0].rate).map(([s, n]) => ({s, note: '本週 ' + n + ' 人喜歡'}));
      else if (st.board === 'rec') rows = pool.map(s => [s, wRecs(s, wi)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || b[0].rate - a[0].rate).map(([s, n]) => ({s, note: '本週 ' + n + ' 則推薦'}));
      else rows = pool.filter(s => s.rate >= 4.4 && s.cnt <= 12).sort((a, b) => b.rate - a.rate || a.cnt - b.cnt).map(s => ({s, note: '只有 ' + s.cnt + ' 人評分，整體推薦 ' + s.rate.toFixed(1)}));
      return rows.slice(0, 10)
    }
    function boardItem(x, i) {
      const s = x.s;
      return `<div class="item"><button class="item" style="margin:0;padding:0;box-shadow:none;background:none;flex:1;min-width:0" data-open="${s.id}"><div class="rank r${i < 3 ? i + 1 : 0}" role="img" aria-label="第 ${i + 1} 名">${i + 1}</div><div class="thumb" style="background:${bgb(s)}">${(s.bp || s.fp) ? '' : esc(s.name.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)} ${ctag(s)}</div><div class="meta">${esc(x.note)}</div><div class="meta">${esc(s.dish)}　NT$${s.price}</div></div></button><button class="heart" data-fav="${s.id}" aria-pressed="${st.favs.has(s.id)}" aria-label="收藏${esc(s.name)}">${st.favs.has(s.id) ? '♥' : '♡'}</button></div>`
    }
    const LMODES = [['store', '店家資訊'], ['rec', '含推薦資訊'], ['top', '本週榜單']];
    function fsummary(f) {f = f || st.f; const p = [];
      if (f.cats.length) p.push(f.cats.join('、'));
      if (f.min !== '' && f.max !== '') p.push('NT$' + f.min + '–' + f.max); else if (f.min !== '') p.push('NT$' + f.min + ' 以上'); else if (f.max !== '') p.push('NT$' + f.max + ' 以下');
      if (f.walk) p.push('步行 ' + f.walk + ' 分內'); if (f.scene) p.push(f.scene); if (f.rate) p.push('推薦 ' + f.rate + ' 以上');
      return p.join('・')
    }
    function renderList() {
      const q = st.q.trim().toLowerCase(), mode = st.lm, rm = mode === 'rec', tp = mode === 'top', wi = weekInfo();
      const okS = s => pass(s, st.fl);
      let rows;
      if (tp) rows = boardRows(s => okS(s) && (!q || s.name.toLowerCase().includes(q)));
      else if (rm) rows = sortBy(allRecs().filter(r => {const s = byId(r.storeId); return s && okS(s) && (!q || [s.name, r.dish, s.cat, authorOf(r)].some(x => String(x).toLowerCase().includes(q)))}), r => byId(r.storeId), r => r.price);
      else rows = sortBy(S.filter(s => okS(s) && (!q || s.name.toLowerCase().includes(q))), s => s, s => s.price);
      const sub = tp ? '本週 ' + wi.label + ' 的熱門店家' : rm ? '看大家推薦了什麼' : '看店家的基本資訊';
      const fs = fcount(st.fl) ? fsummary(st.fl) : '';
      $('#main').innerHTML = `<h2>總覽店家</h2><p class="sub">${sub}</p>
 <div class="mtabs" role="group" aria-label="檢視模式">${LMODES.map(([k, l]) => `<button type="button" class="mtab" aria-pressed="${mode === k}" data-lm="${k}"><span>${l}</span></button>`).join('')}</div>
 <input type="search" id="q" placeholder="${rm ? '搜尋店名、餐點、推薦者' : '搜尋店名'}" value="${esc(st.q)}" aria-label="搜尋">
 <div class="toolrow"><button type="button" class="chip" id="openF">篩選${fcount(st.fl) ? `（${fcount(st.fl)}）` : ''}</button>${tp ? `<label for="bdsel">榜單</label><select id="bdsel">${BOARDS.map(([k, l]) => `<option value="${k}" ${st.board === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : `<label for="sortsel">排序</label><select id="sortsel">${SORTS.map(([k, l]) => `<option value="${k}" ${st.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`}</div>
 ${fs ? `<p class="note" style="margin:0 0 8px">已套用：${esc(fs)}</p>` : ''}${tp ? `<p class="note" style="margin:0 0 8px">${st.board === 'new' ? '評分高、但評分人數還不多的店，適合挖掘還沒被大家發現的好味道。' : '人氣數字為示意資料，每週一重新計算；你的收藏與推薦會即時加進榜單。'}</p>` : ''}
 <div id="rows">${rows.length ? rows.map((r, i) => tp ? boardItem(r, i) : rm ? recItemHTML(r) : storeItemHTML(r)).join('') : `<div class="panel empty"><div class="bowl"></div><h3>${tp ? '這個條件下榜單還沒有店家' : '找不到符合的結果'}</h3><p class="sub">換個關鍵字，或清除篩選條件試試看。</p><button class="btn p" id="clr">清除條件</button></div>`}</div>`;
      bindF(); $('#openF').onclick = () => openFilter('fl'); const qi = $('#q'); qi.oninput = () => {st.q = qi.value; const pos = qi.selectionStart; renderList(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos)};
      document.querySelectorAll('[data-lm]').forEach(b => b.onclick = () => {st.lm = b.dataset.lm; st._anim = 1; renderList()});
      const bs = $('#bdsel'); if (bs) bs.onchange = () => {st.board = bs.value; st._anim = 1; renderList()};
      const ss = $('#sortsel'); if (ss) ss.onchange = () => {st.sort = ss.value; st._anim = 1; renderList()};
      const c = $('#clr'); if (c) c.onclick = () => {st.q = ''; st.fl = blankF(); renderList()};
      if (st._anim) {$('#rows').classList.add('stag'); st._anim = 0} bindItems($('#rows')); $('#rows').querySelectorAll('[data-ro]').forEach(b => b.onclick = () => openRecDetail(b.dataset.ro));
    }
    /* ===== 共用工具：日期、圖片、評分 ===== */
    const md = () => {const d = new Date(); return (d.getMonth() + 1) + '/' + String(d.getDate()).padStart(2, '0')};
    let uid = 0;
    const DIM = [['taste', '口味'], ['value', 'CP 值'], ['portion', '份量'], ['env', '環境'], ['overall', '整體推薦']];
    const PAL = [['#c98a4b', '#8f5a28'], ['#7ea36a', '#4d7440'], ['#d4a24a', '#9a6f1c'], ['#b86a54', '#7e3f2e']];
    function shrink(file, cb, max) {
      max = max || 640;
      if (!file.type.startsWith('image/')) {toast('圖片上傳失敗：請選擇圖片檔'); return cb(null)}
      if (file.size > 8 * 1024 * 1024) {toast('圖片上傳失敗：檔案超過 8 MB'); return cb(null)}
      const fr = new FileReader(); fr.onerror = () => {toast('圖片上傳失敗，請重試'); cb(null)};
      fr.onload = () => {
        const im = new Image(); im.onerror = () => {toast('圖片上傳失敗，無法讀取此檔案'); cb(null)};
        im.onload = () => {const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', .8))};
        im.src = fr.result
      };
      fr.readAsDataURL(file)
    }
    function phHTML(o, key, label, max) {
      const a = o[key] || [];
      return `<label>${label}（最多 ${max} 張，已 ${a.length}）</label><div class="phs">${a.map((u, i) => `<div class="ph" style="background:center/cover url('${u}')"><button type="button" class="x" data-rm="${key}:${i}" aria-label="移除第 ${i + 1} 張照片">×</button></div>`).join('')}${a.length < max ? `<label class="ph add"><input type="file" accept="image/*" multiple data-ph="${key}:${max}" hidden>＋ 新增</label>` : ''}</div>`
    }
    function scHTML(o) {const sc = o.sc || {}; return DIM.map(([k, l]) => `<div class="scrow"><span>${l}</span><div class="sbtns" role="group" aria-label="${l}評分">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="sb" data-sc="${k}:${n}" aria-pressed="${sc[k] === n}" aria-label="${l} ${n} 分">${n}</button>`).join('')}</div></div>`).join('') + '<p class="note">五項分數各自獨立；整體推薦不是其他四項的平均。</p>'}
    function scSummary(sc) {return DIM.map(([k, l]) => `<div class="dimrow"><span style="width:64px">${l}</span><div class="bar"><i style="width:${sc[k] / 5 * 100}%"></i></div><b>${sc[k]}</b></div>`).join('')}
    function thumbs(a) {return a && a.length ? `<div class="phs" style="margin-top:8px">${a.map(u => `<div class="ph" style="background:center/cover url('${u}')"></div>`).join('')}</div>` : ''}
    function wire(root, o, redraw) {
      root.querySelectorAll('[data-k]').forEach(e => {const h = () => {o[e.dataset.k] = e.value}; e.oninput = h; e.onchange = h});
      root.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => {const [k, n] = b.dataset.sc.split(':'); o.sc = o.sc || {}; o.sc[k] = +n; redraw()});
      root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {const [k, i] = b.dataset.rm.split(':'); o[k].splice(+i, 1); redraw()});
      root.querySelectorAll('[data-ph]').forEach(inp => inp.onchange = async () => {
        const [k, m] = inp.dataset.ph.split(':'); o[k] = o[k] || []; let added = 0;
        for (const f of [...inp.files]) {
          if (o[k].length >= +m) {toast('最多只能上傳 ' + m + ' 張'); break}
          const u = await new Promise(r => shrink(f, r)); if (u) {o[k].push(u); added++}
        }
        if (added) redraw()
      })
    }
    function openSheet(label) {const bg = document.createElement('div'); bg.className = 'sheetbg'; bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"></div>`; $('#layer').appendChild(bg); const sh = bg.firstChild; const close = () => bg.remove(); bg.onclick = e => {if (e.target === bg) close()}; return {sh, close}}
    const on = (root, id, fn) => {const el = root.querySelector('#' + id); if (el) el.onclick = fn};
    const empty = (a, b) => `<div class="panel empty"><div class="bowl"></div><h3>${a}</h3><p class="sub">${b}</p></div>`;
    function avHTML(size) {
      const a = st.me.av; const sz = size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px;` : '';
      if (a.type === 'img') return `<div class="av" style="${sz}background:center/cover url('${a.v}')" role="img" aria-label="頭像"></div>`;
      if (a.type === 'emoji') return `<div class="av" style="${sz}">${a.v}</div>`;
      return `<div class="av" style="${sz}">${esc(st.me.name.slice(0, 1))}</div>`
    }
    function renderHeader() {const w = $('#who'); if (st.auth.in) {w.className = 'who'; w.setAttribute('aria-label', '前往個人頁面'); w.innerHTML = avHTML(30) + `<span class="wn">${esc(st.me.name)}</span>`} else {w.className = 'who gl'; w.setAttribute('aria-label', '登入或註冊'); w.innerHTML = '<span class="wn">登入／註冊</span>'} renderBell()}
    /* ===== 登入、訪客限制（試玩版：不驗證、不儲存密碼） ===== */
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    function saveSess() {try {localStorage.setItem('ntut-demo-session', JSON.stringify({name: st.auth.name, email: st.auth.email}))} catch (e) { } }
    function clearSess() {try {localStorage.removeItem('ntut-demo-session')} catch (e) { } }
    function loadSess() {try {const v = JSON.parse(localStorage.getItem('ntut-demo-session') || 'null'); if (v && v.name && v.email) {st.auth = {in: true, name: v.name, email: v.email}; st.me.name = v.name; return true} } catch (e) { } return false}
    const nickMap = () => {try {return JSON.parse(localStorage.getItem('ntut-demo-nicks') || '{}')} catch (e) {return {}} };
    function nickSave(em, n) {try {const m = nickMap(); m[em.toLowerCase()] = n; localStorage.setItem('ntut-demo-nicks', JSON.stringify(m))} catch (e) { } }
    const nickGet = em => nickMap()[em.toLowerCase()] || '';
    function tryAuth(mode, f) {
      const email = (f.email || '').trim(), pw = f.pw || '';
      if (mode === 'signup') {const n = (f.name || '').trim(); if (!n) return '請輸入暱稱'; if (n.length > 12) return '暱稱最多 12 個字'}
      if (!EMAIL_RE.test(email)) return 'Email 格式不正確，例如：name@gmail.com';
      if (mode === 'signup' ? pw.length < 6 : !pw) return mode === 'signup' ? '密碼至少 6 個字' : '請輸入密碼';
      if (mode === 'signup' && pw !== f.pw2) return '兩次輸入的密碼不一致';
      if (mode === 'signup') {nickSave(email, f.name.trim()); return ''}
      const name = nickGet(email) || email.split('@')[0].slice(0, 12);
      st.auth = {in: true, name, email}; st.me.name = name; saveSess(); return ''
    }
    function logout() {st.auth = {in: false, name: '', email: ''}; clearSess(); st.tab = 'swipe'; toast('已登出，歡迎再回來'); render()}
    function askLogin(what) {openAuth({mode: 'login', reason: '登入後才能' + what})}
    function needLogin(what) {if (st.auth.in) return true; askLogin(what); return false}
    function openAuth(o) {
      o = o || {}; let mode = o.mode || 'login', err = '', ok = ''; const f = {name: '', email: '', pw: '', pw2: ''};
      const bg = document.createElement('div'); bg.className = 'authbg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-label', '登入或註冊'); $('#layer').appendChild(bg);
      const close = () => bg.remove();
      const draw = () => {
        const su = mode === 'signup';
        bg.innerHTML = `<div class="authbox"><span class="lg0"><svg viewBox="0 0 64 64" width="72" height="72" role="img" aria-label="北科覓食 logo" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="18" fill="#FED46E"/><path d="M32 9c-6.9 0-12.5 5.4-12.5 12.1 0 8.4 12.5 18.4 12.5 18.4s12.5-10 12.5-18.4C44.5 14.4 38.9 9 32 9z" fill="#86A845"/><circle cx="32" cy="21.5" r="5" fill="#FFF9EB"/><path d="M10 35.5h44c0 11.6-9.4 19-22 19s-22-7.4-22-19z" fill="#4B5143"/><rect x="8" y="32.5" width="48" height="5" rx="2.5" fill="#FAC240"/><rect x="24" y="53" width="16" height="4" rx="2" fill="#4B5143"/></svg></span><h2>北科覓食</h2><p class="sub">跟著同學，一起找到北科周邊的好味道</p>
  ${o.reason ? `<p class="note" style="text-align:center;margin:0 0 8px">${esc(o.reason)}</p>` : ''}
  ${ok ? `<p class="note" role="status" style="text-align:center;color:var(--g2text);font-weight:700;margin:0 0 8px">${esc(ok)}</p>` : ''}<form id="aform" novalidate><div class="panel">
   ${su ? `<label for="a_name" style="margin-top:0">暱稱（1–12 字）</label><input type="text" id="a_name" maxlength="12" autocomplete="nickname" value="${esc(f.name)}" placeholder="例：小瑜">` : ''}
   <label for="a_email" ${su ? '' : 'style="margin-top:0"'}>Email</label><input type="text" id="a_email" inputmode="email" autocomplete="email" value="${esc(f.email)}" placeholder="name@gmail.com">
   <label for="a_pw">密碼${su ? '（至少 6 個字）' : ''}</label><input type="password" id="a_pw" autocomplete="${su ? 'new-password' : 'current-password'}" value="${esc(f.pw)}">
   ${su ? `<label for="a_pw2">再輸入一次密碼</label><input type="password" id="a_pw2" autocomplete="new-password" value="${esc(f.pw2)}">` : ''}
  </div><div class="note" role="alert" style="color:var(--danger);min-height:18px;margin:4px 0">${esc(err)}</div>
  <div class="authbtns"><button type="button" class="btn" id="aguest">${o.first ? '先以訪客逛逛' : '稍後再說'}</button><button type="submit" class="btn p">${su ? '建立帳號並登入' : '登入'}</button></div></form>
  <p class="authsw">${su ? '已經有帳號了？<button type="button" class="lnk" data-m="login">回到登入</button>' : '還沒有帳號嗎？<button type="button" class="lnk" data-m="signup">趕快註冊吧！</button>'}</p></div>`;
        bg.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {mode = b.dataset.m; err = ''; ok = ''; draw()});
        ['name', 'email', 'pw', 'pw2'].forEach(k => {const e = bg.querySelector('#a_' + k); if (e) e.oninput = () => {f[k] = e.value}});
        bg.querySelector('#aguest').onclick = close;
        bg.querySelector('#aform').onsubmit = e => {e.preventDefault(); err = tryAuth(mode, f); if (err) {draw(); return } if (mode === 'signup') {mode = 'login'; ok = '註冊成功！請重新輸入 Email 與密碼登入'; f.name = ''; f.email = ''; f.pw = ''; f.pw2 = ''; draw(); return } close(); toast('登入成功，歡迎回來 ' + st.auth.name); if (o.after) o.after(); render()}
      };
      draw()
    }
    function renderLock(kind) {
      const T = {add: ['登入後才能推薦店家', '分享你喜歡的餐點、附上照片與評分，推薦會累積你的稱號進度。'], me: ['登入後才能使用個人頁面', '查看你的推薦、喜歡清單、評論與探索紀錄，還能解鎖稱號。']}[kind];
      $('#main').innerHTML = `<div class="panel empty"><div class="lockic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg></div><h2>${T[0]}</h2><p class="sub">${T[1]}</p><button class="btn p w" id="lgi">登入</button><p></p><button class="btn w" id="lgs">註冊新帳號</button></div>
 <div class="panel"><b>訪客可以</b><div class="meta">滑卡探索、搜尋與篩選店家、看詳情與評論、問小覓</div><b style="display:block;margin-top:10px">登入後還能</b><div class="meta">發表評論與按讚、推薦店家、收藏喜歡的店、個人頁面、稱號與通知</div></div>`;
      $('#lgi').onclick = () => openAuth({mode: 'login', reason: T[0]}); $('#lgs').onclick = () => openAuth({mode: 'signup', reason: T[0]})
    }
    /* ===== 通知中心：鈴鐺入口、未讀數、分類、已讀、刪除 ===== */
    const NT = {like: '互動', reply: '互動', title: '稱號', store: '店家', sys: '系統'};
    const NICON = {like: '♥', reply: '↩', title: '★', store: '＋', sys: 'i'};
    function unreadN() {return st.notes.filter(n => !n.read).length}
    function renderBell() {const b = $('#bell'); if (!b) return; b.hidden = !st.auth.in; const n = unreadN(), d = b.querySelector('.bd'); b.setAttribute('aria-label', '通知中心' + (n ? '，' + n + ' 則未讀' : '')); d.hidden = !n; d.textContent = n > 9 ? '9+' : n}
    function notify(type, text, go) {st.notes.unshift({id: ++uid, type, text, when: '剛剛', read: false, go: go || null}); renderBell()}
    function openNotes() {
      const {sh, close} = openSheet('通知中心'); let flt = 'all', ask = false;
      const F = [['all', '全部'], ['互動', '互動'], ['稱號', '稱號'], ['店家', '店家'], ['系統', '系統']];
      const done = () => {close(); renderBell()};
      const go = g => {
        done(); if (!g) return; if (g.store) {openDetail(g.store); return }
        if (g === 'pass') {st.tab = 'me'; st.meTab = 'pass'} else if (g === 'title') {st.tab = 'me'; st.meTab = 'title'} else if (g === 'rec') {st.tab = 'me'; st.meTab = 'rec'} else st.tab = g; render()
      };
      const draw = () => {
        const top = sh.scrollTop, l = st.notes.filter(n => flt === 'all' || NT[n.type] === flt), un = unreadN();
        sh.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">通知中心</h3><button class="chip" id="allr" ${un ? '' : 'disabled'}>全部標為已讀</button></div><p class="sub">${un ? un + ' 則未讀' : '已全部讀完'}</p>
  <div class="chips" role="group" aria-label="通知分類">${F.map(([k, n]) => `<button class="chip" aria-pressed="${flt === k}" data-nf="${k}">${n}</button>`).join('')}</div>
  ${l.length ? l.map(n => `<div class="nt ${n.read ? '' : 'un'}"><button class="ntb" data-no="${n.id}"><span class="nti t-${n.type}" aria-hidden="true">${NICON[n.type]}</span><span class="ntt"><span class="ntx">${esc(n.text)}</span><span class="meta ntm">${NT[n.type]}・${esc(n.when)}</span></span></button><button class="ntd" data-nd="${n.id}" aria-label="刪除這則通知">×</button></div>`).join('') : '<div class="panel empty"><div class="bowl"></div><h3>沒有通知</h3><p class="sub">收到讚、回覆或解鎖稱號時，會顯示在這裡。</p></div>'}
  ${st.notes.length ? `<button class="btn dl w" id="clrn">${ask ? '再按一次確認清空' : '清空所有通知'}</button><p></p>` : ''}<button class="btn w" id="cn">關閉</button>`;
        sh.querySelectorAll('[data-nf]').forEach(b => b.onclick = () => {flt = b.dataset.nf; draw()});
        sh.querySelectorAll('[data-no]').forEach(b => b.onclick = () => {const n = st.notes.find(x => x.id === +b.dataset.no); if (!n) return; n.read = true; if (n.go) go(n.go); else {renderBell(); draw()} });
        sh.querySelectorAll('[data-nd]').forEach(b => b.onclick = () => {st.notes = st.notes.filter(x => x.id !== +b.dataset.nd); renderBell(); draw()});
        on(sh, 'allr', () => {st.notes.forEach(n => n.read = true); renderBell(); draw()});
        on(sh, 'clrn', () => {if (!ask) {ask = true; draw(); return } st.notes = []; ask = false; renderBell(); draw()});
        on(sh, 'cn', done); sh.scrollTop = top
      };
      draw()
    }
    /* ===== 成就與個人統計 ===== */
    const recStores = () => new Set(st.recs.map(r => r.storeId)).size;
    const exploredN = () => new Set([...st.hist.filter(h => byId(h.id)).map(h => h.id), ...st.recs.map(r => r.storeId)]).size;
    const myRevs = () => S.flatMap(s => revs(s.id).map((r, i) => ({r, s, i})).filter(x => x.r.mine));
    const likesN = () => st.recs.reduce((a, r) => a + r.likes, 0) + myRevs().reduce((a, x) => a + x.r.l, 0);
    const MET = {rec: recStores, rv: () => myRevs().length, like: likesN, exp: exploredN, stamp: () => stampN(), stampB: () => {const sm = stampMap(); return BASE_CATS.filter(c => sm[c]).length}};
    const MLAB = {rec: '推薦店家', rv: '發表評論', like: '獲得讚', exp: '探索店家', stamp: '護照集章', stampB: '基本類型集章'};
    const MUNIT = {rec: '家', rv: '則', like: '個', exp: '家', stamp: '個', stampB: '個'};
    const TIER = ['入門', '進階', '大師'];
    const ACH = [
      {id: 'new', t: 0, name: '美食新手', r: [['rec', 1]]},
      {id: 'rvn', t: 0, name: '評論新秀', r: [['rv', 3]]},
      {id: 'seek', t: 0, name: '北科覓食者', r: [['exp', 10]]},
      {id: 'stn', t: 0, name: '集章新手', r: [['stamp', 5]]},
      {id: 'pro', t: 1, name: '北科美食通', r: [['rec', 5], ['rv', 5]]},
      {id: 'rv', t: 1, name: '評論達人', r: [['rv', 20]]},
      {id: 'hot', t: 1, name: '人氣推薦王', r: [['like', 50]]},
      {id: 'stp', t: 1, name: '集章達人', r: [['stamp', 10]]},
      {id: 'stm', t: 2, name: '護照集滿', r: [['stampB', BASE_N]]},
      {id: 'master', t: 2, name: '北科覓食大師', r: [['rec', 20], ['rv', 20]]},
      {id: 'legend', t: 2, name: '北科美食傳說', r: [['rec', 30], ['rv', 30], ['like', 100]]}];
    const achOk = a => a.r.every(([k, n]) => MET[k]() >= n);
    const achPct = a => a.r.reduce((s, [k, n]) => s + Math.min(MET[k](), n) / n, 0) / a.r.length;
    const achNeed = a => a.r.filter(([k, n]) => MET[k]() < n).map(([k, n]) => MLAB[k] + ' ' + (n - MET[k]()) + ' ' + MUNIT[k]).join('、');
    const unlocked = () => ACH.filter(achOk);
    const curTitle = () => {const a = ACH.find(a => a.id === st.me.titleId); return a && achOk(a) ? a : null};
    /* 美食護照：每個餐點類型推薦過一家就蓋一個章；只有「我要推薦」算，評論與收藏不算 */
    function stampMap() {
      const ids = st.recs.map(r => r.storeId), m = {};
      ids.forEach(id => {const s = byId(id); if (s && !m[s.cat]) m[s.cat] = id}); return m
    }
    const stampN = () => Object.keys(stampMap()).length;
    /* 護照格子：基本類型一定有；自訂類別有 3 家以上店家使用，或我自己推薦蓋過章，才會出現 */
    const passCats = () => {const sm = stampMap(); return CATS.slice(1).filter(c => BASE_CATS.includes(c) || sm[c] || S.filter(s => s.cat === c).length >= 3)};
    function checkStamps() {
      const now = new Set(Object.keys(stampMap())), gain = [...now].filter(c => !st.stamps.has(c)); st.stamps = now;
      gain.forEach(c => notify('sys', '護照蓋章：你推薦了一家「' + c + '」，集到新的一章', 'pass')); return gain
    }
    function checkAch() {
      const sg = checkStamps(), now = new Set(unlocked().map(a => a.id)), gain = ACH.filter(a => now.has(a.id) && !st.unl.has(a.id)); st.unl = now;
      if (gain.length) {burst('★'); toast('稱號解鎖：' + gain.map(a => a.name).join('、')); gain.forEach(a => notify('title', '你解鎖了稱號「' + a.name + '」，可以到個人頁面設為顯示稱號', 'title'))}
      else if (sg.length) toast('護照蓋章：' + sg.join('、'))
    }
    /* ===== 店家資料維護 ===== */
    function addStore(f) {
      const n = ++uid; const s = {id: 'U0' + n, name: f.name.trim(), cat: f.cat, dish: f.dish.trim(), price: +f.price, who: '', mine: true, rate: f.sc.overall, cnt: 1, walk: null, range: '', avg: +f.avg, c: PAL[n % PAL.length], loc: '', addr: f.addr.trim(), user: true, r0: 0, n0: 0, tel: '', hrs: '', menuPhotos: [], fp: f.foodPhotos[0] || null, bp: f.bizPhotos[0] || null};
      S.push(s); D[s.id] = {menu: [[s.dish, s.price]], dims: [f.sc.taste, f.sc.value, f.sc.portion, f.sc.env], rv: []}; return s
    }
    function syncStore(s, r) {recalc(s); if (!(s.user && s.firstRec === r.id)) return; s.dish = r.dish; s.price = r.price; s.avg = r.avg; s.fp = r.foodPhotos[0] || null; s.bp = r.bizPhotos[0] || null; s.rate = r.sc.overall; D[s.id].menu = [[r.dish, r.price]]; D[s.id].dims = [r.sc.taste, r.sc.value, r.sc.portion, r.sc.env]}
    function removeStore(id) {const i = S.findIndex(s => s.id === id); if (i >= 0) S.splice(i, 1); delete D[id]; delete st.rev[id]; st.favs.delete(id); delete st.favMeta[id]; st.hidden.delete(id); st.skips.delete(id); st.hist = st.hist.filter(h => h.id !== id)}
    function publish(f) {
      const attached = f.mode === 'exist'; const s = attached ? byId(f.storeId) : addStore(f);
      if ((f.tel || '').trim()) s.tel = f.tel.trim(); if ((f.hrs || '').trim()) s.hrs = f.hrs.trim(); if (f.menuPhotos && f.menuPhotos.length) s.menuPhotos = [...(s.menuPhotos || []), ...f.menuPhotos];
      const rec = {id: 'U' + (++uid), storeId: s.id, dish: f.dish.trim(), price: +f.price, avg: +f.avg, sc: {...f.sc}, reason: f.reason.trim(), comment: (f.comment || '').trim(), foodPhotos: [...f.foodPhotos], bizPhotos: [...f.bizPhotos], date: md(), likes: 0, attached};
      if (!attached) s.firstRec = rec.id; st.recs.unshift(rec); recalc(s); return {s, attached}
    }
    const vStore = f => {if (f.mode === 'exist') return f.storeId && byId(f.storeId) ? '' : '請輸入店名，並從清單中點選要附加的店家'; const n = (f.name || '').trim(); if (!n) return '請填寫店家名稱'; if (S.some(s => s.name === n)) return '「' + n + '」已經存在，請改用「附加到既有店家」，避免重複建立'; if (!(f.addr || '').trim()) return '請填寫店家地址'; if ((f.catq || '').trim()) return '請點選下方的類別，或按「新增類別」'; if (!CATS.slice(1).includes(f.cat)) return '請選擇店家分類'; return ''};
    const vFood = f => {if (!(f.dish || '').trim()) return '請填寫推薦餐點名稱'; if (!(+f.price > 0)) return '請填寫餐點價格'; if (!(+f.avg > 0)) return '請填寫平均消費'; return ''};
    const vRate = f => {const sc = f.sc || {}; if (DIM.some(([k]) => !sc[k])) return '五項評分都需要選擇'; if ((f.reason || '').trim().length < 4) return '推薦原因至少 4 個字'; return ''};
    /* ===== 我要推薦 ===== */
    function renderAdd() {
      const f = st.form;
      if (!f.mode) Object.assign(f, {mode: 'exist', storeId: '', sq: '', cat: CATS[1], bizPhotos: [], foodPhotos: [], sc: {}, tel: '', hrs: '', menuPhotos: [], name: '', addr: '', dish: '', price: '', avg: '', reason: '', comment: ''});
      const NAMES = ['店家資訊', '美食資訊', '推薦心得', '預覽發布']; let body = ''; const sel = f.storeId ? byId(f.storeId) : null;
      if (st.step === 1) body = `<div class="chips" role="group" aria-label="店家來源"><button type="button" class="chip" aria-pressed="${f.mode === 'exist'}" data-mode="exist">附加到既有店家</button><button type="button" class="chip" aria-pressed="${f.mode === 'new'}" data-mode="new">新增店家</button></div>` +
        (f.mode === 'exist' ? (sel ? `<div class="panel" style="margin:0"><div class="meta">已選擇店家</div><b>${esc(sel.name)}</b>${sel.addr ? `<div class="meta">${esc(sel.addr)}</div>` : ''}<button type="button" class="chip" id="chgStore" style="margin-top:8px">更換店家</button></div><p class="note">這次推薦會附加到該店家，不會建立重複店家。</p>${extraHTML(f, 1, sel)}` : `<label for="f_store">搜尋店家名稱</label><input type="search" id="f_store" autocomplete="off" value="${esc(f.sq || '')}" placeholder="輸入店名的任一個字，例：牛肉"><div id="sug" aria-live="polite"></div>`)
          : `<label for="f_name">店家名稱</label><input type="text" id="f_name" data-k="name" value="${esc(f.name)}" placeholder="例：北科小館"><label for="f_addr">店家地址</label><input type="text" id="f_addr" data-k="addr" value="${esc(f.addr)}" placeholder="例：忠孝東路三段旁"><label for="f_cat">店家分類（可搜尋，找不到可自己新增）</label><input type="search" id="f_cat" autocomplete="off" value="${esc(f.catq || '')}" placeholder="輸入關鍵字搜尋，例：炸物"><div id="catsug" aria-live="polite"></div><p class="note" style="margin:6px 0 0">意思相同的名稱（例：蛋糕店→甜點）會自動歸到現有類別；每人最多新增 3 個，有 3 家以上店家使用，才會列入大家的美食護照。</p><p class="note" style="margin:6px 0 0">目前選擇：<b>${esc(f.cat)}</b></p>${phHTML(f, 'bizPhotos', '商家外觀或內部環境照片', 3)}${extraHTML(f, 0)}`);
      if (st.step === 2) body = `<label for="f_dish">推薦餐點名稱</label><input type="text" id="f_dish" data-k="dish" value="${esc(f.dish)}" placeholder="例：香煎雞腿飯"><label for="f_price">餐點價格（NT$）</label><input type="number" id="f_price" data-k="price" min="1" value="${esc(f.price)}" placeholder="95"><label for="f_avg">平均消費（NT$ / 人）</label><input type="number" id="f_avg" data-k="avg" min="1" value="${esc(f.avg)}" placeholder="100">${phHTML(f, 'foodPhotos', '美食照片', 3)}`;
      if (st.step === 3) body = `<label>推薦指數（1–5 分）</label>${scHTML(f)}<label for="f_reason">推薦原因</label><textarea id="f_reason" rows="3" data-k="reason" placeholder="為什麼推薦這道餐點？">${esc(f.reason)}</textarea><label for="f_comment">個人評語（選填）</label><textarea id="f_comment" rows="2" data-k="comment" placeholder="想補充的小提醒">${esc(f.comment)}</textarea>`;
      if (st.step === 4) {
        const s0 = f.mode === 'exist' ? byId(f.storeId) : {name: f.name, cat: f.cat};
        body = `<div class="panel"><b>${esc(s0.name)}</b> ${ctag(s0)}<div class="meta">${f.mode === 'exist' ? '附加到既有店家' : '新增店家・地址：' + esc(f.addr)}</div>${thumbs(f.bizPhotos)}${(f.tel || f.hrs || f.menuPhotos.length) ? `<div class="meta">${f.tel ? '電話：' + esc(f.tel) + '　' : ''}${f.hrs ? '營業時間：' + esc(f.hrs) + '　' : ''}${f.menuPhotos.length ? '菜單照片 ' + f.menuPhotos.length + ' 張' : ''}</div>` : ''}</div>
  <div class="panel"><b>${esc(f.dish)}</b>　<span class="price">NT$${esc(f.price)}</span><div class="meta">平均消費 NT$${esc(f.avg)} / 人</div>${thumbs(f.foodPhotos)}</div>
  <div class="panel">${scSummary(f.sc)}<div class="meta" style="margin-top:8px">${esc(f.reason)}</div>${f.comment ? `<div class="meta">評語：${esc(f.comment)}</div>` : ''}</div><p class="note">提交後會直接公開。</p>`
      }
      $('#main').innerHTML = `<h2>我要推薦</h2><p class="sub">步驟 ${st.step} / 4・${NAMES[st.step - 1]}</p><div class="steps">${[1, 2, 3, 4].map(i => `<i class="${i <= st.step ? 'on' : ''}"></i>`).join('')}</div>${st.step === 4 ? body : `<div class="panel">${body}</div>`}<div id="err" class="note" role="alert" style="color:var(--danger);margin:6px 0;min-height:18px"></div>
 <button class="btn p w" id="next">${st.step === 4 ? '確認發布' : '下一步'}</button>${st.step > 1 ? `<p></p><button class="btn w" id="prev">${st.step === 4 ? '返回編輯' : '上一步・保留已填內容'}</button>` : ''}`;
      const redraw = () => {const top = $('#main').scrollTop; renderAdd(); $('#main').scrollTop = top};
      wire($('#main'), f, redraw);
      const si = $('#f_store');
      if (si) {
        const sg = $('#sug');
        const hits = () => {const q = si.value.trim().toLowerCase(); return q ? S.filter(s => s.name.toLowerCase().includes(q)) : []};
        const pick = id => {f.storeId = id; f.sq = byId(id).name; redraw()};
        const list = () => {
          const q = si.value.trim(); if (!q) {sg.innerHTML = '<p class="note">輸入店名的任一個字，下方會列出符合的店家。</p>'; return }
          const m = hits().slice(0, 8);
          sg.innerHTML = m.length ? m.map(s => `<button type="button" class="sugb" data-pick="${s.id}">${esc(s.name)}</button>`).join('') + (hits().length > 8 ? '<p class="note">還有更多符合的店家，請再輸入幾個字縮小範圍。</p>' : '') : `<p class="note">找不到包含「${esc(q)}」的店家。</p><button type="button" class="btn w" id="toNew">改為新增這間店家</button>`;
          sg.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => pick(b.dataset.pick));
          const tn = sg.querySelector('#toNew'); if (tn) tn.onclick = () => {f.mode = 'new'; f.name = q; redraw()}
        };
        si.oninput = () => {f.sq = si.value; list()};
        si.onkeydown = e => {if (e.key === 'Enter') {e.preventDefault(); const m = hits(); if (m.length) pick(m[0].id)} };
        list()
      }
      const ci = $('#f_cat');
      if (ci) {
        const sg = $('#catsug');
        const pickCat = c => {f.cat = c; f.catq = ''; redraw()};
        const doAdd = () => {const r = addCat(ci.value); if (!r.ok) {$('#err').textContent = r.msg; return } f.cat = r.cat; f.catq = ''; toast(r.dup ? '已選擇「' + r.cat + '」' : '已新增類別「' + r.cat + '」'); redraw()};
        const cList = () => {
          const q = ci.value.replace(/\s+/g, ' ').trim(), all = CATS.slice(1), k = catKey(q);
          const m = q ? all.filter(c => catKey(c).includes(k)) : all, chk = q ? catCheck(q) : null;
          let h = `<div class="chips">${m.map(c => `<button type="button" class="chip" aria-pressed="${f.cat === c}" data-cp="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
          if (chk && chk.dup && chk.via) h += `<p class="note">「${esc(q)}」已歸類到現有類別「${esc(chk.cat)}」，點下方即可使用</p><button type="button" class="btn w" data-cp="${esc(chk.cat)}">使用「${esc(chk.cat)}」</button>`; else if (chk && !chk.dup) h += chk.ok ? `<button type="button" class="btn w" id="addcat">＋ 新增類別「${esc(q)}」</button>` : (chk.sim || !m.length || q.length > 8) ? `<p class="note" style="color:var(--danger)">${esc(chk.msg)}</p>${chk.sim ? `<button type="button" class="btn w" data-cp="${esc(chk.sim)}">改用「${esc(chk.sim)}」</button>` : ''}` : '';
          sg.innerHTML = h;
          sg.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => pickCat(b.dataset.cp));
          const ac = sg.querySelector('#addcat'); if (ac) ac.onclick = doAdd
        };
        ci.oninput = () => {f.catq = ci.value; cList()};
        ci.onkeydown = e => {if (e.key !== 'Enter') return; e.preventDefault(); const q = ci.value.trim(); if (!q) return; const chk = catCheck(q); if (chk.ok) doAdd(); else {const m = CATS.slice(1).filter(c => catKey(c).includes(catKey(q))); if (m.length) pickCat(m[0]); else $('#err').textContent = chk.msg} };
        cList()
      }
      const cgs = $('#chgStore'); if (cgs) cgs.onclick = () => {f.storeId = ''; f.sq = ''; redraw()};
      $('#main').querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {f.mode = b.dataset.mode; redraw()});
      $('#next').onclick = () => {
        const v = [vStore, vFood, vRate][st.step - 1]; const msg = v ? v(f) : ''; if (msg) {$('#err').textContent = msg; return }
        if (st.step === 4) {const res = publish(f); st.form = {}; st.step = 1; st.tab = 'me'; st.meTab = 'rec'; buildDeck(false); toast(res.attached ? '已附加到「' + res.s.name + '」並公開' : '已新增店家並公開推薦'); notify('sys', '你對「' + res.s.name + '」的推薦已公開', 'rec'); checkAch(); render(); return }
        st.step++; render()
      };
      const pv = $('#prev'); if (pv) pv.onclick = () => {st.step--; render()};
    }
    /* ===== 個人頁面 ===== */
    const recThumb = (r, s) => {const p = r.foodPhotos[0] || s.fp; return `<div class="thumb" style="background:${p ? imgBg(p) : gradC(s)}">${p ? '' : esc(r.dish.slice(0, 2))}</div>`};
    function renderMe() {
      const m = st.me, t = curTitle(), rv = myRevs(), un = unlocked(), hist = st.hist.filter(h => byId(h.id));
      const T = [['rec', '我的推薦', st.recs.length], ['fav', '喜歡清單', st.favs.size], ['rv', '我的評論', rv.length], ['hist', '探索紀錄', hist.length], ['pass', '美食護照', stampN() + '/' + passCats().length], ['title', '稱號', un.length + '/' + ACH.length]];
      let list = '';
      if (st.meTab === 'rec') list = st.recs.length ? st.recs.map(r => {const s = byId(r.storeId); return `<button class="item" data-rec="${r.id}">${recThumb(r, s)}<div class="t"><div class="n" style="font-size:17px">${esc(s.name)}</div><div class="meta">推薦餐點：${esc(r.dish)}　NT$${r.price}</div><div class="meta">平均消費 NT$${r.avg}　整體推薦 ${r.sc.overall} / 5</div><div class="meta">${esc(r.date)}・讚 ${r.likes}</div></div><span class="meta">編輯</span></button>`}).join('') : empty('尚未發布推薦', '到「我要推薦」分享你喜歡的一餐。');
      if (st.meTab === 'fav') {const fl = [...st.favs].map(byId).filter(Boolean); list = fl.length ? fl.map(s => {const mt = st.favMeta[s.id] || {}; return `<button class="item" data-favo="${s.id}"><div class="thumb" style="background:${grad(s)}">${s.fp ? '' : esc(s.dish.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)} ${ctag(s)}</div><div class="meta">${esc(s.dish)}　NT$${s.price}</div><div class="meta">${esc(mt.status || '想吃吃看')}${mt.note ? '・' + esc(mt.note) : ''}</div></div><span class="meta">編輯</span></button>`}).join('') : empty('還沒有收藏', '去滑卡或總覽找找看吧。')}
      if (st.meTab === 'rv') list = rv.length ? rv.map(({r, s, i}) => `<button class="item" data-rvo="${s.id}:${i}"><div class="thumb" style="background:${grad(s)}">${s.fp ? '' : esc(s.dish.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)}</div><div class="meta">${esc(r.t.length > 36 ? r.t.slice(0, 36) + '…' : r.t)}</div><div class="meta">${esc(r.d)}・讚 ${r.l}・回覆 ${r.re.length}</div></div><span class="meta">編輯</span></button>`).join('') : empty('尚未發表評論', '到店家詳細頁寫下你的用餐心得。');
      if (st.meTab === 'hist') list = hist.length ? hist.map(h => {const s = byId(h.id); return `<div class="item"><div class="thumb" style="background:${grad(s)}">${s.fp ? '' : esc(s.dish.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)}</div><div class="meta">${esc(s.dish)}　NT$${s.price}</div><div class="meta">${h.act === 'like' ? '♥ 已喜歡' : '✕ 已略過'}・${esc(h.when)}</div></div></div>`}).join('') + '<p class="note">重新探索不會刪除這些紀錄。</p>' : empty('還沒有探索紀錄', '到美食滑卡開始探索。');
      if (st.meTab === 'pass') {
        const cats = passCats(), sm = stampMap(), n = cats.filter(c => sm[c]).length, nx = ACH.filter(a => a.r.some(([k]) => k === 'stamp') && !achOk(a))[0];
        list = `<div class="panel"><b>北科美食護照</b><p class="meta" style="margin:4px 0 0">每個餐點類型推薦過一家店就蓋一個章，只有「我要推薦」才算，評論和收藏不算。自訂類別有 3 家以上店家使用後，會加入所有人的護照；你自己推薦過的自訂類別也會出現在你的護照。</p><div class="dimrow" style="margin:10px 0 0"><div class="bar"><i style="width:${Math.round(n / cats.length * 100)}%"></i></div><b style="width:auto;white-space:nowrap">${n} / ${cats.length}</b></div>${nx ? `<div class="meta" style="margin-top:6px">下一個稱號「${esc(nx.name)}」還差 ${achNeed(nx)}</div>` : '<div class="meta" style="margin-top:6px">護照稱號都已解鎖。</div>'}</div><div class="passgrid">${cats.map(c => {const s = sm[c] && byId(sm[c]); return `<button type="button" class="stampb ${s ? 'on' : ''}" data-pc="${esc(c)}" aria-label="${esc(c)}，${s ? '已蓋章，' + esc(s.name) : '尚未蓋章'}"><span class="stampc">${esc(c)}</span><span class="sn">${s ? esc(s.name) : '尚未蓋章'}</span></button>`}).join('')}</div><p class="note">點已蓋章的格子看店家；點空格子，會帶你去找這個類型的店，推薦後就能蓋章。</p>`
      }
      if (st.meTab === 'title') {
        const nxt = ACH.filter(a => !achOk(a)).sort((a, b) => achPct(b) - achPct(a))[0];
        const card = a => {const ok = achOk(a); return `<div class="panel"><div class="bdg"><div class="medal ${ok ? 'on t' + a.t : ''}" aria-hidden="true">${esc(a.name[0])}</div><div style="flex:1;min-width:0"><div><b>${esc(a.name)}</b> <span class="meta">${ok ? '已解鎖' : '未解鎖'}</span></div><div class="meta">${a.r.map(([k, n]) => MLAB[k] + ' ' + n + ' ' + MUNIT[k]).join('　＋　')}</div></div></div>${a.r.map(([k, n]) => `<div class="dimrow" style="margin:8px 0 0"><span style="width:76px">${MLAB[k]}</span><div class="bar"><i style="width:${Math.min(MET[k](), n) / n * 100}%"></i></div><b style="width:auto;white-space:nowrap">${Math.min(MET[k](), n)} / ${n}</b></div>`).join('')}<div class="actions" style="justify-content:space-between;margin-top:10px;align-items:center"><span class="meta">${ok ? '條件已達成' : '還差 ' + achNeed(a)}</span>${ok ? `<button class="chip" data-t="${a.id}" aria-pressed="${m.titleId === a.id}">${m.titleId === a.id ? '顯示中・點此取消' : '設為顯示稱號'}</button>` : ''}</div></div>`};
        list = `<div class="panel"><b>稱號解鎖</b><p class="meta" style="margin:4px 0 0">推薦店家、發表評論、獲得讚和探索店家都會累積進度，達標後就能解鎖並顯示稱號。</p>${nxt ? `<div style="margin-top:12px"><div class="meta">最接近的目標</div><div><b>${esc(nxt.name)}</b>・還差 ${achNeed(nxt)}</div><div class="dimrow" style="margin:6px 0 0"><div class="bar"><i style="width:${Math.round(achPct(nxt) * 100)}%"></i></div><b style="width:auto">${Math.round(achPct(nxt) * 100)}%</b></div></div>` : '<p class="meta" style="margin:12px 0 0">全部稱號都已解鎖。</p>'}</div>` + TIER.map((tn, ti) => `<h4 class="tierh">${tn}稱號</h4>` + ACH.filter(a => a.t === ti).map(card).join('')).join('')
      }
      $('#main').innerHTML = `<div class="panel"><div style="display:flex;gap:12px;align-items:center">${avHTML(60)}<div style="min-width:0"><b style="font-size:18px;overflow-wrap:anywhere">${esc(m.name)}</b><div>${t ? `<span class="tagc">${esc(t.name)}</span>` : '<span class="meta">尚未選擇稱號</span>'}</div></div></div><p class="meta" style="margin:10px 0 0;overflow-wrap:anywhere">${esc(m.bio)}</p>
 <div class="stats"><div><b>${recStores()}</b><span>推薦店家</span></div><div><b>${rv.length}</b><span>留言評論</span></div><div><b>${likesN()}</b><span>獲得讚數</span></div><div><b>${exploredN()}</b><span>探索店家</span></div></div><div class="actions" style="gap:10px"><button class="btn" id="editP" style="flex:1">編輯個人資料</button><button class="btn" id="lgout" style="flex:1">登出</button></div></div>
 <div class="mtabs" role="group" aria-label="個人內容分類">${T.map(([k, l, n]) => `<button type="button" class="mtab" aria-pressed="${st.meTab === k}" data-mt="${k}"><span>${l}</span><span class="mn">${n}</span></button>`).join('')}</div>${list}`;
      const M = $('#main');
      M.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => {st.meTab = b.dataset.mt; renderMe()});
      M.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => openRecEdit(b.dataset.rec));
      M.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => {const c = b.dataset.pc, id = stampMap()[c]; if (id) openDetail(id); else {st.fl = Object.assign(blankF(), {cats: [c]}); st.lm = 'store'; st.q = ''; st.tab = 'list'; toast('來找一家「' + c + '」蓋章吧'); render()} });
      M.querySelectorAll('[data-favo]').forEach(b => b.onclick = () => openFavEdit(b.dataset.favo));
      M.querySelectorAll('[data-rvo]').forEach(b => b.onclick = () => {const [sid, i] = b.dataset.rvo.split(':'); openRvEdit(sid, +i)});
      M.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {st.me.titleId = st.me.titleId === b.dataset.t ? '' : b.dataset.t; toast(st.me.titleId ? '已設定顯示稱號' : '已取消顯示稱號'); renderMe()});
      on(M, 'editP', openProfile); on(M, 'lgout', logout);
    }
    /* ===== 編輯：我的推薦 ===== */
    function openRecEdit(id) {
      const r0 = st.recs.find(r => r.id === id); if (!r0) return; const s = byId(r0.storeId);
      const o = {dish: r0.dish, price: String(r0.price), avg: String(r0.avg), sc: {...r0.sc}, reason: r0.reason, comment: r0.comment, foodPhotos: [...r0.foodPhotos], bizPhotos: [...r0.bizPhotos]};
      const own = s.user && s.firstRec === r0.id; const only = !st.recs.some(r => r.storeId === s.id && r.id !== r0.id);
      let confirm = false, err = ''; const {sh, close} = openSheet('編輯推薦');
      const draw = () => {
        const top = sh.scrollTop;
        sh.innerHTML = `<h3>編輯推薦</h3><div class="meta">${esc(s.name)} ${ctag(s)}（店家不能在這裡更改）</div>
  <label for="e_dish">推薦餐點名稱</label><input id="e_dish" type="text" data-k="dish" value="${esc(o.dish)}">
  <label for="e_price">餐點價格（NT$）</label><input id="e_price" type="number" min="1" data-k="price" value="${esc(o.price)}">
  <label for="e_avg">平均消費（NT$ / 人）</label><input id="e_avg" type="number" min="1" data-k="avg" value="${esc(o.avg)}">
  ${phHTML(o, 'foodPhotos', '美食照片', 3)}${own ? phHTML(o, 'bizPhotos', '商家照片', 3) : ''}
  <label>推薦指數（1–5 分）</label>${scHTML(o)}
  <label for="e_reason">推薦原因</label><textarea id="e_reason" rows="3" data-k="reason">${esc(o.reason)}</textarea>
  <label for="e_comment">個人評語</label><textarea id="e_comment" rows="2" data-k="comment">${esc(o.comment)}</textarea>
  <div class="note" role="alert" style="color:var(--danger);min-height:18px">${esc(err)}</div>
  ${confirm ? `<div class="panel"><b>確定刪除這則推薦？</b><div class="meta">刪除後無法復原。${own && only ? '這家店只有你的推薦，店家也會一併移除。' : ''}</div><div class="actions" style="margin-top:10px"><button class="btn" id="kp">保留</button><button class="btn dl" id="dd">確認刪除</button></div></div>`
            : `<button class="btn p w" id="sv">儲存修改</button><p></p><div class="actions"><button class="btn" id="cl">取消</button><button class="btn dl" id="dl">刪除推薦</button></div>`}`;
        wire(sh, o, draw);
        on(sh, 'cl', close); on(sh, 'dl', () => {confirm = true; draw()}); on(sh, 'kp', () => {confirm = false; draw()});
        on(sh, 'sv', () => {
          const m = vFood(o) || vRate(o); if (m) {err = m; draw(); return }
          Object.assign(r0, {dish: o.dish.trim(), price: +o.price, avg: +o.avg, sc: {...o.sc}, reason: o.reason.trim(), comment: (o.comment || '').trim(), foodPhotos: [...o.foodPhotos], bizPhotos: [...o.bizPhotos]});
          syncStore(s, r0); toast('已儲存推薦'); close(); render(true)
        });
        on(sh, 'dd', () => {st.recs = st.recs.filter(r => r !== r0); if (own && only) removeStore(s.id); delete st.recRv[r0.id]; S.forEach(recalc); buildDeck(false); toast('已刪除推薦'); checkAch(); close(); render(true)});
        sh.scrollTop = top
      };
      draw()
    }
    /* ===== 編輯：喜歡清單 ===== */
    function openFavEdit(id) {
      const s = byId(id); if (!s) return; const mt = st.favMeta[id] || {};
      const o = {note: mt.note || '', status: mt.status || '想吃吃看'}; let confirm = false; const {sh, close} = openSheet('編輯喜歡清單項目');
      const draw = () => {
        const top = sh.scrollTop;
        sh.innerHTML = `<h3>${esc(s.name)} ${ctag(s)}</h3><div class="meta">${esc(s.dish)} NT$${s.price}</div>
  <label for="fv_st">我的狀態</label><select id="fv_st" data-k="status">${['想吃吃看', '吃過了・想再吃', '吃過了・普通'].map(x => `<option ${o.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
  <label for="fv_note">我的備註</label><textarea id="fv_note" rows="3" maxlength="80" data-k="note" placeholder="例：下課順路可以買">${esc(o.note)}</textarea><p></p>
  ${confirm ? `<div class="panel"><b>確定取消收藏？</b><div class="meta">店家會從喜歡清單移除，備註也會一併刪除，之後可以再次收藏。</div><div class="actions" style="margin-top:10px"><button class="btn" id="kp">保留</button><button class="btn dl" id="dd">確認取消收藏</button></div></div>`
            : `<button class="btn p w" id="sv">儲存修改</button><p></p><button class="btn w" id="dt">查看店家詳情</button><p></p><div class="actions"><button class="btn" id="cl">取消</button><button class="btn dl" id="rm">取消收藏</button></div>`}`;
        wire(sh, o, draw);
        on(sh, 'cl', close); on(sh, 'rm', () => {confirm = true; draw()}); on(sh, 'kp', () => {confirm = false; draw()});
        on(sh, 'sv', () => {st.favMeta[id] = {note: (o.note || '').trim(), status: o.status}; toast('已儲存修改'); checkAch(); close(); render(true)});
        on(sh, 'dt', () => {close(); openDetail(id)});
        on(sh, 'dd', () => {st.favs.delete(id); delete st.favMeta[id]; st.hidden.delete(id); buildDeck(false); toast('已取消收藏'); checkAch(); close(); render(true)});
        sh.scrollTop = top
      };
      draw()
    }
    /* ===== 編輯：我的評論 ===== */
    function openRvEdit(sid, i) {
      const s = byId(sid), list = revs(sid), r = list[i]; if (!s || !r) return;
      const o = {t: r.t}; let confirm = false, err = ''; const {sh, close} = openSheet('編輯評論');
      const draw = () => {
        const top = sh.scrollTop;
        sh.innerHTML = `<h3>編輯評論</h3><div class="meta">${esc(s.name)}・${esc(r.d)}・讚 ${r.l}・回覆 ${r.re.length}</div>
  <label for="rv_t">評論內容</label><textarea id="rv_t" rows="4" maxlength="200" data-k="t">${esc(o.t)}</textarea>
  ${r.re.length ? `<label>收到的回覆</label>${r.re.map(x => `<div class="reply"><b>${esc(x.mine ? st.me.name : x.a)}</b>　${esc(x.t)}</div>`).join('')}` : ''}
  <div class="note" role="alert" style="color:var(--danger);min-height:18px">${esc(err)}</div>
  ${confirm ? `<div class="panel"><b>確定刪除這則評論？</b><div class="meta">刪除後無法復原，獲得的讚與回覆也會一併移除。</div><div class="actions" style="margin-top:10px"><button class="btn" id="kp">保留評論</button><button class="btn dl" id="dd">確認刪除評論</button></div></div>`
            : `<button class="btn p w" id="sv">儲存修改</button><p></p><div class="actions"><button class="btn" id="cl">取消</button><button class="btn dl" id="dl">刪除評論</button></div>`}`;
        wire(sh, o, draw);
        on(sh, 'cl', close); on(sh, 'dl', () => {confirm = true; draw()}); on(sh, 'kp', () => {confirm = false; draw()});
        on(sh, 'sv', () => {if ((o.t || '').trim().length < 4) {err = '評論至少 4 個字'; draw(); return } r.t = o.t.trim(); toast('評論已更新'); close(); render(true)});
        on(sh, 'dd', () => {list.splice(i, 1); toast('評論已刪除'); checkAch(); close(); render(true)});
        sh.scrollTop = top
      };
      draw()
    }
    /* ===== 編輯：個人資料 ===== */
    function openProfile() {
      const m = st.me; const d = {name: m.name, bio: m.bio, av: {...m.av}, titleId: m.titleId || ''}; let err = '';
      const EM = ['🍜', '🍚', '🧋', '🍰', '🥟', '🍙']; const {sh, close} = openSheet('編輯個人資料');
      const prev = () => {
        const a = d.av, b = 'width:72px;height:72px;font-size:30px;';
        if (a.type === 'img') return `<div class="av" style="${b}background:center/cover url('${a.v}')" role="img" aria-label="頭像預覽"></div>`;
        if (a.type === 'emoji') return `<div class="av" style="${b}">${a.v}</div>`;
        return `<div class="av" style="${b}">${esc((d.name || '?').slice(0, 1))}</div>`
      };
      const draw = () => {
        const top = sh.scrollTop, un = unlocked();
        sh.innerHTML = `<h3>編輯個人資料</h3><div style="display:flex;gap:14px;align-items:center;margin:8px 0">${prev()}<div class="meta">頭像預覽</div></div>
  <label>頭像</label><div class="chips"><button type="button" class="chip" aria-pressed="${d.av.type === 'ini'}" data-av="ini:">名字縮寫</button>${EM.map(e => `<button type="button" class="chip" aria-pressed="${d.av.type === 'emoji' && d.av.v === e}" data-av="emoji:${e}" aria-label="使用 ${e} 當頭像">${e}</button>`).join('')}<label class="chip" style="margin:0;cursor:pointer;font-weight:400">上傳照片<input type="file" accept="image/*" id="avf" hidden></label></div>
  <label for="p_name">名字（1–12 字）</label><input id="p_name" type="text" maxlength="12" data-k="name" value="${esc(d.name)}">
  <label for="p_bio">個人簡介</label><textarea id="p_bio" rows="2" maxlength="60" data-k="bio">${esc(d.bio)}</textarea>
  <label for="p_title">顯示的成就稱號</label><select id="p_title" data-k="titleId"><option value="">不顯示稱號</option>${un.map(a => `<option value="${a.id}" ${d.titleId === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select>
  <p class="note">只能選擇已解鎖的成就。</p>
  <div class="note" role="alert" style="color:var(--danger);min-height:18px">${esc(err)}</div>
  <div class="actions" style="gap:10px;margin-top:6px"><button class="btn" id="cl" style="flex:1">取消</button><button class="btn p" id="sv" style="flex:1">儲存</button></div>`;
        wire(sh, d, draw);
        sh.querySelectorAll('[data-av]').forEach(b => b.onclick = () => {const k = b.dataset.av.indexOf(':'); const ty = b.dataset.av.slice(0, k), v = b.dataset.av.slice(k + 1); d.av = ty === 'ini' ? {type: 'ini', v: ''} : {type: ty, v}; draw()});
        const f = sh.querySelector('#avf'); if (f) f.onchange = async () => {const file = f.files[0]; if (!file) return; const u = await new Promise(r => shrink(file, r, 240)); if (u) {d.av = {type: 'img', v: u}; draw()} };
        on(sh, 'cl', close);
        on(sh, 'sv', () => {
          const n = (d.name || '').trim(); if (!n) {err = '名字不能空白'; draw(); return }
          Object.assign(st.me, {name: n, bio: (d.bio || '').trim(), av: d.av, titleId: d.titleId || ''}); toast('個人資料已更新'); close(); render(true)
        });
        sh.scrollTop = top
      };
      draw()
    }
    /* 詳情 */
    /* 篩選面板 */
    function openFilter(key) {key = key || 'f';
      let d = JSON.parse(JSON.stringify(st[key])), cq = '';
      const bg = document.createElement('div'); bg.className = 'sheetbg'; bg.innerHTML = '<div class="sheet" role="dialog" aria-label="完整篩選面板"></div>'; $('#layer').appendChild(bg);
      const sh = bg.firstChild; bg.onclick = e => {if (e.target === bg) bg.remove()};
      const cp = (on, attr, label) => `<button class="chip" aria-pressed="${on}" ${attr}>${label}</button>`;
      const num = v => v === 'null' ? null : +v;
      const catChips = () => {const l = CATS.slice(1).filter(c => !cq || catKey(c).includes(catKey(cq))); return l.length ? l.map(c => cp(d.cats.includes(c), 'data-cat="' + esc(c) + '"', esc(c))).join('') : '<span class="note">找不到符合的類型</span>'};
      const bindCat = root => root.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {const c = b.dataset.cat; d.cats = d.cats.includes(c) ? d.cats.filter(x => x !== c) : [...d.cats, c]; draw()});
      const draw = () => {
        const n = S.filter(s => pass(s, d)).length;
        sh.innerHTML = `<h3>完整篩選</h3><p class="note">${key === 'f' ? '套用在美食滑卡' : '套用在總覽店家'}・符合條件的店家：${n} 家</p>
  <label>預算（單道餐點）</label><div class="chips">${[['不限', ''], ['100 元以下', '100'], ['150 元以下', '150'], ['200 元以下', '200']].map(([l, v]) => cp(d.max === v && d.min === '', 'data-max="' + v + '"', l)).join('')}</div>
  <div style="display:flex;gap:8px"><input type="number" id="fmin" placeholder="最低 NT$" aria-label="最低預算" value="${esc(d.min)}"><input type="number" id="fmax" placeholder="最高 NT$" aria-label="最高預算" value="${esc(d.max)}"></div>
  <label>餐點類型（可複選）</label><input type="search" id="fcq" placeholder="搜尋類型" aria-label="搜尋餐點類型" value="${esc(cq)}"><div class="chips" id="fcats">${catChips()}</div>
  <label>距離（步行）</label><div class="chips">${[[null, '不限'], [4, '4 分鐘內'], [6, '6 分鐘內'], [8, '8 分鐘內']].map(([v, l]) => cp(d.walk === v, 'data-walk="' + v + '"', l)).join('')}</div>
  <label>用餐情境</label><div class="chips">${[[null, '不限'], ...Object.keys(SC).filter(k => SC[k].length).map(k => [k, k])].map(([v, l]) => cp(d.scene === v, 'data-scene="' + v + '"', l)).join('')}</div>
  <label>推薦指數</label><div class="chips">${[[null, '不限'], [4.5, '4.5 以上'], [4.6, '4.6 以上'], [4.7, '4.7 以上'], [4.8, '4.8 以上']].map(([v, l]) => cp(d.rate === v, 'data-rate="' + v + '"', l)).join('')}</div>
  ${n === 0 ? '<p class="note" style="color:var(--err)">目前沒有符合的店家，請放寬條件。</p>' : ''}
  <div class="actions" style="gap:10px;margin-top:14px"><button class="btn" id="fclear" style="flex:1">清除條件</button><button class="btn p" id="fapply" style="flex:1">套用條件</button></div>`;
        sh.querySelectorAll('[data-max]').forEach(b => b.onclick = () => {d.max = b.dataset.max; d.min = ''; draw()});
        bindCat(sh); const fq = sh.querySelector('#fcq'); fq.oninput = () => {cq = fq.value; const box = sh.querySelector('#fcats'); box.innerHTML = catChips(); bindCat(box)};
        sh.querySelectorAll('[data-walk]').forEach(b => b.onclick = () => {d.walk = num(b.dataset.walk); draw()});
        sh.querySelectorAll('[data-scene]').forEach(b => b.onclick = () => {d.scene = b.dataset.scene === 'null' ? null : b.dataset.scene; draw()});
        sh.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => {d.rate = num(b.dataset.rate); draw()});
        sh.querySelector('#fmin').onchange = e => {d.min = e.target.value; draw()};
        sh.querySelector('#fmax').onchange = e => {d.max = e.target.value; draw()};
        sh.querySelector('#fclear').onclick = () => {d = blankF(); draw()};
        sh.querySelector('#fapply').onclick = () => {st[key] = d; if (key === 'f') buildDeck(false); bg.remove(); toast(fcount(d) ? '已套用篩選條件' : '已清除篩選條件'); render()}
      };
      draw()
    }
    /* 店家詳情：菜單、五維評分、評論與回覆 */
    /* 類別標籤 */
    function ctag(s) {return `<span class="ctag">${esc(s.cat)}</span>`}
    const gradC = s => `linear-gradient(150deg,${s.c[0]},${s.c[1]})`;
    /* 綜合評分：內建店家的示意評分（r0、n0）加上所有使用者推薦一起平均 */
    function recalc(s) {
      const rs = st.recs.filter(r => r.storeId === s.id), n0 = s.n0 || 0, n = n0 + rs.length; if (!n) return;
      const sum = k => rs.reduce((a, r) => a + (+r.sc[k] || 0), 0), d0 = (D[s.id] && D[s.id].d0) || [0, 0, 0, 0];
      s.cnt = n; s.rate = ((s.r0 || 0) * n0 + sum('overall')) / n;
      if (D[s.id]) D[s.id].dims = ['taste', 'value', 'portion', 'env'].map((k, i) => ((d0[i] || 0) * n0 + sum(k)) / n)
    }
    /* 所有推薦：使用者的推薦＋內建店家的示意推薦 */
    const SR = {};
    function seedRec(s) {
      if (SR[s.id]) return SR[s.id]; const d = (D[s.id] && D[s.id].d0) || [0, 0, 0, 0];
      return SR[s.id] = {id: 'S' + s.id, storeId: s.id, who: s.who, dish: s.dish, price: s.price, avg: s.price, sc: {taste: Math.round(d[0]), value: Math.round(d[1]), portion: Math.round(d[2]), env: Math.round(d[3]), overall: Math.round(s.r0)}, reason: s.dish + '是這間店的人氣餐點。', comment: '', foodPhotos: [], bizPhotos: [], date: '10/' + (10 + (parseInt(String(s.id).replace(/\D/g, ''), 10) || 1) % 20), likes: 0, seed: true}
    }
    const allRecs = () => [...st.recs, ...S.filter(s => !s.user && !(s.mine && st.recs.some(r => r.storeId === s.id))).map(seedRec)];
    const recById = id => allRecs().find(r => r.id === id);
    const authorOf = r => st.recs.includes(r) ? st.me.name : (r.who || '覓食小編');
    const recRevs = id => st.recRv[id] || (st.recRv[id] = []);
    function openRecDetail(rid) {const r = recById(rid); if (r) openDetail(r.storeId, rid)}
    function extraHTML(f, ex, sel) {
      const c = ex && sel ? contact(sel) : null;
      return `${ex ? '<h4 style="margin:16px 0 0">補充或更正店家資料（選填）</h4><p class="note" style="margin:2px 0 0">有填的欄位才會更新這間店的資料，菜單照片會加進店家菜單。</p>' : ''}<label for="f_tel">店家電話（選填）</label><input type="text" id="f_tel" data-k="tel" value="${esc(f.tel || '')}" placeholder="${esc(c ? c.tel : '例：02-2771-1234')}"><label for="f_hrs">營業時間（選填，可換行）</label><textarea id="f_hrs" rows="2" data-k="hrs" placeholder="${esc(c ? c.hrs.join(' / ') : '例：週一至週五 11:00–20:00')}">${esc(f.hrs || '')}</textarea>${phHTML(f, 'menuPhotos', '菜單照片', 6)}`
    }
    function recBlock(r, s) {
      const ph = r.foodPhotos[0] || s.fp;
      return `<div class="photo" style="background:${ph ? imgBg(ph) : gradC(s)};border-radius:18px;min-height:160px;margin-bottom:12px"><span class="tag">${esc(authorOf(r))}的推薦</span><span class="big">${esc(r.dish)}</span></div>
 <h3>${esc(r.dish)} ${ctag(s)}</h3><div class="meta" style="margin-bottom:8px">${esc(s.name)}　NT$${r.price}</div>
 <div class="panel"><div class="meta">平均消費 NT$${r.avg} / 人・${esc(r.date)}・讚 ${r.likes}</div>${r.foodPhotos.length > 1 ? `<div class="phs" style="margin-top:8px">${r.foodPhotos.slice(1).map(p => `<div class="ph" style="background:url('${p}') center/cover"></div>`).join('')}</div>` : ''}</div>
 <div class="panel"><h4>推薦指數</h4>${scSummary(r.sc)}</div>
 <div class="panel"><h4>推薦原因</h4><div>${esc(r.reason)}</div>${r.comment ? `<div class="meta" style="margin-top:6px">評語：${esc(r.comment)}</div>` : ''}</div>
 <button type="button" class="btn w" id="recStore">查看店家資訊</button>`}
    function storeItemHTML(s) {return `<div class="item"><button class="item" style="margin:0;padding:0;box-shadow:none;background:none;flex:1;min-width:0" data-open="${s.id}"><div class="thumb" style="background:${bgb(s)}">${(s.bp || s.fp) ? '' : esc(s.name.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)} ${ctag(s)}</div><div class="meta">${s.addr ? esc(s.addr) : '地址未提供'}</div><div class="meta">整體推薦 ${s.rate.toFixed(1)}（${s.cnt} 人）・步行 ${wk(s)}</div></div></button><button class="heart" data-fav="${s.id}" aria-pressed="${st.favs.has(s.id)}" aria-label="收藏${esc(s.name)}">${st.favs.has(s.id) ? '♥' : '♡'}</button></div>`}
    function recItemHTML(r) {const s = byId(r.storeId); return `<button class="item" data-ro="${r.id}">${recThumb(r, s)}<div class="t"><div class="n">${esc(r.dish)} ${ctag(s)}</div><div class="meta">${esc(s.name)}・${esc(authorOf(r))}推薦</div><div class="meta">NT$${r.price}</div><div class="meta">整體推薦 ${r.sc.overall}・讚 ${r.likes}</div></div></button>`}

    /* 電話與營業時間（暫時的示意資料；要改成真實資料，把該店 id 寫進 CONTACT 即可，例：R01:{tel:'02-2711-1234',hrs:['週一至週五　11:00–20:00','週六日　公休']}） */
    const CONTACT = {};
    const HRS = {
      '咖啡': ['每日　08:30–18:00'], '甜點': ['週二至週日　12:00–19:00', '週一　公休'], '飲料': ['每日　10:00–21:00'],
      '早餐': ['每日　06:30–14:00'], '火鍋': ['每日　11:30–14:30、17:00–22:00'],
      '牛肉麵': ['週一至週六　11:00–20:00', '週日　公休'], '麵食': ['週一至週六　11:00–20:00', '週日　公休'],
      '水餃包點': ['每日　10:30–20:30'], '台式小吃': ['每日　11:00–21:00'], '飯類': ['每日　11:00–20:30']
    };
    function contact(s) {
      const n = parseInt(String(s.id).replace(/\D/g, ''), 10) || 1;
      const g = s.user ? null : (CONTACT[s.id] || {tel: '02-2' + (700 + (n * 37) % 300) + '-' + (1000 + (n * 913) % 9000), hrs: HRS[s.cat] || ['每日　11:30–14:30、17:30–21:00']});
      if (!g && !s.tel && !s.hrs) return null;
      return {tel: s.tel || (g && g.tel) || '目前未提供', hrs: s.hrs ? String(s.hrs).split('\n') : (g ? g.hrs : ['目前未提供'])}
    }
    /* 菜單圖片的偵測在 js/photos.js（assets/images/menu/店家編號/1.jpg…） */
    function menuHTML(u) {
      if (!u.length) return '<div class="menuempty">菜單圖片準備中</div>';
      return `<div class="mwrap"><div class="mcar" tabindex="0" aria-label="菜單圖片，可左右滑動">${u.map((x, i) => `<img src="${x}" alt="菜單第 ${i + 1} 張，共 ${u.length} 張" data-i="${i}">`).join('')}</div>${u.length > 1 ? '<button type="button" class="mnav pv" aria-label="上一張">‹</button><button type="button" class="mnav nx" aria-label="下一張">›</button>' : ''}</div>${u.length > 1 ? `<div class="mdots" aria-hidden="true">${u.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}<span class="note">1 / ${u.length}</span></div>` : ''}`
    }
    function bindMenu(b) {
      const car = b.querySelector('.mcar'); if (!car) return;
      const dots = [...b.querySelectorAll('.mdots i')], cnt = b.querySelector('.mdots .note');
      const go = d => car.scrollBy({left: d * car.clientWidth, behavior: 'smooth'});
      const pv = b.querySelector('.pv'), nx = b.querySelector('.nx'); if (pv) pv.onclick = () => go(-1); if (nx) nx.onclick = () => go(1);
      car.onscroll = () => {const i = Math.round(car.scrollLeft / car.clientWidth); dots.forEach((d, k) => d.classList.toggle('on', k === i)); if (cnt) cnt.textContent = (i + 1) + ' / ' + dots.length};
      car.querySelectorAll('img').forEach(im => im.onclick = () => {const lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = `<img src="${im.src}" alt="${esc(im.alt)}"><button type="button" class="lbx" aria-label="關閉">×</button>`; lb.onclick = () => lb.remove(); $('#layer').appendChild(lb)})
    }
    function mountMenu(sh, id) {
      const put = u => {const b = sh.querySelector('#menuimgs'); if (b && b.dataset.id === id) {b.innerHTML = menuHTML([...u, ...((byId(id) || {}).menuPhotos || [])]); bindMenu(b)} };
      if (menuCache[id]) put(menuCache[id]); else findMenu(id).then(put)
    }

    function revs(id) {if (!st.rev[id]) st.rev[id] = D[id].rv.map(r => ({a: r[0], t: r[1], l: r[2], d: r[3], liked: false, re: [], mine: r[0] === '小瑜'})); return st.rev[id]}
    function openDetail(id, rid) {
      const bg = document.createElement('div'); bg.className = 'sheetbg'; bg.innerHTML = '<div class="sheet" role="dialog" aria-label="店家詳情"></div>'; $('#layer').appendChild(bg);
      const sh = bg.firstChild; bg.onclick = e => {if (e.target === bg) bg.remove()};
      const fill = () => {
        const s = byId(id), d = D[id], R = rid ? recById(rid) : null, list = R ? recRevs(rid) : revs(id), top = sh.scrollTop;
        const dims = [['口味', d.dims[0]], ['CP 值', d.dims[1]], ['份量', d.dims[2]], ['環境', d.dims[3]]];
        sh.innerHTML = `${R ? recBlock(R, s) : `<div class="photo" style="background:${bgb(s)};border-radius:18px;min-height:140px;margin-bottom:12px"><span class="big">${esc(s.name)}</span></div>
  <h3>${esc(s.name)} ${ctag(s)}</h3><div class="meta">步行 ${wk(s)}・${s.user ? '平均消費 NT$' + s.avg : '消費區間 NT$' + s.range}</div>
  <div class="panel"><div class="meta">${s.user ? '地址：' + esc(s.addr) + '（使用者提供，未驗證）' : (s.addr ? '地址：' + esc(s.addr) : '地址：目前未提供')}</div>${(c => c ? `<div class="meta">電話：${esc(c.tel)}</div><div class="meta">營業時間：<br>${c.hrs.map(esc).join('<br>')}</div>` : '<div class="meta">電話、營業時間：目前未提供</div>')(contact(s))}</div>
  <div class="panel"><h4>菜單</h4><div id="menuimgs" data-id="${id}"><div class="menuempty">菜單載入中…</div></div></div>
  <div class="panel"><h4>評分</h4><div style="display:flex;align-items:baseline;gap:8px"><span class="score">${s.rate.toFixed(1)}</span><span class="meta">整體推薦（${s.cnt} 人評分）</span></div>
  ${dims.map(([l, v]) => `<div class="dimrow"><span>${l}</span><div class="bar"><i style="width:${v / 5 * 100}%"></i></div><b>${v.toFixed(1)}</b></div>`).join('')}
  <p class="note">整體推薦與四個維度，都是綜合所有推薦這間店的人的評分計算而來。</p><button type="button" class="btn w" id="seeRecs">查看這間店的推薦（${allRecs().filter(r => r.storeId === s.id).length}）</button></div>`}
  <h4>評論（${list.length}）</h4>
  ${st.auth.in ? `<div class="panel"><label for="rvt" style="margin-top:0">寫下你的評論</label><textarea id="rvt" rows="2" placeholder="分享你的用餐心得"></textarea><p></p><button class="btn g w" id="rvgo">發表評論</button></div>` : `<div class="panel"><b>登入後才能發表評論</b><p class="meta" style="margin:4px 0 10px">訪客可以看評論，想留言、回覆或按讚請先登入。</p><button class="btn p w" id="rvlogin">登入／註冊</button></div>`}
  ${list.map((r, i) => `<div class="panel"><div class="rvh">${r.mine ? avHTML() : `<div class="av">${esc(r.a[0])}</div>`}<div><b>${esc(r.mine ? st.me.name : r.a)}</b><div class="meta">${esc(r.d)}</div></div></div><p style="margin:8px 0 0">${esc(r.t)}</p>
   <div class="rvact"><button class="chip" data-like="${i}" aria-pressed="${r.liked}">${r.liked ? '♥ 已按讚 ' + (r.l + 1) : '♡ 讚 ' + r.l}</button><button class="chip" data-rp="${i}">回覆 ${r.re.length}</button></div>
   ${r.re.map(x => `<div class="reply"><b>${esc(x.mine ? st.me.name : x.a)}</b>　${esc(x.t)}</div>`).join('')}
   ${st.replyOpen === (rid || id) + ':' + i ? `<div style="display:flex;gap:8px;margin-top:8px"><input type="text" id="rpt" placeholder="回覆 ${esc(r.mine ? st.me.name : r.a)}…" aria-label="回覆內容"><button class="btn p" data-send="${i}">送出</button></div>` : ''}</div>`).join('')}
  
  <div class="actions"><button class="btn g" id="dfav">${st.favs.has(id) ? '♥ 取消收藏' : '♡ 收藏'}</button><button class="btn" id="dask">問小覓</button><button class="btn" id="dclose">關閉</button></div>`;
        mountMenu(sh, id);
        sh.querySelectorAll('[data-like]').forEach(b => b.onclick = () => {if (!needLogin('按讚')) return; const r = list[+b.dataset.like]; r.liked = !r.liked; fill()});
        sh.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => {if (!needLogin('回覆評論')) return; const k = (rid || id) + ':' + b.dataset.rp; st.replyOpen = st.replyOpen === k ? null : k; fill(); const i = sh.querySelector('#rpt'); if (i) i.focus()});
        sh.querySelectorAll('[data-send]').forEach(b => b.onclick = () => {const v = sh.querySelector('#rpt').value.trim(); if (v.length < 2) {toast('回覆至少 2 個字'); return } list[+b.dataset.send].re.push({a: st.me.name, t: v, mine: true}); st.replyOpen = null; toast('已送出回覆'); fill()});
        const rg = sh.querySelector('#rvgo'); if (rg) rg.onclick = () => {const v = sh.querySelector('#rvt').value.trim(); if (v.length < 4) {toast('評論至少 4 個字'); return } list.unshift({a: st.me.name, t: v, l: 0, d: md(), liked: false, re: [], mine: true}); toast('評論已發表'); checkAch(); fill()};
        sh.querySelector('#dclose').onclick = () => bg.remove(); sh.querySelector('#dask').onclick = () => {bg.remove(); openChat(s.name + '怎麼樣？')};
        const sr = sh.querySelector('#seeRecs'); if (sr) sr.onclick = () => {bg.remove(); st.lm = 'rec'; st.q = s.name; st.fl = blankF(); st.tab = 'list'; render()};
        const rs = sh.querySelector('#recStore'); if (rs) rs.onclick = () => {bg.remove(); openDetail(id)};
        const rl = sh.querySelector('#rvlogin'); if (rl) rl.onclick = () => openAuth({mode: 'login', reason: '登入後才能發表評論'});
        sh.querySelector('#dfav').onclick = () => {if (!needLogin('收藏喜歡的店家')) return; toggleFav(id); bg.remove(); render()};
        sh.scrollTop = top
      };
      fill()
    }
    /* AI 助理（依示意資料篩選，不虛構） */
    const QS = ['想吃炸物', '有推薦的蛋糕嗎？', '100 元以下有什麼推薦？', '今天想吃麵食', '想喝咖啡，走路近一點', '我的護照還缺什麼？', '想找適合聚餐的店家'];
    const _txt = s => [s.name, s.dish, s.cat, ...(D[s.id] ? D[s.id].menu.map(m => m[0]) : [])].join(' ').replace(/炸彈/g, '');
    const AI_INT = [
      {w: /蛋糕/, label: '蛋糕', strong: /蛋糕|生乳捲|抹茶卷|布丁/, cats: ['甜點']},
      {w: /甜點|甜食|甜的|下午茶|點心|布丁|司康|紅豆餅|芋泥/, label: '甜點', strong: /蛋糕|布丁|捲|卷|司康|紅豆餅|芋泥|西米露/, cats: ['甜點', '咖啡']},
      {w: /炸|酥|脆|雞排|唐揚/, label: '炸物', id: 'fried', strong: /炸|唐揚|雞排|鹽酥/, cats: []},
      {w: /咖啡|拿鐵|手沖/, label: '咖啡', strong: /咖啡|拿鐵|手沖/, cats: ['咖啡']},
      {w: /飲料|飲品|喝|茶|奶/, label: '飲品', strong: /茶|奶|拿鐵|西米露/, cats: ['飲料', '咖啡']},
      {w: /牛肉/, label: '牛肉麵', strong: /牛肉/, cats: ['牛肉麵']},
      {w: /麵|拉麵|麵線/, label: '麵食', strong: /麵/, cats: ['麵食', '牛肉麵']},
      {w: /飯|丼|便當/, label: '飯類', strong: /飯|丼/, cats: ['飯類']},
      {w: /咖哩/, label: '咖哩', strong: /咖哩/, cats: ['咖哩']},
      {w: /日式|日本|拉麵|丼/, label: '日式料理', strong: /拉麵|丼|日式/, cats: ['日式料理']},
      {w: /義大利|義式|pasta|披薩/i, label: '義式料理', strong: /義大利|pasta/i, cats: ['義式料理']},
      {w: /泰|南洋|叻沙|異國|東南亞/, label: '異國料理', strong: /泰|叻沙/, cats: ['異國料理']},
      {w: /水餃|小籠|包子|湯包|煎包|包點/, label: '水餃包點', strong: /水餃|小籠|煎包|湯包/, cats: ['水餃包點']},
      {w: /小吃|盒子/, label: '小吃', strong: /盒子|垃圾麵|水煎包/, cats: ['台式小吃']},
      {w: /火鍋|鍋/, label: '火鍋', strong: /鍋/, cats: ['火鍋']},
      {w: /早餐|早午餐|早上/, label: '早餐', strong: /早餐|司康/, cats: ['早餐']},
      {w: /湯/, label: '有湯的', strong: /湯/, cats: []},
      {w: /聚餐|朋友|多人|慶祝/, label: '適合聚餐的', strong: /合菜|火鍋/, cats: ['火鍋', '中式合菜', '日式料理', '異國料理'], note: '座位數和包廂我這邊沒有資料，出發前記得先問問店家喔～'},
      {w: /不辣|不要辣|怕辣/, label: '不辣的', strong: /(?!)/, cats: ['甜點', '咖啡', '飲料', '水餃包點', '日式料理', '義式料理'], note: '辣度我沒有逐間確認，點餐前跟店家說一聲最保險喔～'}
    ];
    const it0 = s => /炸|唐揚|雞排|鹽酥/.test(_txt(s));
    function newCtx() {return {has: false, mode: 'search', its: [], pm: null, walk: null, minRate: null, hi: false, noFav: false, miss: [], shown: [], last: [], store: null, note: ''}}
    st.ctx = newCtx();
    const QR_MORE = ['換一批', '再便宜一點', '再近一點', '評分更高'];
    function answer(q) {
      const n = st.chat.filter(m => m.r === 'a').length, V = a => a[n % a.length], t = q.trim();
      let C = st.ctx;
      const out = (txt, ids, why, qr) => ({t: txt, ids: ids || [], why: why || {}, qr: qr || null});
      const lines = l => l.map(s => `・${s.name}｜${s.dish} NT$${s.price}｜步行 ${wk(s)}｜推薦 ${s.rate.toFixed(1)}`).join('\n');
      const tail = V(['點開卡片可以看詳情，也能直接按愛心收藏喔～', '想再縮小範圍，可以跟我說「再便宜一點」或「再近一點」！', '有喜歡的就點進去看看吧～']);
      const top3 = a => [...a].sort((x, y) => y.rate - x.rate).slice(0, 3);
      const whyOf = (s, c) => {
        if (c.mode === 'pass') return '補上護照「' + s.cat + '」的章';
        const p = [], tx = _txt(s);
        c.its.forEach(it => {if (it.strong.test(tx) || it.cats.includes(s.cat)) p.push('符合「' + it.label + '」')});
        if (c.pm) p.push('NT$' + s.price + '，在 ' + c.pm + ' 元內');
        if (c.walk) p.push('步行 ' + s.walk + ' 分鐘');
        if (s.rate >= 4.5) p.push('評分 ' + s.rate.toFixed(1));
        return '推薦原因：' + ([...new Set(p)].slice(0, 3).join('、') || ('整體推薦 ' + s.rate.toFixed(1) + '・步行 ' + wk(s)))
      };
      const whyMap = (l, c) => Object.fromEntries(l.map(s => [s.id, whyOf(s, c || C)]));
      function search(intro) {
        const its = C.its, isPass = C.mode === 'pass';
        const cond = [C.pm ? C.pm + ' 元以內' : '', C.walk ? '步行 ' + C.walk + ' 分鐘內' : '', C.minRate ? '評分 ' + C.minRate + ' 以上' : ''].filter(Boolean).join('、');
        const pre = C.note ? C.note + '（目前條件：' + (cond || '無') + '）\n' : cond ? `有把「${cond}」放進條件囉～\n` : ''; C.note = '';
        const pool = S.filter(s => (!isPass || C.miss.includes(s.cat)) && !(C.noFav && st.favs.has(s.id)) && (!C.pm || s.price <= C.pm) && (!C.walk || (s.walk != null && s.walk <= C.walk)) && (!C.minRate || s.rate >= C.minRate));
        const sc = s => {const tx = _txt(s); return its.reduce((a, it) => a + (it.strong.test(tx) ? 3 : 0) + (it.cats.includes(s.cat) ? 1 : 0), 0)};
        const rankIn = arr => {
          if (its.length) return arr.map(s => [s, sc(s)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || b[0].rate - a[0].rate).map(x => x[0]);
          const r = [...arr].sort(C.walk && !C.hi ? (a, b) => wkN(a) - wkN(b) : (a, b) => b.rate - a.rate);
          if (!isPass) return r; const seen = new Set(); return r.filter(s => !seen.has(s.cat) && seen.add(s.cat))
        };
        const lab = its.map(it => it.label).join('、'), note = its.map(it => it.note).filter(Boolean)[0];
        if (!pool.length) return out(pre + '條件有點嚴格，找不到店耶～可以放寬預算或距離，我再幫你找一次！', [], {}, ['放寬條件', '重新開始']);
        if (its.length === 1 && its[0].id === 'fried' && !S.some(it0)) {
          const soft = pool.filter(s => /煎包|盒子|紅豆餅/.test(_txt(s))), l = (soft.length ? soft : top3(pool)).slice(0, 5); C.last = l.map(s => s.id);
          return out(`${pre}炸物專賣店我這邊還沒收錄到耶～不過這幾間有酥酥脆脆的口感，可以先解解饞：\n${lines(l)}\n${tail}`, C.last, whyMap(l), QR_MORE)
        }
        const all = rankIn(pool);
        if (!all.length) {
          const all2 = cond && its.length ? rankIn(S) : [];
          if (all2.length) {const l2 = all2.slice(0, 5); C.last = l2.map(s => s.id); return out(`${pre}「${lab}」在「${cond}」的範圍內還沒有收錄耶～放寬一點的話有這些：\n${lines(l2)}\n${tail}`, C.last, whyMap(l2, Object.assign({}, C, {pm: null, walk: null, minRate: null})), ['放寬條件', '重新開始'])}
          const f = top3(pool); C.last = f.map(s => s.id);
          return out(`${pre}嗚～「${lab}」目前還沒收錄到合適的店耶。先給你幾間評分高的當參考，說不定有驚喜：\n${lines(f)}\n${tail}`, C.last, whyMap(f), QR_MORE)
        }
        let rem = all.filter(s => !C.shown.includes(s.id)), head = '';
        if (!rem.length) {C.shown = []; rem = all; head = '符合條件的店都介紹過囉，從頭再排一次～\n'}
        const l = rem.slice(0, 5); C.shown.push(...l.map(s => s.id)); C.last = l.map(s => s.id);
        const intro0 = intro || (isPass ? '這幾間可以幫你補上護照的章～' : its.length ? `${V(['想吃', '來找', '幫你翻翻小本本找'])}「${lab}」囉～共 ${all.length} 間${all.length > l.length ? '，先給你 ' + l.length + ' 間' : ''}：` : (C.hi ? '人氣高的店在這裡～' : '這幾間很適合你～'));
        return out(`${pre}${head}${intro0}\n${lines(l)}${note ? '\n' + note : ''}\n${tail}`, C.last, whyMap(l), QR_MORE)
      }
      if (/^(嗨|哈囉|你好|hi|hello|安安)/i.test(t)) return out('嗨嗨～我是小覓，北科的美食小幫手！想吃什麼、預算多少都可以跟我說，找完還能接著說「再便宜一點」「換一批」來縮小範圍 ✨');
      if (/謝/.test(t)) return out(V(['不客氣啦～吃得開心最重要！', '嘿嘿，能幫上忙我也好開心～']));
      if (/你是誰|你叫|你會什麼/.test(t)) return out('我是小覓～會依這個頁面收錄的店家，用餐點類型、預算、步行距離和評分幫你挑店，也會記得剛剛聊到的條件，還能看你的護照幫你挑還沒蓋的章喔！');
      if (/重新開始|重來|清除條件|全部重新/.test(t)) {st.ctx = newCtx(); return out('好，條件都清掉了～想吃什麼、預算多少，重新跟我說吧！')}
      if (/放寬/.test(t)) {
        if (!C.has) return out('目前還沒有條件可以放寬喔～先跟我說想吃什麼吧！');
        C.pm = null; C.walk = null; C.minRate = null; C.shown = []; C.note = '已放寬條件'; return search()
      }
      const named = S.find(s => t.includes(s.name));
      const sref = named || (C.store && /電話|營業時間|幾點|開到|有開|類似|同類|差不多|收藏這間|加入收藏|加到喜歡/.test(t) ? byId(C.store) : null);
      if (sref) {
        C.store = sref.id;
        if (/收藏這間|加入收藏|加到喜歡|收藏它/.test(t)) {toggleFav(sref.id, true); return out(st.favs.has(sref.id) ? '已把「' + sref.name + '」加入喜歡清單囉 ♥' : '要先登入才能收藏喔～登入後再跟我說一次！', [sref.id])}
        if (/類似|同類|差不多/.test(t)) {
          const l = S.filter(s => s.cat === sref.cat && s.id !== sref.id).sort((a, b) => b.rate - a.rate).slice(0, 4);
          return l.length ? out(`跟「${sref.name}」同屬「${sref.cat}」的還有這些：\n${lines(l)}\n${tail}`, l.map(s => s.id), Object.fromEntries(l.map(s => [s.id, '同屬「' + s.cat + '」・評分 ' + s.rate.toFixed(1)])), ['收藏這間']) : out('「' + sref.cat + '」這個類型目前只收錄「' + sref.name + '」這一間耶～')
        }
        if (/電話|營業時間|幾點|開到|有開/.test(t)) {const c = contact(sref); return out(c ? sref.name + '\n電話：' + c.tel + '\n營業時間：' + c.hrs.join('、') + '\n出發前記得跟店家確認喔～' : sref.name + '的電話和營業時間目前還沒有資料耶～', [sref.id], {}, ['附近還有類似的店嗎？', '收藏這間'])}
        if (named) {
          const d = D[sref.id], dn = ['口味', 'CP 值', '份量', '環境'], mx = Math.max(...d.dims), bi = d.dims.indexOf(mx), c = contact(sref);
          return out(`${sref.name}（${sref.cat}）\n招牌：${sref.dish} NT$${sref.price}\n${sref.user ? '平均消費 NT$' + sref.avg : '消費區間 NT$' + sref.range}・步行 ${wk(sref)}\n整體推薦 ${sref.rate.toFixed(1)}（${sref.cnt} 人）・${dn[bi]}最高 ${mx.toFixed(1)}${c ? '\n營業時間：' + c.hrs.join('、') : ''}\n營業時間為示意資料，出發前記得跟店家確認喔～`, [sref.id], {[sref.id]: '招牌：' + sref.dish}, ['附近還有類似的店嗎？', '電話', '收藏這間'])
        }
      }
      if (/沒吃過|沒蓋|護照|集章|蓋章|還缺|幫我挑|隨便|不知道吃什麼|推薦我|挑戰/.test(t)) {
        const sm = stampMap(), miss = passCats().filter(c => !sm[c]), gn = st.auth.in ? '' : '（登入後，推薦店家才會幫你蓋章喔）\n';
        st.ctx = C = newCtx(); C.has = true;
        if (miss.length) {C.mode = 'pass'; C.miss = miss; return search(gn + '你的護照還缺 ' + miss.length + ' 個章（' + miss.slice(0, 6).join('、') + (miss.length > 6 ? '…' : '') + '）。這幾間可以去吃、推薦後蓋章：')}
        C.hi = true; C.noFav = true; return search(gn + '你的護照每一章都集到了！給你幾間評分高、還沒收藏的店：')
      }
      const its = AI_INT.filter(it => it.w.test(t));
      const more = /換一批|換別的|還有嗎|還有別的|其他的|別的|再來|更多/.test(t), cheaper = /更便宜|再便宜|便宜一點|便宜點|再省/.test(t), closer = /更近|再近|近一點|近點/.test(t), better = /更高分|評分更高|更好評|評價更高|再高/.test(t);
      if ((more || cheaper || closer || better) && C.has) {
        const notes = [];
        if (its.length) {C.its = its; C.shown = []; C.mode = 'search'; C.miss = []}
        if (cheaper) {const cap = C.pm || Math.max(...C.last.map(i => (byId(i) || {price: 200}).price), 60); C.pm = Math.max(30, Math.floor(cap * 0.8 / 5) * 5); notes.push('預算降到 ' + C.pm + ' 元以內'); C.shown = []}
        if (closer) {const ws = C.last.map(i => (byId(i) || {}).walk).filter(w => w != null), cur = C.walk || (ws.length ? Math.max(...ws) : 8); C.walk = Math.max(3, cur - 2); notes.push('步行縮到 ' + C.walk + ' 分鐘內'); C.shown = []}
        if (better) {C.minRate = Math.min(4.8, +((C.minRate || 4.4) + 0.1).toFixed(1)); C.hi = true; notes.push('只看評分 ' + C.minRate + ' 以上'); C.shown = []}
        C.note = notes.length ? '好的，' + notes.join('、') : '換一批來囉';
        return search()
      }
      if ((more || cheaper || closer || better) && !its.length) return out('我們還沒開始找喔～先跟我說想吃什麼（例如麵、蛋糕、咖啡）、預算或距離，我再幫你縮小範圍！', [], {}, QS);
      let pm = null; const mm = t.match(/(\d{2,4})\s*(元|塊)?\s*(以下|以內|之內|內)?/); if (mm && (mm[2] || mm[3] || /預算|NT/i.test(t))) pm = +mm[1];
      if (!pm && /便宜|平價|省錢|學生價/.test(t)) pm = 100;
      const near = /很近|近一點|近的|走路|不想走|步行/.test(t), hi = /高評價|好評|評分|人氣|最好吃|最推/.test(t);
      if (its.length || hi || near || pm) {
        const carry = C.has && !its.length && /^(那|再|改|換|如果|可是|但|只要|只看)/.test(t);
        if (carry) {C.pm = pm || C.pm; if (near) C.walk = C.walk || 6; if (hi) C.hi = true; C.shown = []}
        else {st.ctx = C = newCtx(); C.has = true; C.its = its; C.pm = pm; C.walk = near ? 6 : null; C.hi = hi}
        return search()
      }
      const toks = [...new Set((t.replace(/推薦|想吃|想要|有沒有|有什麼|什麼|附近|今天|一下|可以|嗎|呢|的|店|家|吃|要/g, '').match(/[一-龥A-Za-z]{2,}/g) || []))];
      const hit = S.filter(s => toks.some(k => _txt(s).toLowerCase().includes(k.toLowerCase()))).slice(0, 5);
      if (hit.length) return out(`找到跟「${toks.join('、')}」有關的店囉～\n${lines(hit)}\n${tail}`, hit.map(s => s.id), Object.fromEntries(hit.map(s => [s.id, '名稱或餐點和你說的關鍵字有關'])));
      if (/宵夜|深夜|半夜/.test(t)) return out('宵夜或深夜有沒有開我沒辦法確認，出發前記得先跟店家確認喔！');
      const f = top3(S); return out('這題我還答不出來耶～可以跟我說想吃的類型（例如炸物、蛋糕、麵、咖啡）、預算或距離，我馬上去找！先給你幾間評分高的店：\n' + lines(f), f.map(s => s.id), whyMap(f, newCtx()))
    }
    function openChat(pre) {
      const bg = document.createElement('div'); bg.className = 'sheetbg';
      bg.innerHTML = `<div class="sheet" role="dialog" aria-label="AI 美食助理" style="min-height:60%"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">小覓・AI 美食助理</h3><button class="chip" id="cclear">清除對話</button></div><p class="note">我只依這個頁面收錄的店家資料回答，營業時間為示意資料，出發前記得跟店家確認喔～</p><div id="log"></div><div class="q" id="qs"></div><div style="display:flex;gap:8px"><input type="text" id="ci" placeholder="例：想吃蛋糕、150 元以內的麵" aria-label="輸入問題"><button class="btn p" id="send">送出</button></div><p></p><button class="btn w" id="cclose">關閉</button></div>`;
      $('#layer').appendChild(bg);
      const sheet = bg.querySelector('.sheet'), log = bg.querySelector('#log'), qs = bg.querySelector('#qs'); let busy = false;
      const welcome = () => ({r: 'a', t: '嗨嗨～我是小覓，北科的美食小幫手！想吃炸物、蛋糕、麵食還是咖啡都可以問我，也可以跟我說預算和距離。找完還能接著說「再便宜一點」「換一批」，或問「我的護照還缺什麼？」喔～', ids: null, qr: null});
      if (!st.chat.length) st.chat.push(welcome());
      const itemH = (i, why) => {
        const s = byId(i); if (!s) return '';
        return `<div class="item"><button class="item" style="margin:0;padding:0;box-shadow:none;background:none;flex:1;min-width:0" data-o="${i}"><div class="thumb" style="background:${grad(s)}">${s.fp ? '' : esc(s.dish.slice(0, 2))}</div><div class="t"><div class="n">${esc(s.name)} ${ctag(s)}</div><div class="meta">${esc(s.dish)} NT$${s.price}</div>${why ? `<div class="meta">${esc(why)}</div>` : ''}</div></button><button class="heart" data-cf="${i}" aria-pressed="${st.favs.has(i)}" aria-label="收藏${esc(s.name)}">${st.favs.has(i) ? '♥' : '♡'}</button></div>`
      };
      const draw = keep => {
        const top = sheet.scrollTop;
        log.innerHTML = st.chat.map(m => `<div class="msg ${m.r}">${esc(m.t)}</div>${m.ids ? m.ids.map(i => itemH(i, m.why && m.why[i])).join('') : ''}`).join('');
        if (busy) log.insertAdjacentHTML('beforeend', '<div class="msg a typing" role="status" aria-label="小覓輸入中"><i></i><i></i><i></i></div>');
        const last = [...st.chat].reverse().find(m => m.r === 'a'), qr = (!busy && last && last.qr) ? last.qr : QS;
        qs.innerHTML = qr.map(x => `<button class="chip">${esc(x)}</button>`).join('');
        qs.querySelectorAll('.chip').forEach(b => b.onclick = () => ask(b.textContent));
        log.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {bg.remove(); openDetail(b.dataset.o)});
        log.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => {toggleFav(b.dataset.cf); render(true); draw(true)});
        sheet.scrollTop = keep ? top : 1e5
      };
      const ask = q => {
        if (!q.trim() || busy) return; busy = true; st.chat.push({r: 'u', t: q}); draw();
        const us = log.querySelectorAll('.msg.u'); if (us.length) us[us.length - 1].classList.add('in');
        setTimeout(() => {const a = answer(q); st.chat.push({r: 'a', t: a.t, ids: a.ids, why: a.why, qr: a.qr}); busy = false; draw(); const as = log.querySelectorAll('.msg.a'); if (as.length) as[as.length - 1].classList.add('in')}, 650)
      };
      bg.querySelector('#send').onclick = () => {const i = bg.querySelector('#ci'); ask(i.value); i.value = ''};
      bg.querySelector('#ci').onkeydown = e => {if (e.key === 'Enter') {e.preventDefault(); bg.querySelector('#send').click()} };
      bg.querySelector('#cclear').onclick = () => {if (busy) return; st.chat = [welcome()]; st.ctx = newCtx(); draw()};
      bg.querySelector('#cclose').onclick = () => bg.remove(); bg.onclick = e => {if (e.target === bg) bg.remove()};
      draw(); if (pre) ask(pre)
    }
    function render(keep) {pruneCats(); const tc = st._pt !== st.tab; st._pt = st.tab; const top = keep ? $('#main').scrollTop : 0; renderHeader(); renderNav(); ({swipe: renderSwipe, list: renderList, add: () => st.auth.in ? renderAdd() : renderLock('add'), me: () => st.auth.in ? renderMe() : renderLock('me')})[st.tab](); $('#main').scrollTop = top; if (tc) {const m = $('#main'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); setTimeout(() => m.classList.remove('enter'), 900); const cb = $('#nav [aria-current]'); if (cb) cb.classList.add('hop'); if (st.tab === 'me' && st.auth.in) countUp(m)}}
    st.me.av = {type: 'ini', v: ''};
    S[0].mine = true;
    st.recs = [
      {id: 'U' + (++uid), storeId: 'R01', dish: '番茄高麗菜蛋炒飯', price: 100, avg: 110, sc: {taste: 5, value: 4, portion: 4, env: 4, overall: 5}, reason: '蛋香和番茄的酸甜很搭，份量夠一餐。', comment: '', foodPhotos: [], bizPhotos: [], date: '11/01', likes: 8, attached: true},
      {id: 'U' + (++uid), storeId: 'R08', dish: '芋頭牛奶', price: 75, avg: 80, sc: {taste: 4, value: 5, portion: 4, env: 3, overall: 4}, reason: '下課順路買，份量剛好。', comment: '', foodPhotos: [], bizPhotos: [], date: '11/09', likes: 6, attached: true}];
    S.forEach(s => {s.r0 = s.rate; s.n0 = s.cnt; if (D[s.id]) D[s.id].d0 = [...D[s.id].dims]}); S.forEach(recalc);
    st.favs.add('R05'); st.favMeta.R05 = {note: '下課順路可以買。', status: '吃過了・想再吃'};
    st.skips.add('R07'); st.hidden.add('R07');
    st.hist = [{id: 'R05', act: 'like', when: '11/20'}, {id: 'R07', act: 'skip', when: '11/20'}];
    st.stamps = new Set(Object.keys(stampMap()));
    st.unl = new Set(unlocked().map(a => a.id));
    st.notes = [
      {id: ++uid, type: 'like', text: '阿哲 喜歡你推薦的「番茄高麗菜蛋炒飯」', when: '今天 10:42', read: false, go: {store: 'R01'}},
      {id: ++uid, type: 'store', text: '店家資料更新，目前收錄 ' + S.length + ' 家北科周邊店家', when: '今天 09:00', read: false, go: 'swipe'},
      {id: ++uid, type: 'title', text: '推薦 5 家店、發表 5 則評論就能解鎖「北科美食通」，到稱號頁看進度', when: '昨天', read: false, go: 'title'},
      {id: ++uid, type: 'sys', text: '歡迎使用北科覓食，推薦、評論與獲得的讚都會累積稱號進度', when: '11/20', read: true, go: 'title'}];
    $('#bell').onclick = openNotes;
    const _restored = loadSess();
    $('#who').onclick = () => {if (st.auth.in) {st.tab = 'me'; render()} else openAuth({mode: 'login'})};
    buildDeck(false); $('#fab').onclick = () => openChat(); render();
    loadStorePhotos().then(n => {if (n) render(true)}).catch(() => { });
    if (!_restored) openAuth({mode: 'login', first: true});