// Desenha uma tela criada no RetroHub Designer. Os jogos e consoles entram nas "grades"; o resto é livre.
import { h } from '../app/dom.js';
import { toast } from '../components/modal.js';

// Estado de lógica durante a sessão: variáveis e itens mostrados/escondidos/textos trocados por blocos.
const vars = new Map();
const rt = { hide: new Map(), text: new Map() };
const sleep = s => new Promise(r => setTimeout(r, s * 1000));

const rnd = () => Math.random().toString(36).slice(2, 8);
const isVideo = u => /\.(mp4|webm)(\?|$)/i.test(u || '');
const tok = (t, ctx) => (t || '').replace(/\{(nome|console|tamanho)\}/g, (_, k) => ({ nome: ctx.game?.name || '', console: ctx.console?.shortName || '', tamanho: ctx.game ? `${Math.round(ctx.game.size / 1048576)} MB` : '' }[k]));
const box = it => `border-radius:${it.radius || 0}px${it.bg ? `;background:${it.bg};padding:0 14px;box-sizing:border-box` : ''}`;
const common = it => `${it.alpha < 100 ? `;opacity:${it.alpha / 100}` : ''}${it.bw ? `;border:${it.bw}px solid ${it.bc};box-sizing:border-box` : ''}`;
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a / 100})`;
const grids = p => p.items.filter(i => i.type === 'grid');
const fillers = items => items.filter(i => i.type === 'grid' || i.type === 'slot').sort((a, b) => a.y - b.y || a.x - b.x);
const capOf = p => p.items.reduce((n, i) => n + (i.type === 'grid' ? i.cols * i.rows : i.type === 'slot' ? 1 : 0), 0);

/** Repete a última página com grade até caberem todos os itens. */
function expand(def, n) {
  const pages = def.pages.slice();
  if (def.mode === 'scroll') return pages.slice(0, 1);
  const cap = ps => ps.reduce((t, p) => t + capOf(p), 0);
  const model = [...pages].reverse().find(p => capOf(p));
  for (let k = 2; model && cap(pages) < n && pages.length < 200; k++)
    pages.push({ ...structuredClone(model), id: `${model.id}-${rnd()}`, name: `${model.name} ${k}` });
  return pages;
}

function place(def, page, list, from) {
  let { w, h: hh } = def;
  const items = structuredClone(page.items);
  let next = from;
  const scroll = def.mode === 'scroll';
  for (const g of fillers(items)) {
    if (g.type === 'slot') { g.cells = next < list.length ? [{ x: g.x, y: g.y, w: g.w, h: g.h, it: list[next++] }] : g.empty === 'hide' ? [] : [{ x: g.x, y: g.y, w: g.w, h: g.h, it: null }]; continue; }
    let { cols, rows } = g;
    const left = list.length - next;
    if (scroll && def.direction === 'vertical') rows = Math.max(1, Math.ceil(list.length / cols));
    if (scroll && def.direction === 'horizontal') cols = Math.max(1, Math.ceil(list.length / rows));
    let cw = (g.w - g.gap * (cols - 1)) / cols, ch = (g.h - g.gap * (rows - 1)) / rows;
    if (scroll && def.direction === 'vertical') { cw = (g.w - g.gap * (cols - 1)) / cols; ch = cw / g.ratio; }
    if (scroll && def.direction === 'horizontal') { ch = (g.h - g.gap * (rows - 1)) / rows; cw = ch * g.ratio; }
    const gw = cols * cw + (cols - 1) * g.gap, gh = rows * ch + (rows - 1) * g.gap;
    const dx = gw - g.w, dy = gh - g.h;
    g.cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const free = next >= list.length;
      if (free && g.empty === 'hide') continue;
      g.cells.push({ x: g.x + c * (cw + g.gap), y: g.y + r * (ch + g.gap), w: cw, h: ch, it: free ? null : list[next++] });
    }
    if (scroll && dy > 0 && def.direction === 'vertical') { for (const o of items) if (o !== g && o.y >= g.y + g.h) o.y += dy; hh += dy; }
    if (scroll && dx > 0 && def.direction === 'horizontal') { for (const o of items) if (o !== g && o.x >= g.x + g.w) o.x += dx; w += dx; }
    g.w = gw; g.h = gh;
    void left;
  }
  return { items, w, h: hh, next };
}

export function renderDesign(def, ctx) {
  const list = ctx.list || [];
  const pages = expand(def, list.length);
  const el = h('div', { class: `dview ${def.mode === 'scroll' ? `scroll-${def.direction}` : 'paged'}` });
  let index = ctx.start || 0;
  const flip = n => { if (pages.length > 1) { index = (index + n + pages.length) % pages.length; draw(); } };
  const goto = id => { const i = pages.findIndex(p => p.id === id); if (i >= 0) { index = i; draw(); } };
  const vis = id => { const n = el.querySelector(`[data-iid="${CSS.escape(id)}"]`); if (n) n.style.display = rt.hide.get(id) ? 'none' : ''; };
  const runBlocks = async (list, budget = { n: 0 }) => {
    for (const b of list || []) {
      if (budget.n++ > 400 || !el.isConnected) return;
      const a = { screen: 'screen', console: 'console', game: 'game', os: 'os' };
      if (a[b.t]) act(a[b.t], { target: b.target });
      else if (b.t === 'home') act('home'); else if (b.t === 'back') act('back');
      else if (b.t === 'page') { if (b.target === 'next') flip(1); else if (b.target === 'prev') flip(-1); else goto(b.target); }
      else if (b.t === 'wait') await sleep(b.sec);
      else if (b.t === 'toast') toast(b.text || '');
      else if (b.t === 'show' || b.t === 'hide' || b.t === 'toggle') { const now = rt.hide.has(b.item) ? rt.hide.get(b.item) : !!el.querySelector(`[data-iid="${CSS.escape(b.item)}"]`)?.style.display; rt.hide.set(b.item, b.t === 'toggle' ? !now : b.t === 'hide'); vis(b.item); }
      else if (b.t === 'text') { rt.text.set(b.item, b.text); const n = el.querySelector(`[data-iid="${CSS.escape(b.item)}"]`); if (n) n.textContent = tok(b.text, ctx); }
      else if (b.t === 'set') vars.set(b.name, b.value);
      else if (b.t === 'if') { const eq = (vars.get(b.name) ?? '') === b.value; await runBlocks((b.op === '!=' ? !eq : eq) ? b.then : b.else, budget); }
      else if (b.t === 'repeat') for (let i = 0; i < b.n; i++) await runBlocks(b.body, budget);
    }
  };
  const act = (a, it = {}) => {
    if (a === 'blocks') return void runBlocks(it.blocks);
    if (a === 'screen') ctx.actions?.screen?.(it.target); else if (a === 'console') ctx.actions?.console?.(it.target); else if (a === 'game') ctx.actions?.game?.(it.target); else if (a === 'os') ctx.actions?.os?.(it.target);
    else if (a === 'next') flip(1); else if (a === 'prev') flip(-1);
    else if (a === 'home') ctx.actions?.home?.(); else if (a === 'back') ctx.actions?.back?.(); else if (a === 'play') ctx.actions?.play?.();
    else if (a.startsWith('page:')) goto(a.slice(5));
  };

  function draw() {
    const page = pages[index];
    // Quantos itens as páginas anteriores usaram.
    let from = 0;
    for (let i = 0; i < index; i++) from += capOf(pages[i]);
    const L = place(def, page, list, from);
    const canvas = h('div', { class: 'dcanvas', style: `width:${L.w}px;height:${L.h}px;background:${page.color}` });
    if (page.url) canvas.append(isVideo(page.url)
      ? h('video', { class: 'dbg', src: page.url, autoplay: true, loop: true, muted: true, playsInline: true })
      : h('img', { class: 'dbg', src: page.url, alt: '' }));
    for (const it of L.items) {
      const hid = rt.hide.has(it.id) ? rt.hide.get(it.id) : it.hidden;
      if (hid && !it.blocks && !(def.onOpen?.length) && !['text', 'button', 'image', 'shape', 'video'].includes(it.type)) continue;
      const style = `${hid ? 'display:none;' : ''}left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px${it.rot ? `;transform:rotate(${it.rot}deg)` : ''}${common(it)}`;
      const text = `font-size:${it.size}px;color:${it.color};font-weight:${it.bold ? 800 : 400};justify-content:${{ left: 'flex-start', center: 'center', right: 'flex-end' }[it.align] || 'flex-start'};text-align:${it.align}`;
      let node = null;
      if (it.type === 'image') node = it.url ? h('img', { class: 'ditem', src: it.url, alt: '', style: `${style};object-fit:${it.fit};border-radius:${it.radius || 0}px` }) : null;
      else if (it.type === 'video') node = it.url ? h('video', { class: 'ditem', src: it.url, autoplay: true, loop: true, muted: true, playsInline: true, style: `${style};object-fit:${it.fit};border-radius:${it.radius || 0}px` }) : null;
      else if (it.type === 'text' || it.type === 'title') node = h('div', { class: 'ditem dtext', style: `${style};${text};${box(it)}` }, tok(it.type === 'title' ? (it.text || '{nome}') : it.text, ctx));
      else if (it.type === 'description') node = h('div', { class: 'ditem ddesc', style: `${style};${text};${box(it)}` }, ctx.game?.description || it.text || '');
      else if (it.type === 'shape') node = h('div', { class: 'ditem', style: `${style};border-radius:${it.shape === 'ellipse' ? '50%' : `${it.radius || 0}px`};background:${it.fill2 ? `linear-gradient(${it.angle}deg,${it.fill},${it.fill2})` : it.fill}` });
      else if (it.type === 'button' || it.type === 'play') {
        const img = it.url && !isVideo(it.url);
        node = h('button', { type: 'button', class: 'ditem dbtn', style: `${style};${text};${img ? `background:url("${it.url}") center/100% 100% no-repeat` : `background:${it.fill}`};border-radius:${it.radius}px;justify-content:center`, onclick: () => act(it.action, it) }, tok(it.text || (it.type === 'play' && !img ? '▶ Jogar' : ''), ctx));
      } else if (it.type === 'cover') {
        node = ctx.game?.coverUrl ? h('img', { class: 'ditem', src: ctx.game.coverUrl, alt: '', style: `${style};object-fit:${it.fit};border-radius:${it.radius}px` })
          : h('div', { class: 'ditem dletters', style }, (ctx.game?.name || '').slice(0, 2).toUpperCase());
      } else if (it.type === 'trailer') {
        node = ctx.game?.trailerUrl ? h('video', { class: 'ditem', src: ctx.game.trailerUrl, controls: true, muted: true, autoplay: true, loop: true, preload: 'metadata', playsInline: true, style: `${style};background:#000;object-fit:contain;border-radius:${it.radius || 0}px` }) : null;
      } else if (it.type === 'grid' || it.type === 'slot') {
        for (const c of it.cells) {
          const x = c.it;
          if (!x) { // capa sem jogo
            canvas.append(h('div', { class: 'dcell dempty', style: `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;border-radius:${it.radius}px;background:${rgba(it.ef, it.ea)}${it.rot ? `;transform:rotate(${it.rot}deg)` : ''}${common(it)}` },
              it.empty === 'image' && it.url ? h('img', { src: it.url, alt: '', style: `object-fit:${it.fit}` }) : null,
              it.overlayUrl ? h('img', { class: 'doverlay', src: it.overlayUrl, alt: '' }) : null));
            continue;
          }
          canvas.append(h('button', { type: 'button', class: 'dcell', style: `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;border-radius:${it.radius}px${it.rot ? `;transform:rotate(${it.rot}deg)` : ''}${common(it)}`, 'aria-label': x.label, onclick: (it.click === 'launch' && x.play) || (it.click === 'details' && x.open) || x.click },
            x.img ? h('img', { src: x.img, alt: '', style: `object-fit:${it.fit}`, onerror: e => e.target.remove() }) : h('span', { class: x.plus ? 'dplus' : 'dletters' }, x.plus ? '+' : x.label.slice(0, 2).toUpperCase()),
            it.overlayUrl ? h('img', { class: 'doverlay', src: it.overlayUrl, alt: '' }) : null,
            it.names ? h('span', { class: `dname np-${it.namePos || 'bottom'}`, style: `font-size:${it.nameSize || Math.max(12, Math.min(26, c.w / 9))}px` }, x.label) : null));
        }
      }
      if (node) { node.dataset.iid = it.id; if (rt.text.has(it.id) && (it.type === 'text' || it.type === 'button')) node.textContent = tok(rt.text.get(it.id), ctx); canvas.append(node); }
    }
    const stage = h('div', { class: 'dstage' }, canvas);
    const fit = () => {
      const width = el.clientWidth || el.parentElement?.clientWidth || 1000, avail = Math.max(240, innerHeight - (ctx.reserve ?? 140));
      const s = def.mode === 'scroll' ? (def.direction === 'vertical' ? width / L.w : avail / L.h) : Math.min(width / L.w, avail / L.h);
      canvas.style.transform = `scale(${s})`;
      stage.style.width = `${L.w * s}px`; stage.style.height = `${L.h * s}px`;
    };
    el.replaceChildren(stage);
    if (def.mode !== 'scroll' && pages.length > 1 && !L.items.some(i => i.type === 'button' && /^(next|prev|page:)/.test(i.action)))
      el.append(h('div', { class: 'dpager' }, pages.map((q, i) => h('button', { type: 'button', class: `btn${i === index ? ' primary' : ''}`, onclick: () => { index = i; draw(); } }, q.name))));
    new ResizeObserver(fit).observe(el);
    fit();
  }
  el.flip = flip;
  draw();
  if (def.onOpen?.length) setTimeout(() => runBlocks(def.onOpen), 0);
  return el;
}
