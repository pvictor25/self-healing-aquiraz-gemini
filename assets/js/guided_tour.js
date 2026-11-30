/* ==========================================================================
   TUTORIAL GUIADO INTERATIVO (ONBOARDING POR PASSOS COM SPOTLIGHT)
   ========================================================================== */
const TOUR_SEEN_STORAGE_KEY = 'simulador_tour_seen';

const tourState = {
  active: false,
  scope: 'full',
  steps: [],
  index: 0,
  targetEl: null,
  clickCleanup: null,
  repositionRaf: null
};

function isTourEnglish() {
  return typeof isEn === 'function' && isEn();
}

function tourTxt(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return isTourEnglish() ? (obj.en || obj.pt || '') : (obj.pt || obj.en || '');
}

function closeOpenTourDropdowns() {
  if (typeof closeFaultTypeMenu === 'function') closeFaultTypeMenu();
  if (typeof closeFaultPermMenu === 'function') closeFaultPermMenu();
  if (typeof closeProtectionMenu === 'function') closeProtectionMenu();
  if (typeof closeSpeedMenu === 'function') closeSpeedMenu();
}

function ensureSidePanelVisibleForTour() {
  const panel = document.getElementById('sidePanel');
  if (panel && panel.classList.contains('collapsed') && typeof expandSidePanel === 'function') {
    expandSidePanel();
  }
}

function ensureSampleFaultForTour(segKey, faultType) {
  if (typeof currentFaultSegment !== 'undefined' && currentFaultSegment) return;
  if (typeof applyPresetFault === 'function') {
    applyPresetFault(segKey || 'T1', faultType || '3F');
    if (typeof closeFaultPermMenu === 'function') closeFaultPermMenu();
  }
}

function openT1DropdownForTour() {
  const btn = document.getElementById('btnFaultT1');
  if (btn && typeof toggleFaultTypeMenu === 'function') {
    const fakeEvent = { stopPropagation: function () {}, currentTarget: btn };
    const menu = document.getElementById('faultTypeDropdownMenu');
    if (!menu || menu.style.display === 'none' || menu.style.display === '') {
      toggleFaultTypeMenu(fakeEvent, 'T1');
    }
  }
}

function openManualFaultDropdownForTour() {
  const btn = document.getElementById('btnFaultMode');
  if (btn && typeof toggleManualFaultTypeMenu === 'function') {
    const fakeEvent = { stopPropagation: function () {}, currentTarget: btn };
    const menu = document.getElementById('faultTypeDropdownMenu');
    if (!menu || menu.style.display === 'none' || menu.style.display === '') {
      toggleManualFaultTypeMenu(fakeEvent);
    }
  }
}

const TOUR_STEPS_CATALOG = {
  intro_diagram: {
    id: 'intro_diagram',
    section: { pt: 'Visão Geral', en: 'Overview' },
    selector: '.diagram-card',
    pad: 4,
    title: {
      pt: 'Diagrama Unifilar da SE Aquiraz (69/13,8 kV)',
      en: 'SE Aquiraz Single-Line Diagram (69/13.8 kV)'
    },
    desc: {
      pt: 'Aqui você visualiza os 2 transformadores (T1 e T2), os 4 alimentadores radiais (21I7, 21I6, 21I5 e 21I4), os trechos T1 a T16, os religadores de linha (RS) e os religadores de socorro NA (RL1 a RL4).',
      en: 'Here you inspect the 2 transformers (T1 and T2), the 4 radial feeders (21I7, 21I6, 21I5, and 21I4), sections T1 to T16, line reclosers (RS), and NO tie reclosers (RL1 to RL4).'
    }
  },
  intro_header: {
    id: 'intro_header',
    section: { pt: 'Barra Superior', en: 'Top Bar' },
    selector: '.header-general-actions',
    pad: 6,
    title: {
      pt: 'Ações Rápidas, Idioma, Tema e Ajuda',
      en: 'Quick Actions, Language, Theme & Help'
    },
    desc: {
      pt: 'Use estas ferramentas a qualquer momento para Desfazer/Refazer (Ctrl+Z / Ctrl+Y), exportar PNG do circuito, exibir fluxo de corrente no unifilar, alternar Português/Inglês, Tema Claro/Escuro ou reabrir este tutorial pelo botão ?.',
      en: 'Use these tools anytime to Undo/Redo (Ctrl+Z / Ctrl+Y), export a circuit PNG, toggle live current flow, switch Portuguese/English, change Light/Dark theme, or reopen this tour via the ? button.'
    }
  },

  tcc_tab: {
    id: 'tcc_tab',
    section: { pt: 'Parte 1: Faltas do TCC', en: 'Part 1: Study Faults' },
    selector: '#ribbonTabTcc',
    pad: 4,
    advanceOnClickSelector: '#ribbonTabTcc',
    title: {
      pt: '1. Acesse a aba Faltas do TCC',
      en: '1. Open the Study Faults Tab'
    },
    desc: {
      pt: 'Clique na aba "Faltas do TCC". Ela reúne os cenários padronizados de curto-circuito do TCC (Rodrigues, 2015) nos trechos principais.',
      en: 'Click the "Study Faults" tab. It groups the standardized thesis fault cases (Rodrigues, 2015) on the main line sections.'
    },
    hint: {
      pt: 'Clique em "Faltas do TCC" ou em Avançar.',
      en: 'Click "Study Faults" or press Next.'
    },
    prepare: function () {
      closeOpenTourDropdowns();
      if (typeof switchRibbonTab === 'function' && typeof activeSimRibbonMode !== 'undefined' && activeSimRibbonMode !== 'tcc') {
        switchRibbonTab('tcc');
      }
    }
  },
  tcc_fault_btn: {
    id: 'tcc_fault_btn',
    section: { pt: 'Parte 1: Faltas do TCC', en: 'Part 1: Study Faults' },
    selector: '#btnFaultT1',
    pad: 5,
    advanceOnClickSelector: '#btnFaultT1',
    title: {
      pt: '2. Escolha um Trecho para Aplicar Falta',
      en: '2. Pick a Section to Place a Fault'
    },
    desc: {
      pt: 'Os botões T1, T2, T5, T8, T12 e T16 aplicam faltas nos pontos do estudo. Clique em "Falta em T1" para abrir os tipos de curto-circuito disponíveis.',
      en: 'Buttons T1, T2, T5, T8, T12, and T16 place thesis study faults. Click "Fault on T1" to open the available fault types.'
    },
    hint: {
      pt: 'Clique em "Falta em T1" agora.',
      en: 'Click "Fault on T1" now.'
    },
    prepare: function () {
      closeOpenTourDropdowns();
      if (typeof switchRibbonTab === 'function') switchRibbonTab('tcc');
    }
  },
  tcc_fault_type: {
    id: 'tcc_fault_type',
    section: { pt: 'Parte 1: Faltas do TCC', en: 'Part 1: Study Faults' },
    selector: '#faultTypeDropdownMenu',
    pad: 6,
    advanceOnClickSelector: '#faultTypeDropdownMenu .fault-dropdown-item',
    title: {
      pt: '3. Selecione o Tipo de Curto-Circuito',
      en: '3. Choose the Short-Circuit Type'
    },
    desc: {
      pt: 'Clique em uma opção do menu: Trifásica (3F), Bifásica (2F), Fase-Terra (FT) ou Fase-Terra Mínima com resistência de contato de 100 ohm (FTm).',
      en: 'Click one option: Three-Phase (3F), Phase-to-Phase (2F), Line-to-Ground (FT), or Min. Line-to-Ground with 100 ohm contact resistance (FTm).'
    },
    hint: {
      pt: 'Clique em qualquer tipo de falta no menu aberto (ou Avançar para aplicar 3F em T1).',
      en: 'Click any fault type in the open menu (or press Next to place 3F on T1).'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('tcc');
      openT1DropdownForTour();
    },
    onBeforeLeaveNext: function () {
      closeOpenTourDropdowns();
      ensureSampleFaultForTour('T1', '3F');
    }
  },
  tcc_perm_btn: {
    id: 'tcc_perm_btn',
    section: { pt: 'Parte 1: Faltas do TCC', en: 'Part 1: Study Faults' },
    selector: '#btnFaultPermTcc',
    pad: 5,
    title: {
      pt: '4. Falta Permanente vs. Temporária (Ciclo 79)',
      en: '4. Permanent vs. Temporary Fault (Cycle 79)'
    },
    desc: {
      pt: 'Depois de colocar a falta, este botão habilita a escolha entre Falta Permanente (até Lockout + SRA) ou Falta Temporária (extinção após 1º, 2º ou 3º religamento). Clique nele para testar as opções.',
      en: 'Once a fault is placed, this button lets you choose Permanent Fault (until Lockout + FLISR) or Temporary Fault (cleared after 1st, 2nd, or 3rd reclose). Click it to inspect.'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('tcc');
      closeOpenTourDropdowns();
      ensureSampleFaultForTour('T1', '3F');
    }
  },
  tcc_protection_btn: {
    id: 'tcc_protection_btn',
    section: { pt: 'Parte 1: Faltas do TCC', en: 'Part 1: Study Faults' },
    selector: '#btnProtectionFunctions',
    pad: 5,
    title: {
      pt: '5. Proteção, Seletividade Lógica e 50BF',
      en: '5. Protection, Logical Selectivity & 50BF'
    },
    desc: {
      pt: 'Clique em "Proteção" para ligar ou desligar Seletividade Lógica (GOOSE SL), Self-Healing (SRA) e Falha de Disjuntor (50BF, com BFD = 200 ms e disparo remoto REMTRIP).',
      en: 'Click "Protection" to toggle Logical Selectivity (GOOSE SL), Self-Healing (FLISR), and Breaker Failure (50BF, BFD = 200 ms with REMTRIP).'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('tcc');
      closeOpenTourDropdowns();
    }
  },
  tcc_play_btn: {
    id: 'tcc_play_btn',
    section: { pt: 'Parte 1: Faltas do TCC', en: 'Part 1: Study Faults' },
    selector: '#btnPlayTcc',
    pad: 6,
    advanceOnClickSelector: '#btnPlayTcc',
    title: {
      pt: '6. Execute a Simulação com Play',
      en: '6. Run the Simulation with Play'
    },
    desc: {
      pt: 'Clique no botão verde Play para observar a atuação da proteção, os tempos mortos de religamento, mensagens GOOSE, isolamento e recomposição SRA. Ao lado ficam Stop, Reset e Velocidade (0.25x a 5x).',
      en: 'Click the green Play button to watch protection tripping, reclosing dead times, GOOSE messages, isolation, and FLISR restoration. Next to it are Stop, Reset, and Speed (0.25x to 5x).'
    },
    hint: {
      pt: 'Clique em Play para ver a simulação acontecer!',
      en: 'Click Play to watch the simulation run!'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('tcc');
      closeOpenTourDropdowns();
      ensureSampleFaultForTour('T1', '3F');
    }
  },
  side_panel: {
    id: 'side_panel',
    section: { pt: 'Análise Técnica', en: 'Technical Analysis' },
    selector: '#sidePanel',
    pad: 4,
    title: {
      pt: '7. Painel Lateral Técnico e Curvas TCC',
      en: '7. Technical Side Panel & TCC Curves'
    },
    desc: {
      pt: 'Acompanhe os 4 passos da atuação na aba Simulação, veja ajustes e coordenograma na aba Equipamentos, e geometria/impedâncias em Dados do Trecho. Arraste a divisória esquerda do painel para redimensioná-lo.',
      en: 'Follow the 4 protection steps in Simulation, check relay settings & TCC curves in Equipment, and geometry/impedances in Section Data. Drag the left divider to resize the panel.'
    },
    prepare: function () {
      closeOpenTourDropdowns();
      ensureSampleFaultForTour('T1', '3F');
      ensureSidePanelVisibleForTour();
    }
  },

  manual_tab: {
    id: 'manual_tab',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#ribbonTabManual',
    pad: 4,
    advanceOnClickSelector: '#ribbonTabManual',
    title: {
      pt: '1. Acesse a aba Inserção Manual',
      en: '1. Open the Manual Insertion Tab'
    },
    desc: {
      pt: 'Clique em "Inserção Manual". Nesse modo você coloca faltas em qualquer ponto exato dos 16 trechos e opera disjuntores livremente, avaliando as curvas sem Seletividade Lógica nem SRA.',
      en: 'Click "Manual Insertion". Here you place faults at any exact point along the 16 sections and manually switch breakers, testing protection curves without SL or FLISR.'
    },
    hint: {
      pt: 'Clique na aba "Inserção Manual" ou em Avançar.',
      en: 'Click the "Manual Insertion" tab or press Next.'
    },
    prepare: function () {
      closeOpenTourDropdowns();
    }
  },
  manual_insert_btn: {
    id: 'manual_insert_btn',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#btnFaultMode',
    pad: 5,
    advanceOnClickSelector: '#btnFaultMode',
    title: {
      pt: '2. Abra as Opções de Inserir Falta',
      en: '2. Open Insert Fault Options'
    },
    desc: {
      pt: 'Clique em "Inserir Falta" para escolher o tipo de defeito (3F, 2F, FT ou FTm) antes de posicionar no diagrama.',
      en: 'Click "Insert Fault" to select the fault type (3F, 2F, FT, or FTm) before placing it on the diagram.'
    },
    hint: {
      pt: 'Clique em "Inserir Falta" agora.',
      en: 'Click "Insert Fault" now.'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      closeOpenTourDropdowns();
    }
  },
  manual_fault_type: {
    id: 'manual_fault_type',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#faultTypeDropdownMenu',
    pad: 6,
    advanceOnClickSelector: '#faultTypeDropdownMenu .fault-dropdown-item',
    title: {
      pt: '3. Escolha o Tipo da Falta Manual',
      en: '3. Pick the Manual Fault Type'
    },
    desc: {
      pt: 'Selecione Trifásica, Bifásica, Fase-Terra ou Fase-Terra Mínima. Isso ativa o cursor em mira para inserir no circuito.',
      en: 'Select Three-Phase, Phase-to-Phase, Line-to-Ground, or Min. Line-to-Ground. This activates crosshair mode to click on the grid.'
    },
    hint: {
      pt: 'Clique em um tipo no menu aberto (ou em Avançar).',
      en: 'Click a type in the open menu (or press Next).'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      openManualFaultDropdownForTour();
    },
    onBeforeLeaveNext: function () {
      closeOpenTourDropdowns();
      if (typeof selectedFaultType !== 'undefined') selectedFaultType = selectedFaultType || '3F';
      if (typeof setInteractionMode === 'function') setInteractionMode('insert_fault');
    }
  },
  manual_canvas_click: {
    id: 'manual_canvas_click',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#viewportCanvas',
    pad: 4,
    advanceOnClickSelector: '#unifilarSvg',
    advancePredicate: function () {
      return typeof currentFaultSegment !== 'undefined' && Boolean(currentFaultSegment);
    },
    title: {
      pt: '4. Clique no Trecho Desejado no Diagrama',
      en: '4. Click Any Line Section on the Diagram'
    },
    desc: {
      pt: 'Clique em qualquer linha do diagrama (T1 a T16) para inserir o curto-circuito. Você também pode arrastar o raio ao longo do trecho para ajustar a distância em % ou km.',
      en: 'Click any line section on the diagram (T1 to T16) to place the fault. You can also drag the bolt along the line to fine-tune distance in % or km.'
    },
    hint: {
      pt: 'Clique sobre uma linha no diagrama (ou Avançar).',
      en: 'Click on a feeder line in the diagram (or Next).'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      closeOpenTourDropdowns();
      if (typeof setInteractionMode === 'function') setInteractionMode('insert_fault');
    },
    onBeforeLeaveNext: function () {
      if (typeof setInteractionMode === 'function') setInteractionMode('none');
      ensureSampleFaultForTour('T2', '3F');
    }
  },
  manual_remove_btn: {
    id: 'manual_remove_btn',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#btnRemoveFaultMode',
    pad: 5,
    title: {
      pt: '4. Remover Falta Rapidamente',
      en: '4. Remove Fault Immediately'
    },
    desc: {
      pt: 'Clique em "Remover Falta" sempre que quiser limpar imediatamente a falta posicionada no diagrama sem precisar clicar novamente na linha.',
      en: 'Click "Remove Fault" whenever you want to clear the placed fault from the diagram immediately.'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      closeOpenTourDropdowns();
      if (typeof setInteractionMode === 'function') setInteractionMode('none');
      ensureSampleFaultForTour('T2', '3F');
    }
  },
  manual_switch_btn: {
    id: 'manual_switch_btn',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#btnSwitchMode',
    pad: 5,
    title: {
      pt: '5. Manobrar Disjuntores e Religadores',
      en: '5. Manually Operate Breakers & Reclosers'
    },
    desc: {
      pt: 'Ative "Manobrar Disjuntores" para clicar diretamente sobre qualquer chave (01Z1, 21I7, RS1 a RS7, RL1 a RL4) e abrir ou fechar circuitos manualmente para testar contingências.',
      en: 'Enable "Operate Breakers" to click directly on any switch (01Z1, 21I7, RS1 to RS7, RL1 to RL4) and open or close paths manually to test contingencies.'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      closeOpenTourDropdowns();
    }
  },
  manual_play_btn: {
    id: 'manual_play_btn',
    section: { pt: 'Parte 2: Inserção Manual', en: 'Part 2: Manual Insertion' },
    selector: '#btnPlayManual',
    pad: 6,
    title: {
      pt: 'Simulação no Modo Manual',
      en: 'Simulation in Manual Mode'
    },
    desc: {
      pt: 'Com a falta posicionada (e após suas manobras), use Play, Stop, Reset, Velocidade e o seletor Permanente/Temporária para validar exatamente qual relé sensibilizado atua pela curva.',
      en: 'With a fault placed (and after switching), use Play, Stop, Reset, Speed, and Permanent/Temporary options to verify which energized relay trips by its curve.'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      closeOpenTourDropdowns();
      ensureSampleFaultForTour('T2', '3F');
    }
  },

  switching_canvas: {
    id: 'switching_canvas',
    section: { pt: 'Manobra de Disjuntores', en: 'Breaker Switching' },
    selector: '#viewportCanvas',
    pad: 4,
    title: {
      pt: 'Clique nos Disjuntores do Unifilar',
      en: 'Click Switches Directly on the Diagram'
    },
    desc: {
      pt: 'Com "Manobrar Disjuntores" ativado, clique nos quadrados vermelhos (NF) ou verdes (NA) no diagrama para abrir ou fechar religadores e observar o fluxo de corrente recalcular em tempo real.',
      en: 'With "Operate Breakers" active, click the red (NC) or green (NO) squares on the diagram to open or close switches and watch the current flow recalculate live.'
    },
    prepare: function () {
      if (typeof switchRibbonTab === 'function') switchRibbonTab('manual');
      closeOpenTourDropdowns();
      if (typeof setInteractionMode === 'function') setInteractionMode('manual_switch');
    },
    onBeforeLeaveNext: function () {
      if (typeof setInteractionMode === 'function') setInteractionMode('none');
    }
  },

  config_tab: {
    id: 'config_tab',
    section: { pt: 'Configurações', en: 'Settings' },
    selector: '#ribbonTabConfig',
    pad: 4,
    advanceOnClickSelector: '#ribbonTabConfig',
    title: {
      pt: 'Aba Configurações (Estilo VS Code)',
      en: 'Settings Tab (VS Code Style)'
    },
    desc: {
      pt: 'Clique em "Configurações" para ajustar Idioma, Modo Didático vs. Tempo Real, atraso entre etapas do SRA, unidades em metros/km, casas decimais, grade, fontes e parâmetros base do sistema.',
      en: 'Click "Settings" to configure Language, Didactic vs. Real-Time speed, FLISR inter-step delay, meters/km units, decimal places, grid, font scale, and base system parameters.'
    },
    hint: {
      pt: 'Clique em "Configurações" ou em Avançar.',
      en: 'Click "Settings" or press Next.'
    },
    prepare: function () {
      closeOpenTourDropdowns();
      if (typeof setInteractionMode === 'function') setInteractionMode('none');
    }
  },
  config_search: {
    id: 'config_search',
    section: { pt: 'Configurações', en: 'Settings' },
    selector: '.vsc-search-input-wrap',
    pad: 5,
    title: {
      pt: 'Busca Rápida e Categorias',
      en: 'Quick Search & Categories'
    },
    desc: {
      pt: 'Filtre qualquer ajuste digitando aqui (ex.: km, didático, fonte, idioma, grade) ou navegue pelas categorias à esquerda. Ao terminar, clique em "Voltar ao Diagrama".',
      en: 'Filter any setting by typing here (e.g. km, didactic, font, language, grid) or browse categories on the left. Click "Back to Diagram" when done.'
    },
    prepare: function () {
      closeOpenTourDropdowns();
      if (typeof switchRibbonTab === 'function') switchRibbonTab('config');
    }
  }
};

const TOUR_SCOPES = {
  full: [
    'intro_diagram',
    'intro_header',
    'tcc_tab',
    'tcc_fault_btn',
    'tcc_fault_type',
    'tcc_perm_btn',
    'tcc_protection_btn',
    'tcc_play_btn',
    'side_panel',
    'manual_tab',
    'manual_insert_btn',
    'manual_fault_type',
    'manual_canvas_click',
    'manual_remove_btn',
    'manual_switch_btn',
    'manual_play_btn',
    'config_tab'
  ],
  intro: ['intro_diagram', 'intro_header', 'side_panel', 'config_tab'],
  tcc: ['tcc_tab', 'tcc_fault_btn', 'tcc_fault_type', 'tcc_perm_btn', 'tcc_protection_btn', 'tcc_play_btn', 'side_panel'],
  manual: ['manual_tab', 'manual_insert_btn', 'manual_fault_type', 'manual_canvas_click', 'manual_remove_btn', 'manual_switch_btn', 'manual_play_btn'],
  switching: ['manual_tab', 'manual_switch_btn', 'switching_canvas', 'manual_play_btn'],
  config: ['config_tab', 'config_search']
};

function markGuidedTourSeen() {
  try {
    localStorage.setItem(TOUR_SEEN_STORAGE_KEY, '1');
  } catch (e) {}
}

function openGuidedTourWelcome(forceShow) {
  if (tourState.active) {
    exitGuidedTour(false);
  }
  const seen = (() => {
    try { return localStorage.getItem(TOUR_SEEN_STORAGE_KEY) === '1'; } catch (e) { return false; }
  })();
  if (!forceShow && seen) return;
  closeOpenTourDropdowns();
  const modal = document.getElementById('tourWelcomeModal');
  if (modal) modal.style.display = 'flex';
}

function dismissGuidedTourWelcome(persistSeen) {
  if (persistSeen) markGuidedTourSeen();
  const modal = document.getElementById('tourWelcomeModal');
  if (modal) modal.style.display = 'none';
}

function startGuidedTour(scopeKey) {
  const scope = TOUR_SCOPES[scopeKey] ? scopeKey : 'full';
  dismissGuidedTourWelcome(true);
  tourState.scope = scope;
  tourState.steps = TOUR_SCOPES[scope].map((id) => TOUR_STEPS_CATALOG[id]).filter(Boolean);
  tourState.index = 0;
  tourState.active = true;

  const root = document.getElementById('tourOverlayRoot');
  if (root) root.style.display = 'block';
  renderGuidedTourStep();
}

function cleanupTourClickListener() {
  if (tourState.clickCleanup) {
    tourState.clickCleanup();
    tourState.clickCleanup = null;
  }
}

function attachStepClickAdvance(step) {
  cleanupTourClickListener();
  if (!step || !step.advanceOnClickSelector) return;

  const expectedIndex = tourState.index;
  const handler = function (e) {
    if (!tourState.active || tourState.index !== expectedIndex) return;
    if (e.target && e.target.closest && e.target.closest(step.advanceOnClickSelector)) {
      setTimeout(() => {
        if (!tourState.active || tourState.index !== expectedIndex) return;
        if (typeof step.advancePredicate === 'function' && !step.advancePredicate()) {
          return;
        }
        nextGuidedTourStep(true);
      }, 100);
    }
  };
  document.addEventListener('click', handler, true);
  tourState.clickCleanup = function () {
    document.removeEventListener('click', handler, true);
  };
}

function positionTourSpotlightAndPopover() {
  if (!tourState.active) return;
  const step = tourState.steps[tourState.index];
  if (!step) return;

  const target = document.querySelector(step.selector);
  const scrimTop = document.getElementById('tourScrimTop');
  const scrimRight = document.getElementById('tourScrimRight');
  const scrimBottom = document.getElementById('tourScrimBottom');
  const scrimLeft = document.getElementById('tourScrimLeft');
  const ring = document.getElementById('tourSpotlightRing');
  const pop = document.getElementById('tourPopover');
  if (!pop || !scrimTop || !scrimRight || !scrimBottom || !scrimLeft || !ring) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = typeof step.pad === 'number' ? step.pad : 5;

  let rect = null;
  if (target) {
    const raw = target.getBoundingClientRect();
    if (raw.width > 0 && raw.height > 0) {
      rect = {
        top: Math.max(2, raw.top - pad),
        left: Math.max(2, raw.left - pad),
        right: Math.min(vw - 2, raw.right + pad),
        bottom: Math.min(vh - 2, raw.bottom + pad)
      };
      rect.width = Math.max(0, rect.right - rect.left);
      rect.height = Math.max(0, rect.bottom - rect.top);
    }
  }

  if (rect && rect.width > 0 && rect.height > 0) {
    scrimTop.style.cssText = `top:0; left:0; width:100vw; height:${rect.top}px;`;
    scrimBottom.style.cssText = `top:${rect.bottom}px; left:0; width:100vw; height:${Math.max(0, vh - rect.bottom)}px;`;
    scrimLeft.style.cssText = `top:${rect.top}px; left:0; width:${rect.left}px; height:${rect.height}px;`;
    scrimRight.style.cssText = `top:${rect.top}px; left:${rect.right}px; width:${Math.max(0, vw - rect.right)}px; height:${rect.height}px;`;

    ring.style.display = 'block';
    ring.style.top = `${rect.top}px`;
    ring.style.left = `${rect.left}px`;
    ring.style.width = `${rect.width}px`;
    ring.style.height = `${rect.height}px`;
  } else {
    scrimTop.style.cssText = 'top:0; left:0; width:100vw; height:100vh;';
    scrimBottom.style.cssText = 'display:none;';
    scrimLeft.style.cssText = 'display:none;';
    scrimRight.style.cssText = 'display:none;';
    ring.style.display = 'none';
  }

  // Posiciona popover fora da area destacada evitando cortes fora da tela
  pop.style.top = '16px';
  pop.style.left = '16px';
  const pw = pop.offsetWidth || 350;
  const ph = pop.offsetHeight || 220;
  const gap = 12;

  let popTop = Math.round((vh - ph) / 2);
  let popLeft = Math.round((vw - pw) / 2);

  if (rect && rect.width > 0 && rect.height > 0) {
    const spaceBelow = vh - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const spaceLeft = rect.left - gap;
    const spaceRight = vw - rect.right - gap;

    if (spaceBelow >= ph + 8) {
      popTop = rect.bottom + gap;
      popLeft = rect.left;
    } else if (spaceAbove >= ph + 8) {
      popTop = rect.top - ph - gap;
      popLeft = rect.left;
    } else if (spaceLeft >= pw + 8) {
      popLeft = rect.left - pw - gap;
      popTop = rect.top + 16;
    } else if (spaceRight >= pw + 8) {
      popLeft = rect.right + gap;
      popTop = rect.top + 16;
    } else {
      // Para elementos grandes (como o diagrama ou dropdowns altos), ancora na margem oposta
      popTop = rect.left > vw * 0.45 ? 88 : vh - ph - 20;
      popLeft = rect.left > vw * 0.45 ? 20 : vw - pw - 20;
    }
  }

  popTop = Math.max(12, Math.min(vh - ph - 12, popTop));
  popLeft = Math.max(12, Math.min(vw - pw - 12, popLeft));
  pop.style.top = `${popTop}px`;
  pop.style.left = `${popLeft}px`;
}

function renderGuidedTourStep() {
  if (!tourState.active) return;
  const step = tourState.steps[tourState.index];
  if (!step) {
    exitGuidedTour(true);
    return;
  }

  if (typeof step.prepare === 'function') {
    step.prepare();
  }

  const total = tourState.steps.length;
  const cur = tourState.index + 1;
  const sectionEl = document.getElementById('tourStepSection');
  const counterEl = document.getElementById('tourStepCounter');
  const fillEl = document.getElementById('tourProgressBarFill');
  const titleEl = document.getElementById('tourStepTitle');
  const descEl = document.getElementById('tourStepDesc');
  const hintEl = document.getElementById('tourStepHint');
  const prevBtn = document.getElementById('btnTourPrev');
  const nextBtn = document.getElementById('btnTourNext');

  if (sectionEl) sectionEl.textContent = tourTxt(step.section);
  if (counterEl) {
    counterEl.textContent = typeof t === 'function'
      ? t('tour_step_counter', { cur, total })
      : `Passo ${cur} de ${total}`;
  }
  if (fillEl) fillEl.style.width = `${Math.round((cur / total) * 100)}%`;
  if (titleEl) titleEl.textContent = tourTxt(step.title);
  if (descEl) descEl.textContent = tourTxt(step.desc);

  if (hintEl) {
    if (step.hint) {
      hintEl.textContent = tourTxt(step.hint);
      hintEl.style.display = 'block';
    } else {
      hintEl.style.display = 'none';
    }
  }

  if (prevBtn) {
    prevBtn.disabled = tourState.index === 0;
    prevBtn.textContent = typeof t === 'function' ? t('tour_prev_btn') : 'Anterior';
  }
  if (nextBtn) {
    const isLast = tourState.index >= total - 1;
    nextBtn.textContent = typeof t === 'function'
      ? t(isLast ? 'tour_finish_btn' : 'tour_next_btn')
      : (isLast ? 'Concluir' : 'Avançar');
  }

  attachStepClickAdvance(step);

  // Aguarda um frame para layouts de aba/menu assentarem antes de medir getBoundingClientRect
  requestAnimationFrame(() => {
    positionTourSpotlightAndPopover();
    setTimeout(positionTourSpotlightAndPopover, 120);
  });
}

function nextGuidedTourStep(fromAutoClick) {
  if (!tourState.active) return;
  const step = tourState.steps[tourState.index];
  if (!fromAutoClick && step && typeof step.onBeforeLeaveNext === 'function') {
    step.onBeforeLeaveNext();
  }
  if (tourState.index >= tourState.steps.length - 1) {
    exitGuidedTour(true);
    return;
  }
  tourState.index += 1;
  renderGuidedTourStep();
}

function prevGuidedTourStep() {
  if (!tourState.active || tourState.index <= 0) return;
  closeOpenTourDropdowns();
  tourState.index -= 1;
  renderGuidedTourStep();
}

function exitGuidedTour(persistSeen) {
  cleanupTourClickListener();
  tourState.active = false;
  if (persistSeen) markGuidedTourSeen();
  const root = document.getElementById('tourOverlayRoot');
  if (root) root.style.display = 'none';
  if (typeof setInteractionMode === 'function' && typeof interactionMode !== 'undefined' && interactionMode !== 'none') {
    setInteractionMode('none');
  }
}

function refreshGuidedTourLocale() {
  if (tourState.active) {
    renderGuidedTourStep();
  }
}

function renderTutorialTourLauncher(topicId) {
  const box = document.getElementById('tutorialTourLauncher');
  if (!box) return;

  const scopeByTopic = {
    1: { scope: 'intro', key: 'tut_launch_intro' },
    2: { scope: 'full', key: 'tut_launch_full' },
    3: { scope: 'tcc', key: 'tut_launch_tcc' },
    4: { scope: 'manual', key: 'tut_launch_manual' },
    5: { scope: 'switching', key: 'tut_launch_switching' },
    6: { scope: 'config', key: 'tut_launch_config' }
  };
  const cfg = scopeByTopic[topicId] || scopeByTopic[1];
  const kicker = typeof t === 'function' ? t('tut_launch_kicker') : 'Prática guiada na tela';
  const mainLabel = typeof t === 'function' ? t(cfg.key) : 'Fazer Tutorial desta Parte';
  const fullLabel = typeof t === 'function' ? t('tut_launch_full') : 'Fazer Tutorial Completo';

  const fullBtnHtml = cfg.scope !== 'full'
    ? `<button type="button" class="vsc-btn vsc-btn-secondary" onclick="startGuidedTour('full')">${fullLabel}</button>`
    : '';

  box.innerHTML = `
    <span class="tutorial-launcher-left">${kicker}</span>
    <div class="tutorial-launcher-actions">
      <button type="button" class="vsc-btn vsc-btn-primary" onclick="startGuidedTour('${cfg.scope}')">${mainLabel}</button>
      ${fullBtnHtml}
    </div>
  `;
}

window.addEventListener('resize', () => {
  if (!tourState.active) return;
  if (tourState.repositionRaf) cancelAnimationFrame(tourState.repositionRaf);
  tourState.repositionRaf = requestAnimationFrame(positionTourSpotlightAndPopover);
});
