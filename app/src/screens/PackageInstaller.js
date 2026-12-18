import { h, button, empty } from '../app/dom.js';
import { api, call, store } from '../app/store.js';
import { modal, toast } from '../components/modal.js';
import { ConsoleCard } from '../components/ConsoleCard.js';
import { pathField, field } from './ConsoleDetails.js';
import { PRESETS } from '../themes/presets.js';

const STEPS = ['Origem', 'Identificação', 'Prévia', 'Emulador', 'ROMs', 'Revisão', 'Instalação'];
let progressBar = null;
api.on('install:progress', p => { if (progressBar) progressBar.value = p.total ? p.done / p.total : 1; });

export function install() {
  let step = 0, info = null, installing = false;
  const data = { exe: '', romDir: '', choice: 'update', trusted: false };
  const m = modal('Adicionar emulador', { wide: true, onClose: () => { if (installing) call('packs:cancel'); } });

  const header = () => h('ol', { class: 'steps' }, STEPS.map((s, i) => h('li', { class: i === step ? 'on' : i < step ? 'done' : '' }, s)));
  const show = (body, foot = []) => { m.body.replaceChildren(header(), ...[body].flat().filter(Boolean)); m.foot.replaceChildren(...foot); };
  const nav = (next, label = 'Continuar') => [button('← Voltar', () => { step--; screens[step](); }), button(label, next, 'primary')];
  const go = n => { step = n; screens[n](); };

  async function open(dir) {
    const p = await call('packs:preview', { dir });
    if (!p) return;
    info = p;
    Object.assign(data, { exe: '', romDir: '', choice: 'update', trusted: false });
    go(1);
  }
  async function search(root, results) {
    results.replaceChildren(h('p', {}, 'Procurando pacotes…'));
    const found = await call('packs:find', { path: root });
    if (!found) return results.replaceChildren();
    if (!found.length) return results.replaceChildren(empty('Pacote não encontrado', `Nenhum manifest.json em ${root}`));
    results.replaceChildren(h('div', { class: 'list' }, found.map(f => f.error
      ? h('div', { class: 'item bad' }, h('strong', {}, 'Pacote inválido'), h('span', {}, f.error), h('small', {}, f.dir))
      : h('button', { type: 'button', class: 'item', onclick: () => open(f.dir) }, h('strong', {}, f.name), h('small', {}, f.dir)))));
  }

  const screens = [
    // 1. Origem
    () => {
      const results = h('div');
      show([
        h('p', {}, 'De onde vem o console?'),
        h('div', { class: 'row' },
          button('Detectar pendrive', async () => {
            results.replaceChildren(h('p', {}, 'Procurando dispositivos…'));
            const drives = await call('drives:list');
            if (!drives?.length) return results.replaceChildren(empty('Pendrive não encontrado', 'Conecte o pendrive e tente de novo, ou selecione a pasta manualmente.'));
            results.replaceChildren(h('p', {}, 'Confirme o dispositivo:'), h('div', { class: 'list' }, drives.map(d =>
              h('button', { type: 'button', class: 'item', onclick: () => search(d.path, results) },
                h('strong', {}, d.name), h('span', {}, d.path), h('small', {}, 'Clique para confirmar e procurar pacotes')))));
          }, 'primary'),
          button('Selecionar pasta', async () => { const dir = await call('packs:pickFolder'); if (dir) search(dir, results); }),
          button('Pacote .zip', async () => { const r = await call('packs:importZip'); if (r?.consoles) { toast('Console instalado.'); m.close(); } }),
          button('Criar manualmente', manual)),
        results
      ]);
    },
    // 2. Identificação
    () => {
      const c = info.console;
      show([
        h('div', { class: 'split' }, info.urls.icon ? h('img', { class: 'thumb', src: info.urls.icon, alt: '' }) : null,
          h('div', {}, h('h3', {}, c.name), h('p', {}, c.description || 'Sem descrição.'), h('p', {}, `Fabricante: ${c.manufacturer || '—'} · Versão: ${c.version}`), h('p', { class: 'path' }, info.dir))),
        info.warnings.map(w => h('p', { class: 'warn' }, w)),
        info.existing ? field(`Já existe um console com este id (versão ${info.existing.version}). O que fazer?`,
          h('select', { onchange: e => { data.choice = e.target.value; } },
            h('option', { value: 'update' }, 'Atualizar (mantém minhas configurações)'),
            h('option', { value: 'replace' }, 'Substituir (volta às configurações do pacote)'))) : null
      ], [button('Cancelar', () => m.close()), button('Continuar', () => go(2), 'primary')]);
    },
    // 3. Prévia
    () => {
      const preview = { ...info.console, demo: false, urls: { icon: info.urls.icon, model: info.urls.model } };
      const img = (src, label) => src ? h('figure', {}, h('img', { src, alt: label }), h('figcaption', {}, label)) : null;
      show([h('p', {}, 'Passe o mouse sobre o cartão para ver o modelo 3D.'),
        h('div', { class: 'previews' }, ConsoleCard(preview, store.state.settings, () => {}), img(info.urls.cover, 'Capa'), img(info.urls.background, 'Plano de fundo'))],
        nav(() => go(3)));
    },
    // 4. Emulador
    () => {
      const em = info.console.emulator;
      show([
        em.mode === 'bundled'
          ? [h('p', { class: 'notice' }, `Este pacote inclui um programa: ${em.path}. Versão: ${em.version || 'não informada'} · Licença: ${em.license || 'não informada'}. Ele não será executado na instalação.`),
             h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: data.trusted, onchange: e => { data.trusted = e.target.checked; } }), ' Confio na origem deste programa'),
             pathField('Ou use um emulador já instalado', data.exe, 'pick:executable', p => { data.exe = p; })]
          : pathField('Emulador instalado no computador', data.exe, 'pick:executable', p => { data.exe = p; }, 'Pode deixar vazio e configurar depois.')
      ], nav(() => {
        if (em.mode === 'bundled' && !data.exe && !data.trusted) return toast('Marque a confirmação ou escolha outro emulador.', 'error');
        go(4);
      }));
    },
    // 5. ROMs
    () => show([pathField('Pasta das suas ROMs', data.romDir, 'pick:folder', p => { data.romDir = p; }, `Extensões aceitas: ${info.console.emulator.extensions.join(', ')}. Pode configurar depois.`)], nav(() => go(5))),
    // 6. Revisão
    () => {
      const em = info.console.emulator;
      const rows = [['Console', info.console.name], ['Pacote', info.dir], ['Executável', data.exe || (em.mode === 'bundled' ? `(do pacote) ${em.path}` : 'definir depois')],
        ['Argumentos', em.arguments.join('  ')], ['Extensões', em.extensions.join(', ')], ['Pasta de ROMs', data.romDir || 'definir depois']];
      show([h('dl', {}, rows.map(([k, v]) => [h('dt', {}, k), h('dd', { class: 'path' }, v)]))], nav(() => go(6), 'Instalar'));
    },
    // 7. Instalação
    async () => {
      progressBar = h('progress', { max: 1, value: 0 });
      show([h('p', {}, 'Copiando arquivos…'), progressBar], [button('Cancelar', () => call('packs:cancel'))]);
      installing = true;
      const ok = await call('packs:install', { dir: info.dir, choice: data.choice, exe: data.exe, romDir: data.romDir });
      installing = false;
      progressBar = null;
      if (ok) { toast(`${info.console.shortName} instalado.`); m.close(); }
      else show([h('p', { class: 'bad' }, 'A instalação não foi concluída. Corrija o problema e tente novamente.')], nav(() => go(6), 'Tentar de novo'));
    }
  ];

  function manual() {
    const form = { exe: '', romDir: '', icon: '', background: '', model: '', preset: 'default', shape: 'gamepad' };
    const name = h('input', { type: 'text', placeholder: 'Ex.: Nintendo 64', maxLength: 80 });
    const exts = h('input', { type: 'text', placeholder: '.z64 .n64' });
    const select = (k, options) => h('select', { onchange: e => { form[k] = e.target.value; } }, options.map(([v, l]) => h('option', { value: v }, l)));
    m.body.replaceChildren(
      field('Nome do console', name), field('Extensões de ROM', exts),
      pathField('Emulador', '', 'pick:executable', p => { form.exe = p; }),
      pathField('Pasta de ROMs', '', 'pick:folder', p => { form.romDir = p; }),
      pathField('Ícone (opcional)', '', 'pick:image', p => { form.icon = p; }),
      pathField('Modelo 3D .glb (opcional)', '', 'pick:model', p => { form.model = p; }),
      field('Modelo simples (se não houver .glb)', select('shape', ['gamepad', 'nes', 'snes', 'n64', 'gamecube', 'wii', 'ps2', 'gba'].map(s => [s, s]))),
      field('Estilo do tema', select('preset', Object.entries(PRESETS).map(([k, p]) => [k, p.label]))),
      pathField('Imagem de fundo (opcional)', '', 'pick:image', p => { form.background = p; }));
    m.foot.replaceChildren(button('← Voltar', () => go(0)), button('Adicionar', async () => {
      if (await call('packs:createManual', { ...form, name: name.value, extensions: exts.value.split(/[\s,;]+/).filter(Boolean) })) m.close();
    }, 'primary'));
  }

  go(0);
}
