/* ==========================================================================
   8. INTERACOES DO USUARIO E ALTERNANCIA DE TEMA
   ========================================================================== */
function toggleTheme() {
  userOverrodeTheme = true;
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  updateThemeButtonLabel();
  renderAll();
}

function resolveElectricalZone(targetId, x, y) {
  const svg = document.getElementById('unifilarSvg');
  const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
  const curWidth = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
  const baseX = unmapDiagramX(x, curWidth);

  if (targetId === 'FEEDER_1') {
    if (baseX < 390) return 'T1';
    if (baseX < 515) return 'T2';
    if (baseX < 650) return 'T3';
    return 'T4';
  }
  if (targetId === 'FEEDER_2') {
    if (baseX < 395) return 'T5';
    if (baseX < 515) return 'T6';
    return 'T7';
  }
  if (targetId === 'BRANCH_T7') return 'T7';
  if (targetId === 'FEEDER_3') {
    if (baseX < 400) return 'T8';
    if (baseX < 535) return 'T9';
    if (baseX < 712) return 'T10';
    return 'T11';
  }
  if (targetId === 'FEEDER_4') {
    if (baseX < 395) return 'T12';
    if (baseX < 530) return 'T13';
    if (baseX < 641) return 'T14';
    if (baseX < 768) return 'T15';
    return 'T16';
  }
  return 'T1';
}

function getSvgPoint(evt) {
  const svg = document.getElementById('unifilarSvg');
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  return pt.matrixTransform(ctm.inverse());
}

let isDraggingFaultBolt = false;

function insertFaultAtCoords(segId, rawX, rawY) {
  const seg = allTargetLines.find((s) => s.targetId === segId);
  let faultX = rawX, faultY = rawY;

  if (seg) {
    if (seg.orientation === 'horizontal') {
      faultX = Math.max(Math.min(seg.x1, seg.x2), Math.min(Math.max(seg.x1, seg.x2), rawX));
      faultY = seg.y1;
    } else {
      faultX = seg.x1;
      faultY = Math.max(Math.min(seg.y1, seg.y2), Math.min(Math.max(seg.y1, seg.y2), rawY));
    }
  }

  const zone = resolveElectricalZone(segId, faultX, faultY);
  const proj = typeof projectSvgPointToSegment === 'function'
    ? projectSvgPointToSegment(zone, faultX, faultY)
    : null;
  const finalX = proj ? proj.x : faultX;
  const finalY = proj ? proj.y : faultY;
  const frac = proj ? proj.fraction : 1.0;

  const svg = document.getElementById('unifilarSvg');
  const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
  const curWidth = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
  const baseX = proj ? proj.baseX : unmapDiagramX(finalX, curWidth);

  recordHistory();
  stopSimulation();
  currentFaultPositionFraction = frac;
  faultsState = [{ id: 'fault_' + Date.now(), x: Math.round(finalX), y: Math.round(finalY), baseX, zone, fraction: frac }];
  currentFaultSegment = zone;
  flisrCompleted = false;
  faultClearedByReclose = false;
  if (activeSimRibbonMode === 'manual') {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(equipmentState));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformerState));
  } else {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(initialEquipmentData));
    equipmentState = JSON.parse(JSON.stringify(initialEquipmentData));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformersData));
    transformerState = JSON.parse(JSON.stringify(transformersData));
  }
  setInteractionMode('none');
  if (typeof adaptFaultPermanenceForSegment === 'function') {
    adaptFaultPermanenceForSegment(zone);
  }

  expandSidePanel();
  renderAll();
  updateToolbarState();
  updateDidacticPanel();
  setupReadyDidacticPanel(zone);
  updateSimulationButtonsUI();
  if (typeof toggleFaultPermMenu === 'function') {
    toggleFaultPermMenu(null, activeSimRibbonMode, true);
  }
}

function startFaultBoltDrag(evt, index) {
  if (activeSimRibbonMode !== 'manual') return;
  if (evt.button !== undefined && evt.button > 0) return;

  evt.stopPropagation();
  evt.preventDefault();

  const fault = faultsState[index];
  if (!fault) return;

  recordHistory();
  if (simState === 'running' || simState === 'paused' || simState === 'completed') {
    stopSimulation();
  }
  isDraggingFaultBolt = true;

  const handleMove = (moveEvt) => {
    if (!isDraggingFaultBolt) return;
    const pt = getSvgPoint(moveEvt);
    const proj = projectSvgPointToClosestSegment(pt.x, pt.y);
    if (!proj) return;

    fault.x = Math.round(proj.x);
    fault.y = Math.round(proj.y);
    fault.baseX = proj.baseX;
    fault.zone = proj.zone;
    fault.fraction = proj.fraction;
    currentFaultSegment = proj.zone;
    currentFaultPositionFraction = proj.fraction;
    if (typeof adaptFaultPermanenceForSegment === 'function') {
      adaptFaultPermanenceForSegment(proj.zone);
    }

    renderAll();
    updateToolbarState();
    updateDidacticPanel();
    setupReadyDidacticPanel(proj.zone);
    updateSimulationButtonsUI();
  };

  const handleUp = () => {
    isDraggingFaultBolt = false;
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', handleUp);
    window.removeEventListener('pointercancel', handleUp);
    renderFaults();
  };

  window.addEventListener('pointermove', handleMove);
  window.addEventListener('pointerup', handleUp);
  window.addEventListener('pointercancel', handleUp);
  renderFaults();
}

function clearPlacedFault() {
  if (faultsState.length === 0) return;
  recordHistory();
  stopSimulation();
  faultsState = [];
  currentFaultSegment = null;
  currentFaultPositionFraction = 1.0;
  flisrCompleted = false;
  faultClearedByReclose = false;
  activeRelayBadges = {};
  setInteractionMode('none');

  renderAll();
  updateToolbarState();
  updateDidacticPanel();
  updateSimulationButtonsUI();
}

function handleManualSwitchClick(swId) {
  if (interactionMode !== 'manual_switch') return;
  stopSimulation();
  const currentState = getSwitchState(swId);
  const newState = currentState === 'closed' ? 'open' : 'closed';

  recordHistory();
  setSwitchState(swId, newState);
  if (activeSimRibbonMode === 'manual') {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(equipmentState));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformerState));
  }
  renderAll();
  updateToolbarState();
  if (currentFaultSegment) {
    if (typeof adaptFaultPermanenceForSegment === 'function') {
      adaptFaultPermanenceForSegment(currentFaultSegment);
    }
    updateToolbarState();
    updateDidacticPanel();
    setupReadyDidacticPanel(currentFaultSegment);
  }
  updateSimulationButtonsUI();
}

function setInteractionMode(mode) {
  interactionMode = mode;
  if (typeof closeFaultTypeMenu === 'function') closeFaultTypeMenu();
  if (typeof closeFaultPermMenu === 'function') closeFaultPermMenu();
  if (typeof closeProtectionMenu === 'function') closeProtectionMenu();
  if (typeof closeSpeedMenu === 'function') closeSpeedMenu();

  const canvasEl = document.getElementById('viewportCanvas');
  const btnFault = document.getElementById('btnFaultMode');
  const btnRemove = document.getElementById('btnRemoveFaultMode');
  const btnSwitch = document.getElementById('btnSwitchMode');
  const banner = document.getElementById('modeBanner');

  canvasEl.classList.remove('fault-mode-active', 'remove-fault-mode-active', 'manual-switch-mode-active');
  btnFault.classList.remove('active');
  btnRemove.classList.remove('active-danger');
  btnSwitch.classList.remove('active');
  banner.style.display = 'none';

  btnFault.title = typeof t === 'function'
    ? t('btn_insert_fault_title')
    : 'Selecionar tipo de falta (Trifásica, Bifásica, Fase-Terra ou Fase-Terra Mínima) para inserir no diagrama';

  if (mode === 'insert_fault') {
    canvasEl.classList.add('fault-mode-active');
    btnFault.classList.add('active');
    btnFault.title = typeof t === 'function'
      ? t('btn_insert_fault_active_title')
      : 'Modo inserção ativo: clique em um trecho da rede para posicionar a falta ou clique aqui para cancelar';
  } else if (mode === 'manual_switch') {
    canvasEl.classList.add('manual-switch-mode-active');
    btnSwitch.classList.add('active');
  }

  updateToolbarState();
}

function recordHistory() {
  undoStack.push(JSON.stringify({
    equipmentState,
    transformerState,
    faultsState,
    currentFaultSegment,
    currentFaultPositionFraction,
    selectedFaultType,
    faultPermanenceMode,
    flisrCompleted,
    faultClearedByReclose
  }));
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
  updateToolbarState();
}

function undo() {
  if (undoStack.length === 0) return;
  stopSimulation();
  redoStack.push(JSON.stringify({
    equipmentState,
    transformerState,
    faultsState,
    currentFaultSegment,
    currentFaultPositionFraction,
    selectedFaultType,
    faultPermanenceMode,
    flisrCompleted,
    faultClearedByReclose
  }));
  const state = JSON.parse(undoStack.pop());
  equipmentState = state.equipmentState;
  transformerState = state.transformerState;
  if (activeSimRibbonMode === 'manual') {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(equipmentState));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformerState));
  }
  faultsState = state.faultsState;
  currentFaultSegment = state.currentFaultSegment;
  currentFaultPositionFraction = typeof state.currentFaultPositionFraction === 'number' ? state.currentFaultPositionFraction : 1.0;
  if (state.selectedFaultType) selectedFaultType = state.selectedFaultType;
  if (state.faultPermanenceMode) faultPermanenceMode = state.faultPermanenceMode;
  flisrCompleted = state.flisrCompleted;
  faultClearedByReclose = Boolean(state.faultClearedByReclose);
  renderAll();
  updateToolbarState();
  updateDidacticPanel();
  if (currentFaultSegment && !flisrCompleted && !faultClearedByReclose) {
    setupReadyDidacticPanel(currentFaultSegment);
  }
  updateSimulationButtonsUI();
}

function redo() {
  if (redoStack.length === 0) return;
  stopSimulation();
  undoStack.push(JSON.stringify({
    equipmentState,
    transformerState,
    faultsState,
    currentFaultSegment,
    currentFaultPositionFraction,
    selectedFaultType,
    faultPermanenceMode,
    flisrCompleted,
    faultClearedByReclose
  }));
  const state = JSON.parse(redoStack.pop());
  equipmentState = state.equipmentState;
  transformerState = state.transformerState;
  if (activeSimRibbonMode === 'manual') {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(equipmentState));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformerState));
  }
  faultsState = state.faultsState;
  currentFaultSegment = state.currentFaultSegment;
  currentFaultPositionFraction = typeof state.currentFaultPositionFraction === 'number' ? state.currentFaultPositionFraction : 1.0;
  if (state.selectedFaultType) selectedFaultType = state.selectedFaultType;
  if (state.faultPermanenceMode) faultPermanenceMode = state.faultPermanenceMode;
  flisrCompleted = state.flisrCompleted;
  faultClearedByReclose = Boolean(state.faultClearedByReclose);
  renderAll();
  updateToolbarState();
  updateDidacticPanel();
  if (currentFaultSegment && !flisrCompleted && !faultClearedByReclose) {
    setupReadyDidacticPanel(currentFaultSegment);
  }
  updateSimulationButtonsUI();
}

function updateToolbarState() {
  document.getElementById('btnUndo').disabled = undoStack.length === 0;
  document.getElementById('btnRedo').disabled = redoStack.length === 0;
  document.getElementById('btnRemoveFaultMode').disabled = faultsState.length === 0;
  if (typeof syncFaultPermUI === 'function') {
    syncFaultPermUI();
  }
  updateSimulationButtonsUI();
}

function downloadDiagramAsPng() {
  const svgElement = document.getElementById('unifilarSvg');
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svgElement);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const bgFill = THEME_TOKENS[currentTheme].viewportBg;

  const img = new Image();
  img.onload = function () {
    const canvas = document.createElement('canvas');
    const scale = 2;
    const vb = svgElement.viewBox ? svgElement.viewBox.baseVal : null;
    const curW = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
    const curH = vb && vb.height ? vb.height : BASE_DIAGRAM_HEIGHT;
    canvas.width = curW * scale;
    canvas.height = curH * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `SE-Aquiraz-FLISR-${currentTheme}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  img.src = url;
}

window.addEventListener('DOMContentLoaded', function () {
  if (typeof applyDomTranslations === 'function') applyDomTranslations();
  if (typeof syncLanguageUI === 'function') syncLanguageUI();
  updateThemeButtonLabel();
  adaptDiagramToContainer();
  updateToolbarState();
  updateSimulationButtonsUI();
  updateDidacticPanel();
  syncConfigUI();
  syncFontSizeUI();
  syncDiagramFontSizeUI();
  syncCurrentFlowButtonsUI();
  syncProtectionToggleButtonsUI();
  if (typeof syncFaultPermUI === 'function') syncFaultPermUI();
  if (typeof initSidePanelResizer === 'function') initSidePanelResizer();

  setTimeout(() => {
    if (typeof openGuidedTourWelcome === 'function') openGuidedTourWelcome(false);
  }, 240);

  if (window.ResizeObserver) {
    const resizeObserver = new ResizeObserver(() => {
      scheduleDiagramAdaptation();
    });
    const canvasEl = document.getElementById('viewportCanvas');
    if (canvasEl) resizeObserver.observe(canvasEl);
  } else {
    window.addEventListener('resize', scheduleDiagramAdaptation);
  }

  // Escuta mudanças no tema do sistema operacional caso o usuário não tenha fixado manualmente
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!userOverrodeTheme) {
        currentTheme = e.matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', currentTheme);
        updateThemeButtonLabel();
        renderAll();
      }
    });
  }

  document.getElementById('btnRemoveFaultMode').addEventListener('click', () => {
    clearPlacedFault();
  });

  document.getElementById('btnSwitchMode').addEventListener('click', () => {
    setInteractionMode(interactionMode === 'manual_switch' ? 'none' : 'manual_switch');
  });

  document.getElementById('btnUndo').addEventListener('click', undo);
  document.getElementById('btnRedo').addEventListener('click', redo);

  document.getElementById('chkShowLengths').addEventListener('change', (e) => {
    showLengths = e.target.checked;
    renderFeedersAndSegments();
    if (typeof renderCurrentFlowOverlay === 'function') {
      renderCurrentFlowOverlay();
    }
  });

  document.getElementById('chkShowGrid').addEventListener('change', (e) => {
    showGrid = e.target.checked;
    const gridLayer = document.getElementById('svgGridLayer');
    if (gridLayer) gridLayer.style.display = showGrid ? 'block' : 'none';
  });

  const btnResetEl = document.getElementById('btnReset');
  if (btnResetEl) btnResetEl.addEventListener('click', resetSimulationNetwork);
  const btnResetManualEl = document.getElementById('btnResetManual');
  if (btnResetManualEl) btnResetManualEl.addEventListener('click', resetSimulationNetwork);

  document.getElementById('btnDownloadPng').addEventListener('click', downloadDiagramAsPng);
  document.getElementById('btnThemeToggle').addEventListener('click', toggleTheme);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const tourWelcome = document.getElementById('tourWelcomeModal');
      if (tourWelcome && tourWelcome.style.display !== 'none' && typeof dismissGuidedTourWelcome === 'function') {
        dismissGuidedTourWelcome(true);
        return;
      }
      if (typeof tourState !== 'undefined' && tourState.active && typeof exitGuidedTour === 'function') {
        exitGuidedTour(true);
        return;
      }
      const tccModal = document.getElementById('tccExpandedModal');
      if (tccModal && tccModal.classList.contains('open')) {
        closeTccExpandedModal();
        return;
      }
      closeFaultTypeMenu();
      closeFaultPermMenu();
      closeProtectionMenu();
      closeSpeedMenu();
      if (interactionMode !== 'none') {
        setInteractionMode('none');
        return;
      }
    }
    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    }
  });
});
