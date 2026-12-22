import { h, button } from '../app/dom.js';
import { call } from '../app/store.js';
import { field, pathField } from './ConsoleDetails.js';
import { toast } from '../components/modal.js';
import { changePassword, lock } from './Auth.js';

export function Settings({ state }) {
  const s = state.settings;
  const set = (k, v) => call('settings:set', { patch: { [k]: v } });
  const check = (k, label) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s[k], onchange: e => set(k, e.target.checked) }), ` ${label}`);
  const range = (k, label, min, max, step) => field(label, h('input', { type: 'range', min, max, step, value: s[k], onchange: e => set(k, Number(e.target.value)) }));
  const select = (k, label, options, parse = String) => {
    const el = h('select', { onchange: e => set(k, parse(e.target.value)) }, options.map(([v, l]) => h('option', { value: v }, l)));
    el.value = String(s[k]);
    return field(label, el);
  };
  const group = (title, ...items) => h('section', { class: 'panel' }, h('h2', {}, title), ...items);

  return h('div', { class: 'library' },
    h('div', { class: 'title' }, h('h1', {}, 'Configurações')),
    h('div', { class: 'settings' },
      group('Aparência',
        select('mode', 'Tema global', [['dark', 'Escuro'], ['light', 'Claro'], ['auto', 'Automático']]),
        field('Cor de destaque', h('input', { type: 'color', value: s.accent, onchange: e => set('accent', e.target.value) })),
        range('cardSize', 'Tamanho dos cartões', 150, 300, 10),
        range('gap', 'Espaçamento da grade', 8, 48, 2),
        select('columns', 'Colunas', [['0', 'Automático'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7']], Number),
        range('cardAlpha', 'Opacidade dos cartões', .2, 1, .05),
        select('font', 'Fonte', [['pixel', 'Pixel'], ['sans', 'Simples'], ['round', 'Arredondada'], ['mono', 'Monoespaçada']]),
        range('uiScale', 'Escala da interface', .8, 1.4, .05),
        pathField('Plano de fundo geral', s.background, 'pick:image', p => set('background', p)),
        s.background ? button('Remover fundo', () => set('background', '')) : null,
        h('div', { class: 'row' },
          button('Importar tema .rhtheme (tela inicial)', () => call('theme:import', { id: '' })),
          state.homeTheme ? button('Remover tema importado', () => call('theme:clearHome')) : null),
        h('div', { class: 'row' },
          button('Importar tela (.rhtela)', () => call('design:import', { id: '' })),
          state.design ? button('Voltar às telas padrão', () => call('design:clear', { id: '' })) : null)),
      group('Conta',
        h('p', { class: 'note' }, `Conta: ${state.account?.name || ''}. Sem a senha ninguém joga nem edita.`),
        h('div', { class: 'row' }, button('Trocar senha', changePassword), button('Trancar agora', lock))),
      group('Atualização',
        h('p', { class: 'note' }, 'Baixa a versão nova do RetroHub pelo GitHub (precisa de internet) e reinicia. Seus jogos, emuladores e senha continuam.'),
        h('div', { class: 'row' }, button('Procurar atualização', async () => {
          const u = await call('update:check');
          if (!u.available) return toast('Você já está na versão mais recente.');
          if (!u.canApply) return toast(`Há uma versão nova (${u.tag}), mas a atualização automática só funciona no RetroHub OS instalado.`);
          if (!confirm(`Atualizar para ${u.tag}? O RetroHub vai reiniciar.`)) return;
          toast('Baixando… não desligue.'); await call('update:apply'); toast('Atualizado. Reiniciando…');
        }))),
      group('Teclado na tela',
        h('p', { class: 'note' }, 'Aparece ao tocar num campo de texto. "Automático" só liga em telas de toque.'),
        (() => { const s = h('select', { onchange: e => { try { localStorage.setItem('rh-vkb', e.target.value); } catch {} toast('Vale depois de reabrir o RetroHub.'); } }, ...[['auto', 'Automático'], ['on', 'Sempre'], ['off', 'Nunca']].map(([v, l]) => h('option', { value: v }, l))); try { s.value = localStorage.getItem('rh-vkb') || 'auto'; } catch {} return field('Modo', s); })()),
      group('Animações',
        check('rotation', 'Rotação 3D'),
        range('rotationSpeed', 'Velocidade da rotação', .3, 2.5, .1),
        range('rotationIntensity', 'Reação ao mouse', 0, 1.6, .1),
        check('transitions', 'Transições entre telas'),
        check('reduceMotion', 'Reduzir movimento')),
      group('Áudio',
        check('soundHover', 'Som ao passar o mouse'),
        check('soundSelect', 'Som ao selecionar'),
        range('volume', 'Volume da interface', 0, 1, .05),
        check('muted', 'Silenciar sons')),
      group('Biblioteca',
        pathField('Pasta padrão de ROMs', s.romDir, 'pick:folder', p => set('romDir', p), 'Usada quando o console não tem pasta própria.'),
        check('recursive', 'Busca em subpastas (novos consoles manuais)'),
        select('sort', 'Ordenação padrão', [['az', 'Nome (A-Z)'], ['za', 'Nome (Z-A)']]),
        check('showCovers', 'Mostrar capas'),
        check('autoScan', 'Atualizar a biblioteca ao abrir um console')),
      group('Sistema',
        select('language', 'Idioma', [['pt-BR', 'Português (Brasil)']]),
        state.platform === 'linux' ? h('p', {}, 'Abrir com o sistema: ainda não implementado no Linux.') : check('openAtLogin', 'Abrir com o computador'),
        h('p', {}, 'Verificar atualizações: ainda não implementado.'),
        h('div', { class: 'row' },
          button('Exportar configurações', async () => { if (await call('settings:export') === true) toast('Backup salvo.'); }),
          button('Importar', () => call('settings:import')),
          button('Restaurar padrões', () => call('settings:reset'), 'danger')))));
}
