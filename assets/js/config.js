/* ==========================================================================
   1. TOKENS DE TEMA (TEMA DO SISTEMA POR PADRAO + ALTERNANCIA MANUAL)
   ========================================================================== */
const THEME_TOKENS = {
  light: {
    viewportBg: '#ffffff',
    gridDots: '#94a3b8',
    gridMinor: '#cbd5e1',
    gridMajor: '#94a3b8',
    busbar: '#0f172a',
    lineEnergized: '#0f172a',
    lineDeenergized: '#64748b',
    lineFault: '#dc2626',
    lineRecomposed: '#0284c7',
    transformer: '#0284c7',
    labelPrimary: '#020617',
    labelMuted: '#334155',
    switchClosed: '#dc2626',
    switchOpen: '#16a34a',
    switchStroke: '#0f172a',
    legendBg: '#f8fafc',
    legendBorder: '#94a3b8'
  },
  dark: {
    viewportBg: '#16191e',
    gridDots: '#313946',
    gridMinor: '#232831',
    gridMajor: '#313946',
    busbar: '#f0f6fc',
    lineEnergized: '#d0d7de',
    lineDeenergized: '#484f58',
    lineFault: '#f85149',
    lineRecomposed: '#38bdf8',
    transformer: '#38bdf8',
    labelPrimary: '#f0f6fc',
    labelMuted: '#8b949e',
    switchClosed: '#ef4444',
    switchOpen: '#22c55e',
    switchStroke: '#f0f6fc',
    legendBg: '#1a1d23',
    legendBorder: '#30363d'
  }
};

let currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
let userOverrodeTheme = false;

const FONT_SIZE_STORAGE_KEY = 'simulador_font_size';
const VALID_FONT_SIZES = ['small', 'medium', 'large'];
const initialAttrFontSize = document.documentElement.getAttribute('data-font-size');
let currentFontSize = VALID_FONT_SIZES.includes(initialAttrFontSize) ? initialAttrFontSize : 'medium';

function getTccSvgFontScale() {
  return ({ small: 1.08, medium: 1.18, large: 1.28 })[currentDiagramFontSize] || 1.18;
}

function getGeoSvgFontScale() {
  return ({ small: 1.12, medium: 1.25, large: 1.38 })[currentDiagramFontSize] || 1.25;
}

function syncFontSizeUI() {
  document.querySelectorAll('[data-font-size-opt]').forEach((btn) => {
    const isActive = btn.getAttribute('data-font-size-opt') === currentFontSize;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

function setFontSizePreference(size) {
  if (!VALID_FONT_SIZES.includes(size)) return;
  currentFontSize = size;
  document.documentElement.setAttribute('data-font-size', size);
  try {
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, size);
  } catch (e) {}
  syncFontSizeUI();
  if (typeof syncVscModifiedIndicators === 'function') {
    syncVscModifiedIndicators();
  }
}

const DIAGRAM_FONT_SIZE_STORAGE_KEY = 'simulador_diagram_font_size';
const initialAttrDiagramFontSize = document.documentElement.getAttribute('data-diagram-font-size');
let currentDiagramFontSize = VALID_FONT_SIZES.includes(initialAttrDiagramFontSize) ? initialAttrDiagramFontSize : 'medium';

function getDiagramFontScale() {
  return ({ small: 1.12, medium: 1.26, large: 1.40 })[currentDiagramFontSize] || 1.26;
}

function syncDiagramFontSizeUI() {
  document.querySelectorAll('[data-diagram-font-size-opt]').forEach((btn) => {
    const isActive = btn.getAttribute('data-diagram-font-size-opt') === currentDiagramFontSize;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

const DIAGRAM_LENGTH_UNIT_STORAGE_KEY = 'simulador_diagram_length_unit';
const VALID_LENGTH_UNITS = ['m', 'km'];
const initialAttrLengthUnit = document.documentElement.getAttribute('data-length-unit');
let diagramLengthUnit = VALID_LENGTH_UNITS.includes(initialAttrLengthUnit) ? initialAttrLengthUnit : 'm';

function formatSegmentLength(lengthMeters) {
  const meters = Number(lengthMeters);
  if (isNaN(meters)) return '';
  const loc = typeof getLocaleCode === 'function' ? getLocaleCode() : 'pt-BR';
  if (diagramLengthUnit === 'km') {
    const decimals = meters > 0 && meters < 10 ? 3 : 2;
    const val = (meters / 1000).toFixed(decimals);
    return `${loc === 'en-US' ? val : val.replace('.', ',')} km`;
  }
  return `${Math.round(meters).toLocaleString(loc)} m`;
}

function syncDiagramLengthUnitUI() {
  document.querySelectorAll('[data-length-unit-opt]').forEach((btn) => {
    const isActive = btn.getAttribute('data-length-unit-opt') === diagramLengthUnit;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

function setDiagramLengthUnit(unit) {
  if (!VALID_LENGTH_UNITS.includes(unit)) return;
  diagramLengthUnit = unit;
  document.documentElement.setAttribute('data-length-unit', unit);
  try {
    localStorage.setItem(DIAGRAM_LENGTH_UNIT_STORAGE_KEY, unit);
  } catch (e) {}
  syncDiagramLengthUnitUI();
  if (typeof syncVscModifiedIndicators === 'function') {
    syncVscModifiedIndicators();
  }
  if (typeof renderAll === 'function') {
    renderAll();
  }
  if (currentFaultSegment && typeof updateDidacticPanel === 'function') {
    updateDidacticPanel();
  }
}

function applyStaticDiagramFontSizes() {
  const s = getDiagramFontScale();
  setSvgAttrs('svgTitleMain', { 'font-size': (18.5 * s).toFixed(1), y: 42 });
  setSvgAttrs('svgTextChesf', { 'font-size': (15.5 * s).toFixed(1) });
  setSvgAttrs('svgTextESB', { 'font-size': (15.5 * s).toFixed(1) });
  setSvgAttrs('svgTextAGF', { 'font-size': (15.5 * s).toFixed(1) });
  setSvgAttrs('legendTitle', { 'font-size': (12.5 * s).toFixed(1) });
  ['legOpenTxt', 'legClosedTxt', 'legTxtNorm', 'legTxtDe', 'legTxtFault', 'legTxtRec'].forEach((id) => {
    setSvgAttrs(id, { 'font-size': (13.5 * s).toFixed(1) });
  });
}

function setDiagramFontSizePreference(size) {
  if (!VALID_FONT_SIZES.includes(size)) return;
  currentDiagramFontSize = size;
  document.documentElement.setAttribute('data-diagram-font-size', size);
  try {
    localStorage.setItem(DIAGRAM_FONT_SIZE_STORAGE_KEY, size);
  } catch (e) {}
  syncDiagramFontSizeUI();
  if (typeof syncVscModifiedIndicators === 'function') {
    syncVscModifiedIndicators();
  }
  adaptDiagramToContainer();
  if (typeof lastTccRenderParams !== 'undefined' && lastTccRenderParams) {
    renderRelayTccCurve(
      lastTccRenderParams.segKey,
      lastTccRenderParams.activeCurrent,
      lastTccRenderParams.isGround,
      lastTccRenderParams.faultType
    );
  }
  if (currentFaultSegment && typeof renderSegmentGeometry === 'function') {
    renderSegmentGeometry(currentFaultSegment);
  }
  if (typeof lastCoordRenderParams !== 'undefined' && lastCoordRenderParams && typeof renderFeederCoordinogram === 'function') {
    renderFeederCoordinogram(
      lastCoordRenderParams.segKey,
      lastCoordRenderParams.activeCurrent,
      lastCoordRenderParams.isGround,
      lastCoordRenderParams.faultType,
      lastCoordRenderParams.displayMode
    );
  }
}

/* ==========================================================================
   2. PARAMETROS ELETRICOS E DE PROTECAO REAIS (RODRIGUES, 2015: TAB. 4.13)
   ========================================================================== */
const S_BASE = 100;
const V_BASE = 13.8;
const I_BASE = (S_BASE * 1000) / (Math.sqrt(3) * V_BASE);
const Z_BASE = (V_BASE * V_BASE) / S_BASE;
const RC_PU = 100 / Z_BASE;

const SOURCES = {
  AQZ: { id: 'AQZ', name: 'SE Aquiraz (AQZ)', z1: [0.0138, 0.4439], z0: [0.0, 0.3453] },
  ESB: { id: 'ESB', name: 'SE Eusébio (ESB)', z1: [0.03887, 0.510545], z0: [0.0, 0.3606] },
  AGF: { id: 'AGF', name: 'SE Água Fria (AGF)', z1: [0.009412, 0.695998], z0: [0.0, 0.635] }
};

const SEGMENTS_DATA = {
  T1:  { id: 'T1',  feeder: 'Alimentador 21I7 (AQ7)',         length: 5040, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 23,   z1: [0.623, 1.019],   z0: [1.0931, 4.1073], pathFromAQZ: ['T1'],                     bench: { i3f: 2622.2, i2f: 2270.9, ift: 1619.8, iftm: 78.4 }, upstreamRelay: '21I7', feederBreaker: '21I7', isolateSwitches: ['21I7', 'RS1'], tieSwitch: 'RL1', supportSource: 'ESB', normalSource: 'AQZ' },
  T2:  { id: 'T2',  feeder: 'Alimentador 21I7 (AQ7)',         length: 1190, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 57,   z1: [0.1471, 0.2407], z0: [0.2581, 0.9701], pathFromAQZ: ['T1', 'T2'],               bench: { i3f: 2231.1, i2f: 1932.2, ift: 1349.7, iftm: 78.1 }, upstreamRelay: 'RS1',  feederBreaker: '21I7', isolateSwitches: ['RS1', 'RL1'],  tieSwitch: null,  supportSource: 'AQZ', normalSource: 'AQZ' },
  T3:  { id: 'T3',  feeder: 'Alimentador 21I7 (AQ7)',         length: 1820, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 75,   z1: [0.225, 0.368],   z0: [0.3947, 1.4832], pathFromAQZ: ['T1', 'T2', 'T3'],         bench: { i3f: 1815.8, i2f: 1572.6, ift: 1075.3, iftm: 77.6 }, upstreamRelay: 'RS3',  feederBreaker: '21S7', isolateSwitches: ['RL1', 'RS3'],  tieSwitch: null,  supportSource: 'ESB', normalSource: 'ESB' },
  T4:  { id: 'T4',  feeder: 'Alimentador 21I7 (AQ7)',         length: 1090, cable: 'CAA 266 / Spacer 240',      amp: 475, load: 105,  z1: [0.1094, 0.1912], z0: [0.6965, 1.0783], pathFromAQZ: ['T1', 'T2', 'T3', 'T4'],   bench: { i3f: 1657.6, i2f: 1435.6, ift: 939.8,  iftm: 77.1 }, upstreamRelay: 'RS3',  feederBreaker: '21S7', isolateSwitches: ['RS3', '21S7'], tieSwitch: 'RL1', supportSource: 'AQZ', normalSource: 'ESB' },

  T5:  { id: 'T5',  feeder: 'Alimentador 21I6 (AQ6)',         length: 5165, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 21,   z1: [0.6384, 1.0442], z0: [1.1202, 4.2092], pathFromAQZ: ['T5'],                     bench: { i3f: 2574.9, i2f: 2229.9, ift: 1586.4, iftm: 78.4 }, upstreamRelay: '21I6', feederBreaker: '21I6', isolateSwitches: ['21I6', 'RS2'], tieSwitch: 'RL2', supportSource: 'ESB', normalSource: 'AQZ' },
  T6:  { id: 'T6',  feeder: 'Alimentador 21I6 (AQ6)',         length: 1682, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 106,  z1: [0.2079, 0.3401], z0: [0.3648, 1.3707], pathFromAQZ: ['T5', 'T6'],               bench: { i3f: 2070.7, i2f: 1793.3, ift: 1242.2, iftm: 77.9 }, upstreamRelay: 'RS2',  feederBreaker: '21I6', isolateSwitches: ['RS2', 'RL2'],  tieSwitch: null,  supportSource: 'AQZ', normalSource: 'AQZ' },
  T7:  { id: 'T7',  feeder: 'Interligação 21I6/21I5 (AQ6/AQ5)', length: 2250, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 39.7, z1: [0.2781, 0.4549], z0: [0.488, 1.8336], pathFromAQZ: ['T5', 'T6', 'T7'],        bench: { i3f: 1640.0, i2f: 1420.2, ift: 962.7,  iftm: 77.4 }, upstreamRelay: 'RS4',  feederBreaker: '21S1', isolateSwitches: ['RL2', 'RL3', '21S1'], tieSwitch: null, supportSource: 'AQZ', normalSource: 'ESB' },

  T8:  { id: 'T8',  feeder: 'Alimentador 21I5 (AQ5)',         length: 1999, cable: 'CAA 266,8 MCM (Partridge)', amp: 475, load: 83,   z1: [0.2471, 0.4041], z0: [0.4336, 1.6291], pathFromAQZ: ['T8'],                     bench: { i3f: 4715.1, i2f: 4083.4, ift: 3309.2, iftm: 79.2 }, upstreamRelay: '21I5', feederBreaker: '21I5', isolateSwitches: ['21I5', 'RS4'], tieSwitch: 'RL3', supportSource: 'ESB', normalSource: 'AQZ' },
  T9:  { id: 'T9',  feeder: 'Alimentador 21I5 (AQ5)',         length: 4114, cable: 'CAA 266 / CAA 1/0 (Poppy)', amp: 242, load: 62,   z1: [0.6826, 0.8576], z0: [1.0664, 3.3786], pathFromAQZ: ['T8', 'T9'],               bench: { i3f: 2146.3, i2f: 1858.8, ift: 1335.8, iftm: 77.9 }, upstreamRelay: 'RS4',  feederBreaker: '21I5', isolateSwitches: ['RS4', 'RL3'],  tieSwitch: null,  supportSource: 'AQZ', normalSource: 'AQZ' },
  T10: { id: 'T10', feeder: 'Alimentador 21I5 (AQ5)',         length: 4924, cable: 'CAA 266 / CAA 1/0 (Poppy)', amp: 242, load: 86.8, z1: [1.1207, 1.0716], z0: [1.58, 4.0889],   pathFromAQZ: ['T8', 'T9', 'T10'],        bench: { i3f: 1209.0, i2f: 1047.1, ift: 754.3,  iftm: 75.9 }, upstreamRelay: 'RS4',  feederBreaker: '21S1', isolateSwitches: ['RL3', '21S1'], tieSwitch: null,  supportSource: 'AQZ', normalSource: 'ESB' },
  T11: { id: 'T11', feeder: 'Alimentador 21I5 (AQ5)',         length: 1621, cable: 'CAA 266 / Spacer 240',      amp: 475, load: 28.6, z1: [0.1237, 0.2396], z0: [1.7452, 1.8968], pathFromAQZ: ['T8', 'T9', 'T10', 'T11'], bench: { i3f: 1122.6, i2f: 972.2,  ift: 638.5,  iftm: 74.9 }, upstreamRelay: 'RS4',  feederBreaker: '21S1', isolateSwitches: ['RL3', '21S1'], tieSwitch: 'RL2', supportSource: 'AQZ', normalSource: 'ESB' },

  T12: { id: 'T12', feeder: 'Alimentador 21I4 (AQ4)',         length: 9076, cable: 'CAA 266 / Cobre 95 mm2',    amp: 438, load: 126,  z1: [1.092, 1.8882],  z0: [1.9387, 7.4497], pathFromAQZ: ['T12'],                    bench: { i3f: 1621.0, i2f: 1403.8, ift: 955.7,  iftm: 77.4 }, upstreamRelay: '21I4', feederBreaker: '21I4', isolateSwitches: ['21I4', 'RS5'], tieSwitch: 'RL4', supportSource: 'AGF', normalSource: 'AQZ' },
  T13: { id: 'T13', feeder: 'Alimentador 21I4 (AQ4)',         length: 1890, cable: 'Cobre nu 95 mm2',           amp: 438, load: 42,   z1: [0.2197, 0.407],  z0: [0.396, 1.5652],  pathFromAQZ: ['T12', 'T13'],             bench: { i3f: 1374.9, i2f: 1190.7, ift: 801.8,  iftm: 76.9 }, upstreamRelay: 'RS5',  feederBreaker: '21I4', isolateSwitches: ['RS5', 'RS6'],  tieSwitch: 'RL4', supportSource: 'AGF', normalSource: 'AQZ' },
  T14: { id: 'T14', feeder: 'Alimentador 21I4 (AQ4)',         length: 3,    cable: 'Cobre nu 95 mm2',           amp: 438, load: 77,   z1: [0.0003, 0.0006], z0: [0.0006, 0.0025], pathFromAQZ: ['T12', 'T13', 'T14'],      bench: { i3f: 1374.5, i2f: 1190.4, ift: 801.6,  iftm: 76.9 }, upstreamRelay: 'RS6',  feederBreaker: '21I4', isolateSwitches: ['RS6', 'RL4'],  tieSwitch: null,  supportSource: 'AQZ', normalSource: 'AQZ' },
  T15: { id: 'T15', feeder: 'Alimentador 21I4 (AQ4)',         length: 5061, cable: 'Cobre nu 95 mm2',           amp: 438, load: 89,   z1: [0.5882, 1.0899], z0: [1.0604, 4.1912], pathFromAQZ: ['T12', 'T13', 'T14', 'T15'], bench: { i3f: 977.2, i2f: 846.3, ift: 560.1, iftm: 75.6 }, upstreamRelay: 'RS7',  feederBreaker: '21I2', isolateSwitches: ['RL4', 'RS7'],  tieSwitch: null,  supportSource: 'AGF', normalSource: 'AGF' },
  T16: { id: 'T16', feeder: 'Alimentador 21I4 (AQ4)',         length: 8384, cable: 'Spacer 240 / Cobre 95 mm2', amp: 438, load: 246,  z1: [0.835, 1.5732],  z0: [4.7614, 8.1305], pathFromAQZ: ['T12', 'T13', 'T14', 'T15', 'T16'], bench: { i3f: 690.1, i2f: 597.7, ift: 356.1, iftm: 72.0 }, upstreamRelay: 'RS7', feederBreaker: '21I2', isolateSwitches: ['RS7', '21I2'], tieSwitch: 'RL4', supportSource: 'AQZ', normalSource: 'AGF' }
};

const BUS_FAULT_DATA = {
  BUS_AQZ: {
    id: 'BUS_AQZ',
    isBus: true,
    busNodeId: 'SRC_AQZ',
    labelPt: 'Barramento 13,8 kV (SE AQZ)',
    labelEn: '13.8 kV Busbar (SE AQZ)',
    feeder: 'Barramento 13,8 kV · SE Aquiraz (AQZ)',
    feederEn: '13.8 kV Busbar · SE Aquiraz (AQZ)',
    length: 0,
    cable: 'Barramento Tubular MT 13,8 kV (SE AQZ)',
    amp: 1254,
    load: 357,
    z1: [0, 0],
    z0: [0, 0],
    pathFromAQZ: [],
    bench: null,
    upstreamRelay: '01Z2',
    feederBreaker: '01Z1 / 01Z2',
    isolateSwitches: ['01Z1', '01Z2'],
    tieSwitch: null,
    supportSource: null,
    normalSource: 'AQZ'
  },
  BUS_ESB: {
    id: 'BUS_ESB',
    isBus: true,
    busNodeId: 'SRC_ESB',
    labelPt: 'Barramento 13,8 kV (SE ESB)',
    labelEn: '13.8 kV Busbar (SE ESB)',
    feeder: 'Barramento 13,8 kV · SE Eusébio (ESB)',
    feederEn: '13.8 kV Busbar · SE Eusébio (ESB)',
    length: 0,
    cable: 'Barramento Tubular MT 13,8 kV (SE ESB)',
    amp: 1254,
    load: 296,
    z1: [0, 0],
    z0: [0, 0],
    pathFromAQZ: [],
    bench: null,
    upstreamRelay: '01Z_ESB',
    feederBreaker: '01Z ESB (Barra)',
    isolateSwitches: ['21S7', '21S1'],
    tieSwitch: null,
    supportSource: null,
    normalSource: 'ESB'
  },
  BUS_AGF: {
    id: 'BUS_AGF',
    isBus: true,
    busNodeId: 'SRC_AGF',
    labelPt: 'Barramento 13,8 kV (SE AGF)',
    labelEn: '13.8 kV Busbar (SE AGF)',
    feeder: 'Barramento 13,8 kV · SE Água Fria (AGF)',
    feederEn: '13.8 kV Busbar · SE Água Fria (AGF)',
    length: 0,
    cable: 'Barramento Tubular MT 13,8 kV (SE AGF)',
    amp: 1254,
    load: 335,
    z1: [0, 0],
    z0: [0, 0],
    pathFromAQZ: [],
    bench: null,
    upstreamRelay: '01Z_AGF',
    feederBreaker: '01Z AGF (Barra)',
    isolateSwitches: ['21I2'],
    tieSwitch: null,
    supportSource: null,
    normalSource: 'AGF'
  }
};

function getFaultTargetData(key) {
  if (!key) return null;
  return SEGMENTS_DATA[key] || BUS_FAULT_DATA[key] || null;
}

function isBusFaultKey(key) {
  return Boolean(key && BUS_FAULT_DATA[key]);
}

// Parâmetros fiéis à Tabela 4.13 do TCC (incluindo shots e deadTime 79OI em segundos)
const RELAYS_DATA = {
  '21I7': { id: '21I7', cycle: '1I+2T', shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 500, phase: { pickup: 570, dial: 0.23, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 26, dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } },
  '21I6': { id: '21I6', cycle: '1I+2T', shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 500, phase: { pickup: 570, dial: 0.23, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 26, dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } },
  '21I5': { id: '21I5', cycle: '1I+2T', shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 500, phase: { pickup: 570, dial: 0.23, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 26, dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } },
  '21I4': { id: '21I4', cycle: '1I+2T', shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 500, phase: { pickup: 570, dial: 0.23, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 26, dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } },
  'RS1':  { id: 'RS1',  cycle: '3I',    shots: ['I', 'I', 'I'],      deadTime: 11.0, rtc: 300, phase: { pickup: 513, dial: 0.05, inst: 2309,   instDelay: 0.05, curve: 'MI' }, ground: { pickup: 24, dial: 0.21, inst: 480,  instDelay: 0.05, curve: 'MI' } },
  'RS2':  { id: 'RS2',  cycle: '3I',    shots: ['I', 'I', 'I'],      deadTime: 11.0, rtc: 300, phase: { pickup: 513, dial: 0.05, inst: 2172,   instDelay: 0.05, curve: 'MI' }, ground: { pickup: 24, dial: 0.21, inst: 480,  instDelay: 0.05, curve: 'MI' } },
  'RS3':  { id: 'RS3',  cycle: '1I',    shots: ['I'],                deadTime: 13.0, rtc: 300, phase: { pickup: 416, dial: 0.05, inst: 1618,   instDelay: 0.01, curve: 'MI' }, ground: { pickup: 22, dial: 0.05, inst: 120,  instDelay: 0.01, curve: 'MI' } },
  'RS4':  { id: 'RS4',  cycle: '3I',    shots: ['I', 'I', 'I'],      deadTime: 11.0, rtc: 300, phase: { pickup: 315, dial: 0.10, inst: 2660.1, instDelay: 0.05, curve: 'MI' }, ground: { pickup: 24, dial: 0.21, inst: 480,  instDelay: 0.05, curve: 'MI' } },
  'RS5':  { id: 'RS5',  cycle: '3I',    shots: ['I', 'I', 'I'],      deadTime: 11.0, rtc: 300, phase: { pickup: 513, dial: 0.05, inst: 1424.1, instDelay: 0.05, curve: 'MI' }, ground: { pickup: 24, dial: 0.21, inst: 480,  instDelay: 0.05, curve: 'MI' } },
  'RS6':    { id: 'RS6',    cycle: '2I',        shots: ['I', 'I'],           deadTime: 12.0, rtc: 300, phase: { pickup: 462,   dial: 0.05, inst: 1374.6, instDelay: 0.02, curve: 'MI' }, ground: { pickup: 22,  dial: 0.15, inst: 240,  instDelay: 0.02, curve: 'MI' } },
  'RS7':    { id: 'RS7',    cycle: '1I',        shots: ['I'],                deadTime: 13.0, rtc: 300, phase: { pickup: 416,   dial: 0.05, inst: 977,    instDelay: 0.02, curve: 'MI' }, ground: { pickup: 20,  dial: 0.05, inst: 120,  instDelay: 0.02, curve: 'MI' } },
  '01Z1':   { id: '01Z1',   label: '01Z1 (Barra)', cycle: 'Bloqueado',       shots: ['I'],                deadTime: 10.0, rtc: 800, phase: { pickup: 941,   dial: 0.20, inst: 4079,   instDelay: 0.10, curve: 'NI' }, ground: { pickup: 188, dial: 0.30, inst: 4079, instDelay: 0.10, curve: 'NI' } },
  '01Z2':   { id: '01Z2',   label: '01Z2 (Barra)', cycle: 'Bloqueado',       shots: ['I'],                deadTime: 10.0, rtc: 800, phase: { pickup: 941,   dial: 0.20, inst: 4079,   instDelay: 0.10, curve: 'NI' }, ground: { pickup: 188, dial: 0.30, inst: 4079, instDelay: 0.10, curve: 'NI' } },
  '01Z_ESB':{ id: '01Z_ESB',label: 'SE ESB (Barra)', cycle: 'Bloqueado',     shots: ['I'],                deadTime: 10.0, rtc: 800, phase: { pickup: 941,   dial: 0.20, inst: 4079,   instDelay: 0.10, curve: 'NI' }, ground: { pickup: 188, dial: 0.30, inst: 4079, instDelay: 0.10, curve: 'NI' } },
  '01Z_AGF':{ id: '01Z_AGF',label: 'SE AGF (Barra)', cycle: 'Bloqueado',     shots: ['I'],                deadTime: 10.0, rtc: 800, phase: { pickup: 941,   dial: 0.20, inst: 4079,   instDelay: 0.10, curve: 'NI' }, ground: { pickup: 188, dial: 0.30, inst: 4079, instDelay: 0.10, curve: 'NI' } },
  'RL1':    { id: 'RL1',    cycle: '2I',        shots: ['I', 'I'],           deadTime: 12.0, rtc: 300, phase: { pickup: 461.7, dial: 0.05, inst: 1899,   instDelay: 0.03, curve: 'MI' }, ground: { pickup: 22,  dial: 0.15, inst: 240,  instDelay: 0.03, curve: 'MI' } },
  'RL2':    { id: 'RL2',    cycle: '2I',        shots: ['I', 'I'],           deadTime: 12.0, rtc: 300, phase: { pickup: 315,   dial: 0.05, inst: 1241.7, instDelay: 0.03, curve: 'MI' }, ground: { pickup: 22,  dial: 0.15, inst: 240,  instDelay: 0.03, curve: 'MI' } },
  'RL3_G1': { id: 'RL3_G1', label: 'RL3 (G1)',  cycle: '1I',                 shots: ['I'],                deadTime: 13.0, rtc: 300, phase: { pickup: 284,   dial: 0.05, inst: 858.3,  instDelay: 0.02, curve: 'MI' }, ground: { pickup: 20,  dial: 0.05, inst: 120,  instDelay: 0.02, curve: 'MI' } },
  'RL3_G2': { id: 'RL3_G2', label: 'RL3 (G2)',  cycle: '2I',                 shots: ['I', 'I'],           deadTime: 12.0, rtc: 300, phase: { pickup: 284,   dial: 0.05, inst: 1267.8, instDelay: 0.03, curve: 'MI' }, ground: { pickup: 22,  dial: 0.05, inst: 240,  instDelay: 0.03, curve: 'MI' } },
  'RL4':    { id: 'RL4',    cycle: '1I',        shots: ['I'],                deadTime: 13.0, rtc: 300, phase: { pickup: 416,   dial: 0.05, inst: 1057,   instDelay: 0.02, curve: 'MI' }, ground: { pickup: 20,  dial: 0.05, inst: 120,  instDelay: 0.02, curve: 'MI' } },
  '21S7':   { id: '21S7',   cycle: '1I+2T',     shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 500, phase: { pickup: 570,   dial: 0.20, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 24,  dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } },
  '21S1':   { id: '21S1',   cycle: '1I+2T',     shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 500, phase: { pickup: 570,   dial: 0.20, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 24,  dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } },
  '21I2':   { id: '21I2',   cycle: '1I+2T',     shots: ['I', 'I', 'T', 'T'], deadTime: 10.0, rtc: 300, phase: { pickup: 570,   dial: 0.14, inst: 2850,   instDelay: 0.10, curve: 'MI' }, ground: { pickup: 24,  dial: 0.43, inst: 2850, instDelay: 0.10, curve: 'MI' } }
};

const FEEDER_COORDINOGRAMS = {
  AL1: {
    id: 'AL1',
    title: 'Alimentador 21I7 (AQ7)',
    ref: 'Figs. 4.9 / 4.13',
    segments: ['T1', 'T2', 'T3', 'T4'],
    devices: ['01Z2', '21I7', 'RS1', 'RL1', 'RS3']
  },
  AL2: {
    id: 'AL2',
    title: 'Alimentador 21I6 (AQ6)',
    ref: 'Figs. 4.10 / 4.13',
    segments: ['T5', 'T6', 'T7'],
    devices: ['01Z2', '21I6', 'RS2', 'RL2', 'RL3_G1']
  },
  AL3: {
    id: 'AL3',
    title: 'Alimentador 21I5 (AQ5)',
    ref: 'Figs. 4.11 / 4.13',
    segments: ['T8', 'T9', 'T10', 'T11'],
    devices: ['01Z2', '21I5', 'RS4', 'RL3_G2']
  },
  AL4: {
    id: 'AL4',
    title: 'Alimentador 21I4 (AQ4)',
    ref: 'Figs. 4.12 / 4.13',
    segments: ['T12', 'T13', 'T14', 'T15', 'T16'],
    devices: ['01Z2', '21I4', 'RS5', 'RS6', 'RL4']
  }
};

function getFeederCoordinogramConfig(segKey) {
  const keys = Object.keys(FEEDER_COORDINOGRAMS);
  let base = FEEDER_COORDINOGRAMS.AL1;
  for (let i = 0; i < keys.length; i++) {
    const item = FEEDER_COORDINOGRAMS[keys[i]];
    if (item.segments.includes(segKey)) {
      base = item;
      break;
    }
  }
  const devices = base.devices.slice();
  if (segKey === 'T7' && !devices.includes('RS4')) {
    devices.push('RS4');
  }
  if ((segKey === 'T15' || segKey === 'T16') && !devices.includes('RS7')) {
    devices.push('RS7');
  }
  return {
    id: base.id,
    title: base.title,
    ref: base.ref,
    devices
  };
}

const SVG_NS = 'http://www.w3.org/2000/svg';

const transformersData = [
  { id: 'TR1', label: 'T1', specs: '10/12,5/15 MVA', hvBreaker: '12T1', mvBreaker: '01Z1', y: 252, leftSwitchState: 'closed', rightSwitchState: 'closed' },
  { id: 'TR2', label: 'T2', specs: '10/12,5/15 MVA', hvBreaker: '12T2', mvBreaker: '01Z2', y: 492, leftSwitchState: 'closed', rightSwitchState: 'closed' }
];

// Controle interno do algoritmo SRA / Self-Healing (GOOSE) e sinalização visual
// (GOOSE SL, 50/51, 50N/51N, 79, SRA)

const BASE_DIAGRAM_WIDTH = 1000;
const BASE_DIAGRAM_HEIGHT = 765;

const BASE_EQUIPMENT_DATA = [
  { id: '21I7', x: 274, y: 150, state: 'closed' },
  { id: 'RS1',  x: 390, y: 150, state: 'closed' },
  { id: 'RL1',  x: 515, y: 150, state: 'open'   },
  { id: 'RS3',  x: 650, y: 150, state: 'closed' },
  { id: '21S7', x: 891, y: 150, state: 'closed' },

  { id: '21I6', x: 270, y: 310, state: 'closed' },
  { id: 'RS2',  x: 395, y: 310, state: 'closed' },
  { id: 'RL2',  x: 515, y: 310, state: 'open'   },

  { id: '21I5', x: 270, y: 460, state: 'closed' },
  { id: 'RS4',  x: 400, y: 460, state: 'closed' },
  { id: 'RL3',  x: 535, y: 460, state: 'open'   },
  { id: '21S1', x: 891, y: 460, state: 'closed' },

  { id: '21I4', x: 258, y: 615, state: 'closed' },
  { id: 'RS5',  x: 395, y: 615, state: 'closed' },
  { id: 'RS6',  x: 530, y: 615, state: 'closed' },
  { id: 'RL4',  x: 641, y: 615, state: 'open'   },
  { id: 'RS7',  x: 768, y: 615, state: 'closed' },
  { id: '21I2', x: 893, y: 615, state: 'closed' }
];

const BASE_SEGMENT_LINES_GEOMETRY = [
  { zone: 'SRC_AQZ', x1: 220, y1: 150, x2: 274, y2: 150 },
  { zone: 'T1',      x1: 274, y1: 150, x2: 390, y2: 150 },
  { zone: 'T2',      x1: 390, y1: 150, x2: 515, y2: 150 },
  { zone: 'T3',      x1: 515, y1: 150, x2: 650, y2: 150 },
  { zone: 'T4',      x1: 650, y1: 150, x2: 891, y2: 150 },
  { zone: 'SRC_ESB', x1: 891, y1: 150, x2: 930, y2: 150 },

  { zone: 'SRC_AQZ', x1: 220, y1: 310, x2: 270, y2: 310 },
  { zone: 'T5',      x1: 270, y1: 310, x2: 395, y2: 310 },
  { zone: 'T6',      x1: 395, y1: 310, x2: 515, y2: 310 },
  { zone: 'T7',      x1: 515, y1: 310, x2: 712, y2: 310 },
  { zone: 'T7',      x1: 712, y1: 310, x2: 712, y2: 460 },

  { zone: 'SRC_AQZ', x1: 220, y1: 460, x2: 270, y2: 460 },
  { zone: 'T8',      x1: 270, y1: 460, x2: 400, y2: 460 },
  { zone: 'T9',      x1: 400, y1: 460, x2: 535, y2: 460 },
  { zone: 'T10',     x1: 535, y1: 460, x2: 712, y2: 460 },
  { zone: 'T11',     x1: 712, y1: 460, x2: 891, y2: 460 },
  { zone: 'SRC_ESB', x1: 891, y1: 460, x2: 930, y2: 460 },

  { zone: 'SRC_AQZ', x1: 220, y1: 615, x2: 258, y2: 615 },
  { zone: 'T12',     x1: 258, y1: 615, x2: 395, y2: 615 },
  { zone: 'T13',     x1: 395, y1: 615, x2: 530, y2: 615 },
  { zone: 'T14',     x1: 530, y1: 615, x2: 641, y2: 615 },
  { zone: 'T15',     x1: 641, y1: 615, x2: 768, y2: 615 },
  { zone: 'T16',     x1: 768, y1: 615, x2: 893, y2: 615 },
  { zone: 'SRC_AGF', x1: 893, y1: 615, x2: 930, y2: 615 }
];

const BASE_TARGET_LINES = [
  { targetId: 'BUS_AQZ',   x1: 220, y1: 68,  x2: 220, y2: 655, orientation: 'vertical',   manualOnly: true },
  { targetId: 'FEEDER_1',  x1: 220, y1: 150, x2: 930, y2: 150, orientation: 'horizontal' },
  { targetId: 'FEEDER_2',  x1: 220, y1: 310, x2: 712, y2: 310, orientation: 'horizontal' },
  { targetId: 'BRANCH_T7', x1: 712, y1: 310, x2: 712, y2: 460, orientation: 'vertical'   },
  { targetId: 'FEEDER_3',  x1: 220, y1: 460, x2: 930, y2: 460, orientation: 'horizontal' },
  { targetId: 'FEEDER_4',  x1: 220, y1: 615, x2: 930, y2: 615, orientation: 'horizontal' }
];

const BASE_SEGMENT_LABELS = [
  { code: 'T1',  length: '5.040 m', x: 332, y: 150 },
  { code: 'T2',  length: '1.190 m', x: 453, y: 150 },
  { code: 'T3',  length: '1.820 m', x: 583, y: 150 },
  { code: 'T4',  length: '1.090 m', x: 771, y: 150 },
  { code: 'T5',  length: '5.165 m', x: 333, y: 310 },
  { code: 'T6',  length: '1.682 m', x: 455, y: 310 },
  { code: 'T7',  length: '2.250 m', x: 758, y: 365, isVerticalBranch: true },
  { code: 'T8',  length: '1.999 m', x: 335, y: 460 },
  { code: 'T9',  length: '4.114 m', x: 468, y: 460 },
  { code: 'T10', length: '4.924 m', x: 624, y: 460 },
  { code: 'T11', length: '1.621 m', x: 802, y: 460 },
  { code: 'T12', length: '9.076 m', x: 327, y: 615 },
  { code: 'T13', length: '1.890 m', x: 463, y: 615 },
  { code: 'T14', length: '3 m',     x: 586, y: 615 },
  { code: 'T15', length: '5.061 m', x: 705, y: 615 },
  { code: 'T16', length: '8.384 m', x: 831, y: 615 }
];

let initialEquipmentData = JSON.parse(JSON.stringify(BASE_EQUIPMENT_DATA));
let SEGMENT_LINES_GEOMETRY = JSON.parse(JSON.stringify(BASE_SEGMENT_LINES_GEOMETRY));
let allTargetLines = JSON.parse(JSON.stringify(BASE_TARGET_LINES));
let segmentLabels = JSON.parse(JSON.stringify(BASE_SEGMENT_LABELS));


const SWITCH_GRAPH_EDGES = [
  { sw: '21I7', a: 'SRC_AQZ', b: 'T1' },
  { sw: 'RS1',  a: 'T1',      b: 'T2' },
  { sw: 'RL1',  a: 'T2',      b: 'T3' },
  { sw: 'RS3',  a: 'T3',      b: 'T4' },
  { sw: '21S7', a: 'T4',      b: 'SRC_ESB' },

  { sw: '21I6', a: 'SRC_AQZ', b: 'T5' },
  { sw: 'RS2',  a: 'T5',      b: 'T6' },
  { sw: 'RL2',  a: 'T6',      b: 'T7' },

  { sw: '21I5', a: 'SRC_AQZ', b: 'T8' },
  { sw: 'RS4',  a: 'T8',      b: 'T9' },
  { sw: 'RL3',  a: 'T9',      b: 'T10' },
  { sw: '21S1', a: 'T11',     b: 'SRC_ESB' },

  { sw: '21I4', a: 'SRC_AQZ', b: 'T12' },
  { sw: 'RS5',  a: 'T12',     b: 'T13' },
  { sw: 'RS6',  a: 'T13',     b: 'T14' },
  { sw: 'RL4',  a: 'T14',     b: 'T15' },
  { sw: 'RS7',  a: 'T15',     b: 'T16' },
  { sw: '21I2', a: 'T16',     b: 'SRC_AGF' }
];

// Estados da Simulação
let equipmentState = JSON.parse(JSON.stringify(initialEquipmentData));
let transformerState = JSON.parse(JSON.stringify(transformersData));
let faultsState = [];
let showLengths = true;
let showGrid = true;
let interactionMode = 'none';
let selectedFaultType = '3F';
let currentFaultSegment = null;
let flisrCompleted = false;
let activeSimulationTimers = [];
let activeIntervalTimer = null;
let undoStack = [];
let redoStack = [];

// Gerenciador de Reproducao da Simulacao (Play / Pause / Stop)
let simTimelineEvents = [];
let simCurrentTimeMs = 0;
let simNextEventIndex = 0;
let simLastTickTime = 0;
let simAnimationId = null;
let simState = 'idle'; // 'idle' | 'running' | 'paused' | 'completed'
let simPrePlayEquipmentSnapshot = null;
let simPrePlayTransformerSnapshot = null;
let simVisualPauseUntil = 0;
let simPauseRemainingMs = 0;

// Controles da aba Faltas do TCC: Seletividade Lógica (GOOSE), Self-Healing (SRA) e Falha de Disjuntor (50BF)
let logicalSelectivityEnabled = true;
let selfHealingEnabled = true;
let bf50Enabled = false;
let activeGooseVisuals = [];
let activeRelayBadges = {};

// Modo ativo da faixa de simulação ('tcc' | 'manual'), permanência da falta e posição proporcional no trecho
let activeSimRibbonMode = 'tcc';
let faultPermanenceMode = 'permanent'; // 'permanent' | 'temp_1' | 'temp_2' | 'temp_3'
let faultClearedByReclose = false;
let currentFaultPositionFraction = 1.0; // 0.0 (montante do trecho) a 1.0 (jusante do trecho)
let manualPosUnit = 'pct'; // 'pct' | 'km'
let showCurrentFlow = true;
let busOutages = { AQZ: false, ESB: false, AGF: false };

function createFreshSimModeState() {
  return {
    equipmentState: JSON.parse(JSON.stringify(initialEquipmentData)),
    transformerState: JSON.parse(JSON.stringify(transformersData)),
    faultsState: [],
    currentFaultSegment: null,
    currentFaultPositionFraction: 1.0,
    selectedFaultType: '3F',
    faultPermanenceMode: 'permanent',
    faultClearedByReclose: false,
    flisrCompleted: false,
    busOutages: { AQZ: false, ESB: false, AGF: false },
    simState: 'idle',
    simPrePlayEquipmentSnapshot: null,
    simPrePlayTransformerSnapshot: null,
    activeRelayBadges: {},
    undoStack: [],
    redoStack: [],
    coordModeOverride: null
  };
}

let simModeStates = {
  tcc: createFreshSimModeState(),
  manual: createFreshSimModeState()
};

function isEffectiveLogicalSelectivityEnabled() {
  return activeSimRibbonMode === 'tcc' && logicalSelectivityEnabled;
}

function isEffectiveSelfHealingEnabled() {
  return activeSimRibbonMode === 'tcc' && selfHealingEnabled;
}

function isEffective50BFEnabled() {
  return activeSimRibbonMode === 'tcc' && bf50Enabled;
}

function getRequestedTempClearAfterShots() {
  if (faultPermanenceMode === 'temp_1') return 1;
  if (faultPermanenceMode === 'temp_2') return 2;
  if (faultPermanenceMode === 'temp_3') return 3;
  return null;
}

function getEffectiveFaultFraction(segKey) {
  if (activeSimRibbonMode !== 'manual') return 1.0;
  if (segKey && currentFaultSegment && segKey !== currentFaultSegment) return 1.0;
  const f = Number(currentFaultPositionFraction);
  if (isNaN(f)) return 1.0;
  return Math.max(0, Math.min(1, f));
}

