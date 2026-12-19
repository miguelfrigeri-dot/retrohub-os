import { h, button } from '../app/dom.js';
import { call, consoleById, store } from '../app/store.js';
import { modal, toast } from '../components/modal.js';
import { PRESETS } from '../themes/presets.js';
import { themeFor } from '../themes/apply.js';

// Argumentos: um por linha, para que caminhos com espaços nunca se misturem.
const lines = v => v.split('\n').map(s => s.trim()).filter(Boolean);
export const field = (label, control, hint) => h('label', { class: 'field' }, h('span', {}, label), control, hint ? h('small', {}, hint) : null);

export function pathField(label, value, channel, onPick, hint) {
  const input = h('input', { type: 'text', readOnly: true, value: value || '', placeholder: 'Não escolhido' });
  return field(label, h('span', { class: 'row' }, input,
    button('Escolher', async () => { const p = await call(channel); if (p) { input.value = p; onPick(p); } })), hint);
}

export function configure(c) {
  const em = c.emulator;
  const patch = { emulator: {}, roms: {} };
  const exts = h('input', { type: 'text', value: em.extensions.join(' ') });
  const args = h('textarea', { rows: 3, value: em.arguments.join('\n') });
  const fsArgs = h('textarea', { rows: 2, value: em.fullscreenArgs.join('\n') });
  const fsOn = h('input', { type: 'checkbox', checked: em.fullscreen });
  const recursive = h('input', { type: 'checkbox', checked: c.roms.recursive });
  const profile = h('input', { type: 'text', value: em.controllerProfile || '' });
  const result = h('ul', { class: 'checks' });
  const m = modal(`Emulador — ${c.shortName}`, { wide: true });

  const save = async () => {
    Object.assign(patch.emulator, { arguments: lines(args.value), fullscreenArgs: lines(fsArgs.value), extensions: exts.value.split(/[\s,;]+/).filter(Boolean), fullscreen: fsOn.checked, controllerProfile: profile.value });
    patch.roms.recursive = recursive.checked;
    return call('console:update', { id: c.id, patch });
  };

  m.body.append(
    em.mode === 'bundled' ? h('p', { class: 'notice' }, `Emulador incluído no pacote. Versão: ${em.version || 'não informada'} · Origem: ${c.source} · Licença: ${em.license || 'não informada'}. Confira a origem antes de jogar.`) : null,
    pathField('Executável do emulador', c.emulatorFile, 'pick:executable', p => { patch.emulator.path = p; }),
    pathField('Pasta de ROMs', c.roms.directory, 'pick:folder', p => { patch.roms.directory = p; }),
    pathField('Diretório de trabalho (opcional)', em.workingDirectory, 'pick:folder', p => { patch.emulator.workingDirectory = p; }, 'Vazio = pasta do executável.'),
    field('Argumentos (um por linha)', args, 'Variáveis: {rom}, {romDir}, {romName}. Não precisa de aspas.'),
    field('Extensões de ROM', exts),
    field('Argumentos de tela cheia (um por linha)', fsArgs, 'Depende do emulador (ex.: -f).'),
    h('label', { class: 'check' }, fsOn, ' Iniciar em tela cheia (usa os argumentos acima)'),
    h('label', { class: 'check' }, recursive, ' Procurar ROMs em subpastas'),
    field('Perfil de controle (anotação)', profile, 'Apenas uma anotação: o controle é configurado dentro do emulador.'),
    result);
  m.foot.append(
    button('Abrir emulador (controles)', async () => { if (await save()) call('console:open', { id: c.id }); }),
    button('Testar emulador', async () => {
      if (!await save()) return;
      const checks = await call('console:test', { id: c.id });
      if (checks) result.replaceChildren(...checks.map(k => h('li', { class: k.ok ? 'good' : 'bad' }, `${k.ok ? '✔' : '✖'} ${k.label}${k.detail ? `: ${k.detail}` : ''}`)));
    }),
    button('Salvar', async () => { if (await save()) { toast('Configuração salva.'); m.close(); } }, 'primary'));
}

export function editTheme(c) {
  const t = themeFor(c, store.state.settings);
  const patch = {};
  const m = modal(`Tema — ${c.shortName}`, { wide: true });
  const color = (k, label) => field(label, h('input', { type: 'color', value: t[k], oninput: e => { patch[k] = e.target.value; } }));
  const range = (k, label, min, max, step) => field(label, h('input', { type: 'range', min, max, step, value: t[k], oninput: e => { patch[k] = Number(e.target.value); } }));
  const select = (k, label, options) => {
    const s = h('select', { onchange: e => { patch[k] = e.target.value; } }, options.map(([v, l]) => h('option', { value: v }, l)));
    s.value = t[k];
    return field(label, s);
  };
  const file = (k, label, channel) => pathField(label, c.themeOverride[k], channel, p => { patch[k] = p; });
  m.body.append(
    h('p', {}, `Estilo original: ${(PRESETS[c.preset] || PRESETS.default).label}`),
    file('background', 'Imagem de fundo', 'pick:image'),
    h('div', { class: 'cols' }, color('primary', 'Cor principal'), color('secondary', 'Cor secundária'), color('accent', 'Cor de destaque'), color('text', 'Cor do texto')),
    range('cardAlpha', 'Opacidade dos cartões', .2, 1, .05),
    range('radius', 'Bordas arredondadas', 0, 40, 1),
    range('shadow', 'Sombras', 0, 60, 2),
    range('animation', 'Intensidade das animações', 0, 2, .1),
    select('font', 'Fonte', [['pixel', 'Pixel'], ['sans', 'Simples'], ['round', 'Arredondada'], ['mono', 'Monoespaçada']]),
    select('transition', 'Efeito de transição', [['fade', 'Esmaecer'], ['slide', 'Deslizar'], ['zoom', 'Aproximar'], ['none', 'Nenhum']]),
    h('h3', {}, 'Fundo animado'),
    select('bgAnimation', 'Animação do fundo', [['none', 'Nenhuma'], ['pan', 'Deslizar'], ['zoom', 'Respirar (zoom)'], ['snow', 'Neve'], ['stars', 'Estrelas'], ['scanlines', 'TV antiga']]),
    range('bgSpeed', 'Velocidade', .25, 3, .25),
    range('bgDim', 'Escurecer o fundo', 0, .8, .05),
    h('h3', {}, 'Capas dos jogos'),
    select('coverShape', 'Formato', [['poster', 'Em pé'], ['square', 'Quadrada'], ['wide', 'Deitada'], ['circle', 'Redonda']]),
    select('coverFrame', 'Moldura', [['none', 'Nenhuma'], ['border', 'Borda'], ['glow', 'Brilho'], ['cartridge', 'Cartucho']]),
    select('coverFit', 'Encaixe da imagem', [['cover', 'Preencher'], ['contain', 'Mostrar inteira']]),
    select('coverHover', 'Efeito ao passar o mouse', [['lift', 'Levantar'], ['zoom', 'Aumentar'], ['tilt', 'Inclinar'], ['none', 'Nenhum']]),
    range('coverSize', 'Tamanho', 110, 260, 10),
    file('hover', 'Som ao passar o mouse', 'pick:sound'),
    file('select', 'Som ao selecionar', 'pick:sound'));
  m.foot.append(
    button('Importar tema (.rhtheme)', async () => { if (await call('theme:import', { id: c.id })) m.close(); }),
    button('Restaurar tema original', async () => { if (await call('console:update', { id: c.id, patch: { theme: null } })) m.close(); }),
    button('Salvar tema', async () => { if (await call('console:update', { id: c.id, patch: { theme: patch } })) m.close(); }, 'primary'));
}

export function Manage({ state, go, install }) {
  return h('div', { class: 'library' },
    h('div', { class: 'title' }, h('h1', {}, 'Gerenciar emuladores'), button('+ Adicionar', install, 'primary')),
    h('div', { class: 'list' }, state.consoles.map(c => h('div', { class: 'item' },
      h('strong', {}, c.shortName),
      h('span', {}, `${c.demo ? 'Exemplo · ' : ''}v${c.version} · ${c.source}`),
      h('span', { class: c.emulator.path ? 'good' : 'warn' }, c.emulator.path ? 'Emulador definido' : 'Sem emulador'),
      h('span', { class: 'row' },
        button('Abrir', () => go(`console/${c.id}`)),
        button('Configurar', () => configure(consoleById(c.id))),
        button('Tema', () => editTheme(consoleById(c.id))),
        button('Remover', () => call('console:remove', { id: c.id }), 'danger'))))));
}
