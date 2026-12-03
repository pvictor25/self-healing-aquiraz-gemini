/* ==========================================================================
   5. ATUALIZACAO DO PAINEL DIDATICO LATERAL
   ========================================================================== */

let activeFaultMenuSeg = null;
let activeFaultPermMenuMode = null;

function closeFaultTypeMenu() {
  const menu = document.getElementById('faultTypeDropdownMenu');
  if (menu) menu.style.display = 'none';
  document.querySelectorAll('.fault-dropdown-trigger').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('.manual-fault-trigger').forEach((b) => {
    b.classList.remove('menu-open');
    b.setAttribute('aria-expanded', 'false');
  });
  activeFaultMenuSeg = null;
}

function closeFaultPermMenu() {
  const menu = document.getElementById('faultPermDropdownMenu');
  if (menu) menu.style.display = 'none';
  document.querySelectorAll('.fault-perm-trigger').forEach((b) => {
    b.classList.remove('active', 'menu-open');
    b.setAttribute('aria-expanded', 'false');
  });
  activeFaultPermMenuMode = null;
}

function getCurrentFaultCycleCapabilities(segKey = currentFaultSegment) {
  const hasFault = Boolean(segKey && faultsState.length > 0);
  if (!hasFault) {
    return { hasFault: false, segKey: null, actingRelayId: null, cycle: null, numRecloses: 0, deadTime: 10.0 };
  }
  const snapshot = activeSimRibbonMode === 'manual' ? (simPrePlayEquipmentSnapshot || equipmentState) : null;
  let actingRelayId = typeof getEffectiveRelayIdForSegment === 'function'
    ? getEffectiveRelayIdForSegment(segKey, snapshot)
    : ((typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey)?.upstreamRelay : SEGMENTS_DATA[segKey]?.upstreamRelay) || '21I7');
  if (typeof getActiveFaultCurrentInfo === 'function' && typeof evaluateProtectionCoordination === 'function') {
    const info = getActiveFaultCurrentInfo(segKey, snapshot);
    if (info && info.sc && info.sc.energized) {
      const coord = evaluateProtectionCoordination(segKey, info.activeCurrent, info.isGround, null, snapshot);
      if (coord && coord.primaryId) actingRelayId = coord.primaryId;
    }
  }
  const relay = RELAYS_DATA[actingRelayId] || RELAYS_DATA['21I7'];
  const numShots = relay.shots ? relay.shots.length : 4;
  return {
    hasFault: true,
    segKey,
    actingRelayId,
    cycle: relay.cycle || '1I+2T',
    numRecloses: Math.max(0, numShots - 1),
    deadTime: relay.deadTime || 10.0
  };
}

function adaptFaultPermanenceForSegment(segKey = currentFaultSegment) {
  if (!segKey || faultsState.length === 0) {
    faultPermanenceMode = 'permanent';
    return;
  }
  const caps = getCurrentFaultCycleCapabilities(segKey);
  const reqClear = typeof getRequestedTempClearAfterShots === 'function'
    ? getRequestedTempClearAfterShots()
    : null;
  if (reqClear !== null && reqClear > caps.numRecloses) {
    faultPermanenceMode = 'permanent';
  }
}

function syncFaultPermUI() {
  const hasFault = Boolean(currentFaultSegment && faultsState.length > 0);
  if (!hasFault) {
    faultPermanenceMode = 'permanent';
    closeFaultPermMenu();
  } else {
    adaptFaultPermanenceForSegment(currentFaultSegment);
  }

  const shortLabels = {
    permanent: t('perm_short_perm'),
    temp_1: t('perm_short_t1'),
    temp_2: t('perm_short_t2'),
    temp_3: t('perm_short_t3')
  };
  const label = shortLabels[faultPermanenceMode] || t('perm_short_perm');
  const isTemp = hasFault && faultPermanenceMode !== 'permanent';
  const is50BFBlocked = typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled();

  ['Tcc', 'Manual'].forEach((sfx) => {
    const lbl = document.getElementById(`lblFaultPerm${sfx}`);
    const btn = document.getElementById(`btnFaultPerm${sfx}`);
    if (lbl) lbl.textContent = label;
    if (btn) {
      btn.disabled = !hasFault;
      btn.classList.toggle('is-temp', isTemp);
      if (!hasFault) {
        btn.title = t('perm_disabled_title');
      } else if (sfx === 'Tcc' && is50BFBlocked && isTemp) {
        btn.title = t('perm_blocked_50bf_title', { label });
      } else {
        btn.title = t('perm_enabled_title');
      }
    }
  });
}

function closeProtectionMenu() {
  const menu = document.getElementById('protectionDropdownMenu');
  if (menu) menu.style.display = 'none';
  const btn = document.getElementById('btnProtectionFunctions');
  if (btn) {
    btn.classList.remove('active', 'menu-open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

function renderProtectionMenuContent() {
  const menu = document.getElementById('protectionDropdownMenu');
  if (!menu) return;
  const rowHtml = (on, fnName, title, sub, isWarn = false) => {
    const pillCls = on ? (isWarn ? 'prot-state-pill is-on is-warn' : 'prot-state-pill is-on') : 'prot-state-pill';
    return `
      <button type="button" class="fault-dropdown-item fault-perm-item${on ? ' active' : ''}" onclick="event.stopPropagation(); ${fnName}();">
        <span class="fault-perm-item-head">
          <span>${title}</span>
          <span class="${pillCls}">${on ? 'ON' : 'OFF'}</span>
        </span>
        <span class="fault-perm-item-sub">${sub}</span>
      </button>
    `;
  };
  menu.innerHTML = `
    <div class="fault-perm-section-label">${t('prot_menu_section')}</div>
    ${rowHtml(logicalSelectivityEnabled, 'toggleLogicalSelectivity', t('prot_sl_title'), t('prot_sl_sub'))}
    ${rowHtml(selfHealingEnabled, 'toggleSelfHealing', t('prot_sh_title'), t('prot_sh_sub'))}
    <div class="fault-perm-divider"></div>
    ${rowHtml(bf50Enabled, 'toggle50BF', t('prot_bf_title'), t('prot_bf_sub'), true)}
  `;
}

function toggleProtectionMenu(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('protectionDropdownMenu');
  const triggerBtn = document.getElementById('btnProtectionFunctions');
  if (!menu || !triggerBtn) return;

  if (menu.style.display !== 'none') {
    closeProtectionMenu();
    return;
  }

  closeFaultPermMenu();
  closeFaultTypeMenu();
  closeSpeedMenu();
  triggerBtn.classList.add('active', 'menu-open');
  triggerBtn.setAttribute('aria-expanded', 'true');

  renderProtectionMenuContent();
  menu.style.display = 'flex';
  const rect = triggerBtn.getBoundingClientRect();
  menu.style.top = (rect.bottom + 4) + 'px';
  const menuWidth = menu.offsetWidth || 275;
  let left = rect.left;
  if (left + menuWidth > window.innerWidth - 10) {
    left = window.innerWidth - menuWidth - 10;
  }
  menu.style.left = Math.max(10, left) + 'px';
}

function toggleFaultPermMenu(event, mode, forceOpen = false) {
  if (event) event.stopPropagation();
  const hasFault = Boolean(currentFaultSegment && faultsState.length > 0);
  if (!hasFault) {
    closeFaultPermMenu();
    return;
  }

  const menu = document.getElementById('faultPermDropdownMenu');
  const triggerBtn = event
    ? event.currentTarget
    : document.getElementById(mode === 'manual' ? 'btnFaultPermManual' : 'btnFaultPermTcc');
  if (!menu || !triggerBtn) return;

  if (!forceOpen && activeFaultPermMenuMode === mode && menu.style.display !== 'none') {
    closeFaultPermMenu();
    return;
  }

  closeFaultPermMenu();
  closeFaultTypeMenu();
  closeSpeedMenu();
  closeProtectionMenu();

  const caps = getCurrentFaultCycleCapabilities(currentFaultSegment);
  adaptFaultPermanenceForSegment(currentFaultSegment);

  activeFaultPermMenuMode = mode;
  triggerBtn.classList.add('active', 'menu-open');
  triggerBtn.setAttribute('aria-expanded', 'true');

  const itemHtml = (val, title, sub) => {
    const activeCls = faultPermanenceMode === val ? ' active' : '';
    return `
      <button type="button" class="fault-dropdown-item fault-perm-item${activeCls}" onclick="event.stopPropagation(); selectFaultPermanence('${val}')">
        <span class="fault-perm-item-head">
          <span>${title}</span>
          <span class="fault-perm-check" aria-hidden="true">✓</span>
        </span>
        <span class="fault-perm-item-sub">${sub}</span>
      </button>
    `;
  };

  const deadStr = typeof fmtNum === 'function' ? fmtNum(caps.deadTime, 1) : Number(caps.deadTime).toFixed(1).replace('.', ',');
  let html = `
    <div class="fault-perm-section-label">${caps.segKey} · ${caps.actingRelayId} (${caps.cycle})</div>
    ${itemHtml(
      'permanent',
      caps.numRecloses > 0 ? t('perm_opt_perm_rec') : t('perm_opt_perm_single'),
      caps.numRecloses > 0
        ? t('perm_opt_perm_rec_sub', { n: caps.numRecloses })
        : t('perm_opt_perm_single_sub')
    )}
  `;

  if (caps.numRecloses >= 1) {
    html += itemHtml(
      'temp_1',
      t('perm_opt_temp1'),
      t('perm_opt_temp1_sub', { dead: deadStr })
    );
  }

  if (caps.numRecloses >= 2) {
    html += `
      <div class="fault-perm-divider"></div>
      <div class="fault-perm-section-label">${t('perm_opt_temp2_hdr', { cycle: caps.cycle })}</div>
      ${itemHtml(
        'temp_2',
        t('perm_opt_temp2'),
        t('perm_opt_temp2_sub', { dead: deadStr })
      )}
    `;
  }

  if (caps.numRecloses >= 3) {
    html += itemHtml(
      'temp_3',
      t('perm_opt_temp3'),
      t('perm_opt_temp3_sub', { dead: deadStr })
    );
  }

  if (caps.numRecloses === 0) {
    html += `<div class="fault-perm-item-sub" style="padding: 4px 10px 5px;">${t('perm_no_reclose_note', { relay: caps.actingRelayId, cycle: caps.cycle })}</div>`;
  }
  if (typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled()) {
    html += `<div class="fault-perm-item-sub" style="padding: 3px 10px 5px;">${t('perm_50bf_note')}</div>`;
  }

  menu.innerHTML = html;

  menu.style.display = 'flex';
  const rect = triggerBtn.getBoundingClientRect();
  menu.style.top = (rect.bottom + 4) + 'px';
  const menuWidth = menu.offsetWidth || 260;
  let left = rect.left;
  if (left + menuWidth > window.innerWidth - 10) {
    left = window.innerWidth - menuWidth - 10;
  }
  menu.style.left = Math.max(10, left) + 'px';
}

function selectFaultPermanence(permMode) {
  if (!['permanent', 'temp_1', 'temp_2', 'temp_3'].includes(permMode)) return;
  faultPermanenceMode = permMode;
  closeFaultPermMenu();
  syncFaultPermUI();
  refreshAfterProtectionOrFaultOptionChange();
}

const FAULT_TYPE_MENU_ITEMS = [
  { code: '3F',  labelKey: 'ft_3f',  titleKey: 'ft_3f_title' },
  { code: '2F',  labelKey: 'ft_2f',  titleKey: 'ft_2f_title' },
  { code: 'FT',  labelKey: 'ft_ft',  titleKey: 'ft_ft_title' },
  { code: 'FTm', labelKey: 'ft_ftm', titleKey: 'ft_ftm_title' }
];

function openFaultTypeDropdownAtButton(triggerBtn, menuKey, buildClickExpr, highlightType = null) {
  const menu = document.getElementById('faultTypeDropdownMenu');
  if (!menu || !triggerBtn) return;

  closeFaultTypeMenu();
  closeFaultPermMenu();
  closeProtectionMenu();
  closeSpeedMenu();
  activeFaultMenuSeg = menuKey;

  if (triggerBtn.classList.contains('manual-fault-trigger')) {
    triggerBtn.classList.add('menu-open');
    triggerBtn.setAttribute('aria-expanded', 'true');
  } else {
    triggerBtn.classList.add('active');
  }

  menu.innerHTML = FAULT_TYPE_MENU_ITEMS.map((item) => {
    const activeCls = highlightType === item.code ? ' active' : '';
    const clickExpr = buildClickExpr(item.code);
    return `
      <button type="button" class="fault-dropdown-item${activeCls}"
        title="${t(item.titleKey)}"
        onclick="event.stopPropagation(); ${clickExpr}">${t(item.labelKey)}</button>
    `;
  }).join('');

  menu.style.display = 'flex';
  const rect = triggerBtn.getBoundingClientRect();
  menu.style.top = (rect.bottom + 4) + 'px';
  let left = rect.left;
  const menuWidth = menu.offsetWidth || 150;
  if (left + menuWidth > window.innerWidth - 10) {
    left = window.innerWidth - menuWidth - 10;
  }
  menu.style.left = Math.max(10, left) + 'px';
}

function toggleFaultTypeMenu(event, segKey) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('faultTypeDropdownMenu');
  const triggerBtn = event ? event.currentTarget : document.getElementById(`btnFault${segKey}`);
  if (!menu || !triggerBtn) return;

  if (activeFaultMenuSeg === segKey && menu.style.display !== 'none') {
    closeFaultTypeMenu();
    return;
  }

  openFaultTypeDropdownAtButton(
    triggerBtn,
    segKey,
    (faultType) => `selectFaultTypeAndApply('${segKey}', '${faultType}')`
  );
}

function toggleManualFaultTypeMenu(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('faultTypeDropdownMenu');
  const triggerBtn = event ? event.currentTarget : document.getElementById('btnFaultMode');
  if (!menu || !triggerBtn) return;

  if (activeFaultMenuSeg === 'MANUAL' && menu.style.display !== 'none') {
    closeFaultTypeMenu();
    return;
  }

  if (typeof interactionMode !== 'undefined' && interactionMode === 'insert_fault') {
    setInteractionMode('none');
    return;
  }

  const activeType = (typeof faultsState !== 'undefined' && faultsState.length > 0) ? selectedFaultType : null;
  openFaultTypeDropdownAtButton(
    triggerBtn,
    'MANUAL',
    (faultType) => `selectManualFaultType('${faultType}')`,
    activeType
  );
}

function selectManualFaultType(faultType) {
  closeFaultTypeMenu();
  closeFaultPermMenu();
  closeProtectionMenu();
  closeSpeedMenu();

  selectedFaultType = faultType;
  if (typeof coordModeOverride !== 'undefined') {
    coordModeOverride = null;
  }

  if (currentFaultSegment && faultsState.length > 0) {
    refreshAfterProtectionOrFaultOptionChange();
  } else {
    updateDidacticPanel();
  }
  setInteractionMode('insert_fault');
}

function selectFaultTypeAndApply(segKey, faultType) {
  closeFaultTypeMenu();
  applyPresetFault(segKey, faultType);
}

let currentSimSpeed = 1.0;
let activeSpeedMenuMode = null;

function sliderValToSpeed(val) {
  val = Number(val);
  let spd = 1.0;
  if (val <= 100) {
    spd = 0.25 + (val / 100) * 0.25;
  } else if (val <= 200) {
    spd = 0.5 + ((val - 100) / 100) * 0.5;
  } else if (val <= 300) {
    spd = 1.0 + ((val - 200) / 100) * 1.0;
  } else if (val <= 400) {
    spd = 2.0 + ((val - 300) / 100) * 1.0;
  } else {
    spd = 3.0 + ((val - 400) / 100) * 2.0;
  }
  return Math.round(spd * 20) / 20;
}

function speedToSliderVal(spd) {
  spd = Math.max(0.25, Math.min(5.0, Number(spd)));
  if (spd <= 0.5) {
    return Math.round(((spd - 0.25) / 0.25) * 100);
  } else if (spd <= 1.0) {
    return Math.round(100 + ((spd - 0.5) / 0.5) * 100);
  } else if (spd <= 2.0) {
    return Math.round(200 + ((spd - 1.0) / 1.0) * 100);
  } else if (spd <= 3.0) {
    return Math.round(300 + ((spd - 2.0) / 1.0) * 100);
  } else {
    return Math.round(400 + ((spd - 3.0) / 2.0) * 100);
  }
}

function formatSpeed(spd) {
  spd = Math.round(spd * 20) / 20;
  if (Number.isInteger(spd)) {
    return `${spd}x`;
  }
  const s = spd.toFixed(2);
  if (s.endsWith('0')) {
    return `${spd.toFixed(1)}x`;
  }
  return `${s}x`;
}

function setSimulationSpeed(spd) {
  currentSimSpeed = Math.max(0.25, Math.min(5.0, spd));
  const formatted = formatSpeed(currentSimSpeed);

  const btnTcc = document.getElementById('btnSpeedTcc');
  const btnManual = document.getElementById('btnSpeedManual');
  if (btnTcc) btnTcc.textContent = formatted;
  if (btnManual) btnManual.textContent = formatted;

  const menuVal = document.getElementById('speedMenuValue');
  if (menuVal) menuVal.textContent = formatted;

  document.querySelectorAll('.speed-tick-mark').forEach((mark) => {
    const markSpeed = parseFloat(mark.getAttribute('data-speed'));
    if (Math.abs(markSpeed - currentSimSpeed) < 0.02) {
      mark.classList.add('active');
    } else {
      mark.classList.remove('active');
    }
  });

  document.querySelectorAll('.speed-dot').forEach((dot) => {
    const dotSpeed = parseFloat(dot.getAttribute('data-speed'));
    if (Math.abs(dotSpeed - currentSimSpeed) < 0.02) {
      dot.classList.add('active');
    } else {
      dot.classList.remove('active');
    }
  });
}

function onSpeedSliderInput(val) {
  const spd = sliderValToSpeed(val);
  setSimulationSpeed(spd);
}

function setSpeedDirect(spd) {
  setSimulationSpeed(spd);
  const slider = document.getElementById('simSpeedSlider');
  if (slider) {
    slider.value = speedToSliderVal(spd);
  }
}

function closeSpeedMenu() {
  const menu = document.getElementById('speedDropdownMenu');
  if (menu) menu.style.display = 'none';
  document.querySelectorAll('.btn-sim-speed').forEach((b) => b.classList.remove('active'));
  activeSpeedMenuMode = null;
}

function toggleSpeedMenu(event, mode) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('speedDropdownMenu');
  const triggerBtn = event ? event.currentTarget : document.getElementById(mode === 'manual' ? 'btnSpeedManual' : 'btnSpeedTcc');
  if (!menu || !triggerBtn) return;

  if (activeSpeedMenuMode === mode && menu.style.display !== 'none') {
    closeSpeedMenu();
    return;
  }

  closeSpeedMenu();
  closeFaultTypeMenu();
  closeFaultPermMenu();
  activeSpeedMenuMode = mode;
  triggerBtn.classList.add('active');

  const slider = document.getElementById('simSpeedSlider');
  if (slider) {
    slider.value = speedToSliderVal(currentSimSpeed);
  }
  setSimulationSpeed(currentSimSpeed);

  menu.style.display = 'flex';
  const rect = triggerBtn.getBoundingClientRect();
  menu.style.top = (rect.bottom + 4) + 'px';
  let left = rect.left;
  const menuWidth = 260;
  if (left + menuWidth > window.innerWidth - 10) {
    left = window.innerWidth - menuWidth - 10;
  }
  menu.style.left = Math.max(10, left) + 'px';
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('tutorialDropdownMenu');
  const btn = document.getElementById('btnTutorialDropdown');
  if (menu && menu.style.display !== 'none') {
    if (btn && !btn.contains(e.target) && !menu.contains(e.target)) {
      menu.style.display = 'none';
    }
  }

  const faultMenu = document.getElementById('faultTypeDropdownMenu');
  if (faultMenu && faultMenu.style.display !== 'none') {
    if (!faultMenu.contains(e.target) && !e.target.closest('.fault-dropdown-trigger, .manual-fault-trigger')) {
      closeFaultTypeMenu();
    }
  }

  const permMenu = document.getElementById('faultPermDropdownMenu');
  if (permMenu && permMenu.style.display !== 'none') {
    if (!permMenu.contains(e.target) && !e.target.closest('.fault-perm-trigger')) {
      closeFaultPermMenu();
    }
  }

  const protMenu = document.getElementById('protectionDropdownMenu');
  if (protMenu && protMenu.style.display !== 'none') {
    if (!protMenu.contains(e.target) && !e.target.closest('.protection-menu-trigger')) {
      closeProtectionMenu();
    }
  }

  const speedMenu = document.getElementById('speedDropdownMenu');
  if (speedMenu && speedMenu.style.display !== 'none') {
    if (!speedMenu.contains(e.target) && !e.target.closest('.btn-sim-speed')) {
      closeSpeedMenu();
    }
  }
});

window.addEventListener('resize', () => {
  closeFaultTypeMenu();
  closeFaultPermMenu();
  closeProtectionMenu();
  closeSpeedMenu();
});

function saveCurrentSimModeState(mode) {
  if (mode !== 'tcc' && mode !== 'manual') return;
  const wasRunningOrAutoPaused = simState === 'running' || (typeof simAutoPausedRibbonTab !== 'undefined' && simAutoPausedRibbonTab === mode);
  if (simState === 'running') {
    pauseSimulation();
  }
  simModeStates[mode] = {
    equipmentState: JSON.parse(JSON.stringify(equipmentState)),
    transformerState: JSON.parse(JSON.stringify(transformerState)),
    faultsState: JSON.parse(JSON.stringify(faultsState)),
    currentFaultSegment,
    currentFaultPositionFraction,
    selectedFaultType,
    faultPermanenceMode,
    faultClearedByReclose,
    flisrCompleted,
    busOutages: typeof busOutages !== 'undefined' ? JSON.parse(JSON.stringify(busOutages)) : { AQZ: false, ESB: false, AGF: false },
    simState,
    autoResumeOnReturn: wasRunningOrAutoPaused && simState === 'paused',
    simCurrentTimeMs: typeof simCurrentTimeMs !== 'undefined' ? simCurrentTimeMs : 0,
    simNextEventIndex: typeof simNextEventIndex !== 'undefined' ? simNextEventIndex : 0,
    simPauseRemainingMs: typeof simPauseRemainingMs !== 'undefined' ? simPauseRemainingMs : 0,
    simTimelineEvents: typeof simTimelineEvents !== 'undefined' && Array.isArray(simTimelineEvents) ? simTimelineEvents.slice() : [],
    gooseVisualsSnapshot: typeof activeGooseVisuals !== 'undefined' ? activeGooseVisuals.map((v) => ({ ...v })) : [],
    progressSnapshot: typeof captureSimUiProgress === 'function' ? captureSimUiProgress() : null,
    simPrePlayEquipmentSnapshot: simPrePlayEquipmentSnapshot ? JSON.parse(JSON.stringify(simPrePlayEquipmentSnapshot)) : null,
    simPrePlayTransformerSnapshot: simPrePlayTransformerSnapshot ? JSON.parse(JSON.stringify(simPrePlayTransformerSnapshot)) : null,
    activeRelayBadges: JSON.parse(JSON.stringify(activeRelayBadges || {})),
    undoStack: undoStack.slice(),
    redoStack: redoStack.slice(),
    coordModeOverride: typeof coordModeOverride !== 'undefined' ? coordModeOverride : null
  };
}

function restoreSimModeState(mode) {
  if (mode !== 'tcc' && mode !== 'manual') return;
  if (simAnimationId) {
    cancelAnimationFrame(simAnimationId);
    simAnimationId = null;
  }
  clearSimulationTimers();
  clearGooseVisuals();
  if (typeof clearSimAutoPauseFlags === 'function') clearSimAutoPauseFlags();
  if (interactionMode !== 'none') {
    setInteractionMode('none');
  }

  const saved = simModeStates[mode] || createFreshSimModeState();
  equipmentState = JSON.parse(JSON.stringify(saved.equipmentState));
  transformerState = JSON.parse(JSON.stringify(saved.transformerState));
  faultsState = JSON.parse(JSON.stringify(saved.faultsState));
  currentFaultSegment = saved.currentFaultSegment;
  currentFaultPositionFraction = typeof saved.currentFaultPositionFraction === 'number' ? saved.currentFaultPositionFraction : 1.0;
  selectedFaultType = saved.selectedFaultType || '3F';
  faultPermanenceMode = saved.faultPermanenceMode || 'permanent';
  faultClearedByReclose = Boolean(saved.faultClearedByReclose);
  flisrCompleted = Boolean(saved.flisrCompleted);
  if (typeof busOutages !== 'undefined') {
    busOutages = saved.busOutages ? JSON.parse(JSON.stringify(saved.busOutages)) : { AQZ: false, ESB: false, AGF: false };
  }
  simState = saved.simState || 'idle';
  simCurrentTimeMs = typeof saved.simCurrentTimeMs === 'number' ? saved.simCurrentTimeMs : 0;
  simNextEventIndex = typeof saved.simNextEventIndex === 'number' ? saved.simNextEventIndex : 0;
  simPauseRemainingMs = typeof saved.simPauseRemainingMs === 'number' ? saved.simPauseRemainingMs : 0;
  simTimelineEvents = Array.isArray(saved.simTimelineEvents) ? saved.simTimelineEvents.slice() : [];
  simPrePlayEquipmentSnapshot = saved.simPrePlayEquipmentSnapshot ? JSON.parse(JSON.stringify(saved.simPrePlayEquipmentSnapshot)) : null;
  simPrePlayTransformerSnapshot = saved.simPrePlayTransformerSnapshot ? JSON.parse(JSON.stringify(saved.simPrePlayTransformerSnapshot)) : null;
  activeRelayBadges = JSON.parse(JSON.stringify(saved.activeRelayBadges || {}));
  undoStack = saved.undoStack ? saved.undoStack.slice() : [];
  redoStack = saved.redoStack ? saved.redoStack.slice() : [];
  if (typeof coordModeOverride !== 'undefined') {
    coordModeOverride = saved.coordModeOverride || null;
  }

  syncFaultPermUI();
  syncProtectionToggleButtonsUI();

  const svg = document.getElementById('unifilarSvg');
  const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
  const vWidth = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
  faultsState.forEach((fault) => {
    const isBus = typeof isBusFaultKey === 'function' && isBusFaultKey(fault.zone);
    if (mode === 'manual' && !isBus && typeof fault.fraction === 'number' && fault.zone && typeof getPointOnSegmentAtFraction === 'function') {
      const pt = getPointOnSegmentAtFraction(fault.zone, fault.fraction);
      if (pt) {
        fault.x = Math.round(pt.x);
        fault.y = Math.round(pt.y);
        fault.baseX = pt.baseX;
      }
    } else if (fault.baseX) {
      fault.x = Math.round(mapDiagramX(fault.baseX, vWidth));
    }
  });

  if (currentFaultSegment && simState === 'completed') {
    finalizeSelfHealingState(currentFaultSegment, { silent: true });
    updateDidacticPanel();
  } else if (currentFaultSegment && simState === 'paused') {
    renderAll();
    updateDidacticPanel();
    if (saved.progressSnapshot && typeof restoreSimUiProgress === 'function') {
      restoreSimUiProgress(saved.progressSnapshot);
    }
    if (Array.isArray(saved.gooseVisualsSnapshot) && saved.gooseVisualsSnapshot.length && typeof activeGooseVisuals !== 'undefined') {
      activeGooseVisuals = saved.gooseVisualsSnapshot.map((v) => ({ ...v }));
      if (typeof isGooseVisualsPaused !== 'undefined') isGooseVisualsPaused = true;
      if (typeof renderGooseOverlay === 'function') renderGooseOverlay();
    }
    const skipBtn = document.getElementById('btnSkipToEnd');
    if (skipBtn) skipBtn.disabled = false;
  } else {
    renderAll();
    updateDidacticPanel();
    if (currentFaultSegment) {
      setupReadyDidacticPanel(currentFaultSegment);
    }
  }
  updateToolbarState();
  updateSimulationButtonsUI();

  if (saved.autoResumeOnReturn && simState === 'paused' && !document.hidden) {
    saved.autoResumeOnReturn = false;
    startSimulation();
  }
}

function switchRibbonTab(tabName) {
  closeFaultTypeMenu();
  closeFaultPermMenu();
  closeProtectionMenu();
  closeSpeedMenu();
  const prevRibbonTab = typeof currentRibbonTab !== 'undefined' ? currentRibbonTab : activeSimRibbonMode;
  const prevSimMode = activeSimRibbonMode;
  const isLeavingToNonSimTab = (tabName === 'config' || tabName === 'tutorial') && (prevRibbonTab === 'tcc' || prevRibbonTab === 'manual');
  if (isLeavingToNonSimTab && simState === 'running') {
    if (typeof simAutoPausedRibbonTab !== 'undefined') {
      simAutoPausedRibbonTab = prevSimMode;
    }
    pauseSimulation();
  }

  const isSwitchingSimMode = (tabName === 'tcc' || tabName === 'manual') && prevSimMode !== tabName;
  if (isSwitchingSimMode) {
    saveCurrentSimModeState(prevSimMode);
    activeSimRibbonMode = tabName;
  }
  if (typeof currentRibbonTab !== 'undefined') {
    currentRibbonTab = tabName;
  }

  const tabs = {
    'tcc': { btn: 'ribbonTabTcc', pane: 'ribbonPaneTcc' },
    'manual': { btn: 'ribbonTabManual', pane: 'ribbonPaneManual' },
    'config': { btn: 'ribbonTabConfig', pane: 'ribbonPaneConfig' },
    'tutorial': { btn: 'ribbonTabTutorial', pane: 'ribbonPaneTutorial' }
  };

  Object.keys(tabs).forEach(k => {
    const isTarget = (k === tabName);
    const tabEl = document.getElementById(tabs[k].btn);
    const paneEl = document.getElementById(tabs[k].pane);
    if (tabEl) {
      if (isTarget) {
        tabEl.classList.add('active');
      } else {
        tabEl.classList.remove('active');
      }
    }
    if (paneEl) {
      if (isTarget) {
        paneEl.classList.add('active');
      } else {
        paneEl.classList.remove('active');
      }
    }
  });

  const mainWs = document.getElementById('mainWorkspace');
  const tutWs = document.getElementById('tutorialWorkspace');
  const configWs = document.getElementById('configWorkspace');

  if (tabName === 'tutorial') {
    if (mainWs) mainWs.style.display = 'none';
    if (configWs) configWs.style.display = 'none';
    if (tutWs) {
      tutWs.style.display = 'flex';
      renderTutorialTopic(currentTutorialId);
    }
  } else if (tabName === 'config') {
    if (mainWs) mainWs.style.display = 'none';
    if (tutWs) tutWs.style.display = 'none';
    if (configWs) {
      configWs.style.display = 'flex';
      syncConfigUI();
    }
  } else {
    if (configWs) configWs.style.display = 'none';
    if (tutWs) tutWs.style.display = 'none';
    if (mainWs) {
      mainWs.style.display = 'flex';
      if (typeof syncSidePanelResizerState === 'function') {
        syncSidePanelResizerState();
      }
      if (typeof scheduleDiagramAdaptation === 'function') {
        scheduleDiagramAdaptation();
      }
    }
  }

  if (isSwitchingSimMode) {
    restoreSimModeState(tabName);
  } else if (
    (tabName === 'tcc' || tabName === 'manual') &&
    typeof simAutoPausedRibbonTab !== 'undefined' &&
    simAutoPausedRibbonTab === tabName &&
    simState === 'paused' &&
    !document.hidden
  ) {
    simAutoPausedRibbonTab = null;
    simAutoPausedBrowserTab = false;
    startSimulation();
  }
}

/* ==========================================================================
   GERENCIAMENTO DE CONFIGURACOES E DELAY ENTRE ETAPAS
   ========================================================================== */
const SIM_TIMING_MODE_STORAGE_KEY = 'simulador_timing_mode';
let simTimingMode = 'didactic'; // 'didactic' | 'realtime'
let simStepDelayEnabled = true;
let simStepDelaySeconds = 1.0;

try {
  const savedTimingMode = localStorage.getItem(SIM_TIMING_MODE_STORAGE_KEY);
  if (savedTimingMode === 'didactic' || savedTimingMode === 'realtime') {
    simTimingMode = savedTimingMode;
  }
  const savedDelayEnabled = localStorage.getItem('simStepDelayEnabled');
  if (savedDelayEnabled !== null) {
    simStepDelayEnabled = savedDelayEnabled === 'true';
  }
  const savedDelaySeconds = localStorage.getItem('simStepDelaySeconds');
  if (savedDelaySeconds !== null) {
    simStepDelaySeconds = parseFloat(savedDelaySeconds) || 1.0;
  }
} catch (e) {}

function setSimulationTimingMode(mode) {
  if (mode !== 'didactic' && mode !== 'realtime') return;
  simTimingMode = mode;
  try {
    localStorage.setItem(SIM_TIMING_MODE_STORAGE_KEY, mode);
  } catch (e) {}
  syncConfigUI();
  if (currentFaultSegment) {
    if (simState === 'running' || simState === 'paused' || simState === 'completed') {
      stopSimulation();
    } else {
      setupReadyDidacticPanel(currentFaultSegment);
      updateDidacticPanel();
    }
    updateSimulationButtonsUI();
  }
}

function toggleStepDelayCheckbox(checked) {
  simStepDelayEnabled = checked;
  setSimulationStepDelay(simStepDelaySeconds, simStepDelayEnabled);
}

function updateStepDelayFromRange(val) {
  setSimulationStepDelay(val, simStepDelayEnabled);
}

function setSimulationStepDelay(val, enabled) {
  if (typeof val === 'number') {
    val = Math.max(0, Math.min(2.0, Math.round(val * 2) / 2));
    simStepDelaySeconds = val;
  }
  if (typeof enabled === 'boolean') {
    simStepDelayEnabled = enabled;
  }
  try {
    localStorage.setItem('simStepDelayEnabled', String(simStepDelayEnabled));
    localStorage.setItem('simStepDelaySeconds', String(simStepDelaySeconds));
  } catch (e) {}

  syncConfigUI();
}

let activeVscCategory = 'all';
let vscSearchQuery = '';

function normalizeVscText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function selectVscSettingsCategory(cat) {
  activeVscCategory = cat || 'all';
  document.querySelectorAll('.vsc-nav-item[data-vsc-cat]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-vsc-cat') === activeVscCategory);
  });
  applyVscSettingsVisibility();
  const pane = document.getElementById('vscSettingsPane');
  if (pane) pane.scrollTop = 0;
}

function filterVscSettings(rawQuery) {
  vscSearchQuery = String(rawQuery || '');
  const clearBtn = document.getElementById('cfgSearchClear');
  if (clearBtn) {
    clearBtn.style.display = vscSearchQuery.trim() ? 'inline-flex' : 'none';
  }
  if (vscSearchQuery.trim() && activeVscCategory !== 'all') {
    activeVscCategory = 'all';
    document.querySelectorAll('.vsc-nav-item[data-vsc-cat]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-vsc-cat') === 'all');
    });
  }
  applyVscSettingsVisibility();
}

function clearVscSettingsSearch() {
  const input = document.getElementById('cfgSearchInput');
  if (input) {
    input.value = '';
    input.focus();
  }
  filterVscSettings('');
}

function applyVscSettingsVisibility() {
  const q = normalizeVscText(vscSearchQuery);
  const groups = document.querySelectorAll('#vscSettingsPane .vsc-settings-group');
  let totalVisible = 0;

  groups.forEach((groupEl) => {
    const groupKey = groupEl.getAttribute('data-vsc-group');
    const inCategory = activeVscCategory === 'all' || groupKey === activeVscCategory;
    let groupVisible = 0;

    groupEl.querySelectorAll('.vsc-setting-item').forEach((itemEl) => {
      if (itemEl.id === 'realtimeDelaySection' && simTimingMode !== 'realtime') {
        itemEl.style.display = 'none';
        return;
      }
      let matchesQuery = true;
      if (q) {
        const hay = normalizeVscText(`${itemEl.textContent} ${itemEl.getAttribute('data-keywords') || ''}`);
        matchesQuery = hay.includes(q);
      }
      const visible = inCategory && matchesQuery;
      itemEl.style.display = visible ? 'flex' : 'none';
      if (visible) {
        groupVisible += 1;
        totalVisible += 1;
      }
    });

    groupEl.style.display = groupVisible > 0 ? 'flex' : 'none';
  });

  const emptyEl = document.getElementById('cfgEmptySearchState');
  if (emptyEl) {
    emptyEl.style.display = totalVisible === 0 ? 'block' : 'none';
  }

  const countEl = document.getElementById('cfgFilterCount');
  if (countEl) {
    const en = typeof isEn === 'function' && isEn();
    countEl.textContent = q
      ? (en
          ? `${totalVisible} ${totalVisible === 1 ? 'setting found' : 'settings found'}`
          : `${totalVisible} ${totalVisible === 1 ? 'configuração encontrada' : 'configurações encontradas'}`)
      : '';
  }
}

function syncVscModifiedIndicators() {
  const chkLengths = document.getElementById('chkShowLengths');
  const chkGrid = document.getElementById('chkShowGrid');
  const states = {
    timingMode: simTimingMode !== 'didactic',
    stepDelay: !simStepDelayEnabled || Math.abs(simStepDelaySeconds - 1.0) > 0.05,
    language: typeof currentLanguage !== 'undefined' && currentLanguage !== 'pt',
    uiFontSize: typeof currentFontSize !== 'undefined' && currentFontSize !== 'medium',
    diagramFontSize: typeof currentDiagramFontSize !== 'undefined' && currentDiagramFontSize !== 'medium',
    showLengths: Boolean(chkLengths && !chkLengths.checked),
    showGrid: Boolean(chkGrid && !chkGrid.checked),
    lengthUnit: typeof diagramLengthUnit !== 'undefined' && diagramLengthUnit !== 'm'
  };

  Object.keys(states).forEach((key) => {
    const el = document.querySelector(`.vsc-setting-item[data-vsc-setting="${key}"]`);
    if (el) {
      el.classList.toggle('is-modified', Boolean(states[key]));
    }
  });
}

function syncConfigUI() {
  const en = typeof isEn === 'function' && isEn();
  document.querySelectorAll('[data-timing-mode]').forEach((btn) => {
    const isActive = btn.getAttribute('data-timing-mode') === simTimingMode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  const didacticBox = document.getElementById('didacticModeInfoBox');
  if (didacticBox) {
    didacticBox.style.display = simTimingMode === 'didactic' ? 'block' : 'none';
  }
  const realtimeSection = document.getElementById('realtimeDelaySection');
  if (realtimeSection) {
    realtimeSection.style.display = simTimingMode === 'realtime' ? 'flex' : 'none';
  }

  const chk = document.getElementById('chkEnableStepDelay');
  const rng = document.getElementById('rngStepDelay');
  const valBadge = document.getElementById('lblStepDelayVal');
  const delayNoteBox = document.getElementById('txtDelayNoteBox');
  const sliderWrap = document.getElementById('delaySliderWrap');

  if (chk) chk.checked = simStepDelayEnabled;
  if (rng) rng.value = simStepDelaySeconds;

  const formattedVal = typeof fmtNum === 'function' ? fmtNum(simStepDelaySeconds, 1) : simStepDelaySeconds.toFixed(1).replace('.', ',');

  if (valBadge) {
    valBadge.textContent = simStepDelayEnabled
      ? `${formattedVal} s`
      : (en ? 'Disabled (0 s)' : 'Desativado (0 s)');
  }
  if (delayNoteBox) {
    const delayPhrase = (!simStepDelayEnabled || simStepDelaySeconds === 0)
      ? (en ? 'none (immediate)' : 'nenhuma (imediato)')
      : (en
          ? `${formattedVal} second${simStepDelaySeconds === 1 ? '' : 's'}`
          : `${formattedVal} segundo${simStepDelaySeconds === 1 ? '' : 's'}`);
    delayNoteBox.innerHTML = en
      ? `Current inter-step pause: <b id="txtDelayPreview">${delayPhrase}</b>.`
      : `Pausa atual entre etapas: <b id="txtDelayPreview">${delayPhrase}</b>.`;
  }
  if (sliderWrap) {
    sliderWrap.classList.toggle('disabled', !simStepDelayEnabled);
  }

  document.querySelectorAll('.delay-pill-btn[data-val]').forEach((btn) => {
    const btnVal = parseFloat(btn.getAttribute('data-val'));
    btn.classList.toggle('active', simStepDelayEnabled && Math.abs(btnVal - simStepDelaySeconds) < 0.05);
    if (btnVal === 0.5 || btnVal === 1.5 || btnVal === 2) {
      const f = typeof fmtNum === 'function' ? fmtNum(btnVal, 1) : String(btnVal);
      btn.textContent = `${f} s`;
    }
  });

  const chkLengths = document.getElementById('chkShowLengths');
  const chkLengthsConfig = document.getElementById('chkShowLengthsConfig');
  if (chkLengths && chkLengthsConfig) {
    chkLengthsConfig.checked = chkLengths.checked;
  }

  const chkGrid = document.getElementById('chkShowGrid');
  const chkGridConfig = document.getElementById('chkShowGridConfig');
  if (chkGrid && chkGridConfig) {
    chkGridConfig.checked = chkGrid.checked;
  }

  syncFontSizeUI();
  syncDiagramFontSizeUI();
  if (typeof syncDiagramLengthUnitUI === 'function') {
    syncDiagramLengthUnitUI();
  }
  if (typeof syncLanguageUI === 'function') {
    syncLanguageUI();
  }
  syncVscModifiedIndicators();
  applyVscSettingsVisibility();
}

function toggleLengthsFromConfig(checked) {
  const chk = document.getElementById('chkShowLengths');
  if (chk) {
    chk.checked = checked;
    chk.dispatchEvent(new Event('change'));
  }
  syncVscModifiedIndicators();
}

function toggleGridFromConfig(checked) {
  const chk = document.getElementById('chkShowGrid');
  if (chk) {
    chk.checked = checked;
    chk.dispatchEvent(new Event('change'));
  }
  syncVscModifiedIndicators();
}

function resetConfigDefaults() {
  setSimulationTimingMode('didactic');
  setSimulationStepDelay(1.0, true);
  toggleLengthsFromConfig(true);
  toggleGridFromConfig(true);
  setFontSizePreference('medium');
  setDiagramFontSizePreference('medium');
  if (typeof setDiagramLengthUnit === 'function') {
    setDiagramLengthUnit('m');
  }
  if (typeof setLanguagePreference === 'function') {
    setLanguagePreference('pt');
  }
  clearVscSettingsSearch();
  selectVscSettingsCategory('all');
  syncConfigUI();
}

function switchPanelTab(tabName) {
  if (tabName === 'tech') tabName = 'fault';
  const tabs = [
    { id: 'steps', btn: document.getElementById('tabBtnSteps'), pane: document.getElementById('tabPaneSteps') },
    { id: 'fault', btn: document.getElementById('tabBtnFault'), pane: document.getElementById('tabPaneFault') },
    { id: 'section', btn: document.getElementById('tabBtnSection'), pane: document.getElementById('tabPaneSection') }
  ];

  tabs.forEach((t) => {
    const isActive = t.id === tabName;
    if (t.btn) t.btn.classList.toggle('active', isActive);
    if (t.pane) t.pane.classList.toggle('active', isActive);
  });
}

function getActiveFaultCurrentInfo(segKey, eqSnapshot = null) {
  const sc = calculateShortCircuitForSegment(segKey, undefined, eqSnapshot);
  if (!sc) return null;
  let activeCurrent = sc.i3f;
  let isGround = false;
  if (selectedFaultType === '2F') activeCurrent = sc.i2f;
  else if (selectedFaultType === 'FT') { activeCurrent = sc.ift; isGround = true; }
  else if (selectedFaultType === 'FTm') { activeCurrent = sc.iftm; isGround = true; }
  return { sc, activeCurrent, isGround, energized: sc.energized !== false };
}

function syncSidePanelResizerState() {
  const panel = document.getElementById('sidePanel');
  const resizer = document.getElementById('panelResizer');
  const workspace = document.getElementById('mainWorkspace');
  if (!panel || !resizer) return;

  const stacked = window.innerWidth <= 900;
  const isCollapsed = panel.classList.contains('collapsed');
  resizer.classList.toggle('is-collapsed', isCollapsed);
  resizer.setAttribute('aria-orientation', stacked ? 'horizontal' : 'vertical');

  if (workspace && !isCollapsed) {
    const customRaw = stacked
      ? panel.style.getPropertyValue('--side-panel-custom-height')
      : panel.style.getPropertyValue('--side-panel-custom-width');
    if (customRaw) {
      const parsed = parseFloat(customRaw);
      if (Number.isFinite(parsed)) {
        applyCustomSidePanelSize(parsed, stacked);
      }
    }
  }
}

function getSidePanelSizeBounds(workspace, stacked) {
  if (!workspace) {
    return stacked ? { min: 170, max: 480 } : { min: 260, max: 680 };
  }
  const rect = workspace.getBoundingClientRect();
  if (stacked) {
    const maxH = Math.max(200, Math.floor(rect.height * 0.68));
    return { min: Math.min(170, maxH), max: maxH };
  }
  const maxW = Math.max(260, Math.floor(rect.width - 340));
  return { min: 260, max: maxW };
}

function applyCustomSidePanelSize(rawPx, stacked) {
  const panel = document.getElementById('sidePanel');
  const resizer = document.getElementById('panelResizer');
  const workspace = document.getElementById('mainWorkspace');
  if (!panel) return 0;

  const { min, max } = getSidePanelSizeBounds(workspace, stacked);
  const clamped = Math.max(min, Math.min(max, Math.round(rawPx)));
  panel.style.setProperty(stacked ? '--side-panel-custom-height' : '--side-panel-custom-width', `${clamped}px`);

  if (resizer) {
    resizer.setAttribute('aria-valuemin', String(min));
    resizer.setAttribute('aria-valuemax', String(max));
    resizer.setAttribute('aria-valuenow', String(clamped));
  }
  return clamped;
}

function resetCustomSidePanelSize() {
  const panel = document.getElementById('sidePanel');
  const resizer = document.getElementById('panelResizer');
  if (!panel) return;
  const stacked = window.innerWidth <= 900;
  panel.style.removeProperty(stacked ? '--side-panel-custom-height' : '--side-panel-custom-width');
  try {
    localStorage.removeItem(stacked ? 'simulador_side_panel_height' : 'simulador_side_panel_width');
  } catch (e) {}
  if (resizer) {
    resizer.removeAttribute('aria-valuenow');
  }
  if (typeof scheduleDiagramAdaptation === 'function') {
    scheduleDiagramAdaptation();
    setTimeout(scheduleDiagramAdaptation, 230);
  }
}

function initSidePanelResizer() {
  const panel = document.getElementById('sidePanel');
  const resizer = document.getElementById('panelResizer');
  const workspace = document.getElementById('mainWorkspace');
  if (!panel || !resizer || !workspace) return;

  try {
    const savedW = parseFloat(localStorage.getItem('simulador_side_panel_width'));
    if (Number.isFinite(savedW) && window.innerWidth > 900) {
      applyCustomSidePanelSize(savedW, false);
    }
    const savedH = parseFloat(localStorage.getItem('simulador_side_panel_height'));
    if (Number.isFinite(savedH) && window.innerWidth <= 900) {
      applyCustomSidePanelSize(savedH, true);
    }
  } catch (e) {}

  syncSidePanelResizerState();

  let dragRafId = null;

  resizer.addEventListener('pointerdown', (evt) => {
    if (evt.button !== undefined && evt.button > 0) return;
    if (panel.classList.contains('collapsed')) return;

    evt.preventDefault();
    const stacked = window.innerWidth <= 900;
    const panelRect = panel.getBoundingClientRect();
    const startPos = stacked ? evt.clientY : evt.clientX;
    const startSize = stacked ? panelRect.height : panelRect.width;
    let latestSize = startSize;

    panel.classList.add('resizing');
    resizer.classList.add('dragging');
    document.body.classList.add(stacked ? 'resizing-side-panel-vertical' : 'resizing-side-panel');

    const onMove = (moveEvt) => {
      const currentPos = stacked ? moveEvt.clientY : moveEvt.clientX;
      const delta = startPos - currentPos;
      latestSize = applyCustomSidePanelSize(startSize + delta, stacked);
      if (dragRafId === null) {
        dragRafId = requestAnimationFrame(() => {
          dragRafId = null;
          if (typeof adaptDiagramToContainer === 'function') {
            adaptDiagramToContainer();
          }
        });
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (dragRafId !== null) {
        cancelAnimationFrame(dragRafId);
        dragRafId = null;
      }
      panel.classList.remove('resizing');
      resizer.classList.remove('dragging');
      document.body.classList.remove('resizing-side-panel', 'resizing-side-panel-vertical');

      try {
        localStorage.setItem(stacked ? 'simulador_side_panel_height' : 'simulador_side_panel_width', String(latestSize));
      } catch (e) {}

      if (typeof scheduleDiagramAdaptation === 'function') {
        scheduleDiagramAdaptation();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  resizer.addEventListener('dblclick', () => {
    if (!panel.classList.contains('collapsed')) {
      resetCustomSidePanelSize();
    }
  });

  resizer.addEventListener('keydown', (evt) => {
    if (panel.classList.contains('collapsed')) return;
    const stacked = window.innerWidth <= 900;
    const step = 20;
    let delta = 0;

    if (!stacked && evt.key === 'ArrowLeft') delta = step;
    else if (!stacked && evt.key === 'ArrowRight') delta = -step;
    else if (stacked && evt.key === 'ArrowUp') delta = step;
    else if (stacked && evt.key === 'ArrowDown') delta = -step;
    else if (evt.key === 'Home') {
      evt.preventDefault();
      resetCustomSidePanelSize();
      return;
    } else {
      return;
    }

    evt.preventDefault();
    const curSize = stacked ? panel.getBoundingClientRect().height : panel.getBoundingClientRect().width;
    const updated = applyCustomSidePanelSize(curSize + delta, stacked);
    try {
      localStorage.setItem(stacked ? 'simulador_side_panel_height' : 'simulador_side_panel_width', String(updated));
    } catch (e) {}
    if (typeof scheduleDiagramAdaptation === 'function') {
      scheduleDiagramAdaptation();
    }
  });

  window.addEventListener('resize', syncSidePanelResizerState);
}

function toggleSidePanel(event) {
  if (event) {
    event.stopPropagation();
  }
  const panel = document.getElementById('sidePanel');
  if (!panel) return;
  panel.classList.toggle('collapsed');
  const isCollapsed = panel.classList.contains('collapsed');
  const collapseBtn = document.getElementById('btnCollapsePanel');
  const expandBtn = document.getElementById('btnExpandPanel');
  if (collapseBtn) collapseBtn.setAttribute('aria-expanded', String(!isCollapsed));
  if (expandBtn) expandBtn.setAttribute('aria-expanded', String(!isCollapsed));
  syncSidePanelResizerState();

  if (typeof scheduleDiagramAdaptation === 'function') {
    scheduleDiagramAdaptation();
    setTimeout(scheduleDiagramAdaptation, 230);
  }
}

function expandSidePanel() {
  const panel = document.getElementById('sidePanel');
  if (!panel) return;
  if (panel.classList.contains('collapsed')) {
    panel.classList.remove('collapsed');
    const collapseBtn = document.getElementById('btnCollapsePanel');
    const expandBtn = document.getElementById('btnExpandPanel');
    if (collapseBtn) collapseBtn.setAttribute('aria-expanded', 'true');
    if (expandBtn) expandBtn.setAttribute('aria-expanded', 'true');
    syncSidePanelResizerState();

    if (typeof scheduleDiagramAdaptation === 'function') {
      scheduleDiagramAdaptation();
      setTimeout(scheduleDiagramAdaptation, 230);
    }
  }
}

function setStatusIndicator(statusType, description) {
  ['statusBadge', 'statusBadgeCollapsed'].forEach((id) => {
    const badge = document.getElementById(id);
    if (!badge) return;
    badge.className = `status-badge badge-${statusType}`;
    badge.title = description;
    badge.setAttribute('aria-label', description);
    badge.textContent = '';
  });
}

function syncManualFaultPositionUI(forceNumRefresh = false) {
  const card = document.getElementById('manualFaultPositionCard');
  if (!card) return;

  if (activeSimRibbonMode !== 'manual' || !currentFaultSegment || faultsState.length === 0) {
    card.style.display = 'none';
    return;
  }

  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(currentFaultSegment) : SEGMENTS_DATA[currentFaultSegment];
  if (!seg || seg.isBus) {
    card.style.display = 'none';
    return;
  }

  card.style.display = 'flex';
  const frac = getEffectiveFaultFraction(currentFaultSegment);
  const pct = frac * 100;
  const totalKm = seg.length / 1000;
  const distKm = totalKm * frac;
  const distM = seg.length * frac;

  const titleEl = document.getElementById('lblManualPosTitle');
  if (titleEl) {
    const en = typeof isEn === 'function' && isEn();
    titleEl.textContent = en ? `Position · Section ${seg.id}` : `Posição · Trecho ${seg.id}`;
  }

  const btnPct = document.getElementById('btnManualUnitPct');
  const btnKm = document.getElementById('btnManualUnitKm');
  if (btnPct) btnPct.classList.toggle('active', manualPosUnit === 'pct');
  if (btnKm) btnKm.classList.toggle('active', manualPosUnit === 'km');

  const slider = document.getElementById('rngManualFaultPos');
  if (slider) {
    slider.value = pct.toFixed(1);
  }

  const numInput = document.getElementById('numManualFaultPos');
  const unitLbl = document.getElementById('lblManualPosUnit');
  if (numInput) {
    if (manualPosUnit === 'km') {
      numInput.min = '0';
      numInput.max = totalKm.toFixed(3);
      numInput.step = seg.length < 100 ? '0.001' : '0.01';
      if (forceNumRefresh || document.activeElement !== numInput) {
        numInput.value = distKm.toFixed(3);
      }
      if (unitLbl) unitLbl.textContent = 'km';
    } else {
      numInput.min = '0';
      numInput.max = '100';
      numInput.step = '0.5';
      if (forceNumRefresh || document.activeElement !== numInput) {
        numInput.value = pct.toFixed(1);
      }
      if (unitLbl) unitLbl.textContent = '%';
    }
  }

  const valEl = document.getElementById('txtManualPosValue');
  if (valEl) {
    const pctStr = typeof fmtNum === 'function' ? fmtNum(pct, 1) : pct.toFixed(1).replace('.', ',');
    const kmStr = typeof fmtNum === 'function' ? fmtNum(distKm, 3) : distKm.toFixed(3).replace('.', ',');
    const mStr = typeof fmtInt === 'function' ? fmtInt(distM) : Math.round(distM).toLocaleString('pt-BR');
    valEl.textContent = `${pctStr}% · ${kmStr} km (${mStr} m)`;
  }
}

function setManualPosUnit(unit) {
  if (unit !== 'pct' && unit !== 'km') return;
  manualPosUnit = unit;
  syncManualFaultPositionUI(true);
}

let manualSlideHistoryRecorded = false;

function applyManualFaultPosition(fraction) {
  if (!currentFaultSegment || faultsState.length === 0) return;
  const frac = Math.max(0, Math.min(1, Number(fraction)));
  if (isNaN(frac)) return;

  if (!manualSlideHistoryRecorded) {
    recordHistory();
    manualSlideHistoryRecorded = true;
  }
  if (simState === 'running' || simState === 'paused' || simState === 'completed') {
    stopSimulation();
  }

  currentFaultPositionFraction = frac;
  const fault = faultsState[0];
  fault.fraction = frac;
  const pt = typeof getPointOnSegmentAtFraction === 'function'
    ? getPointOnSegmentAtFraction(currentFaultSegment, frac)
    : null;
  if (pt) {
    fault.x = Math.round(pt.x);
    fault.y = Math.round(pt.y);
    fault.baseX = pt.baseX;
  }

  renderAll();
  updateDidacticPanel();
  setupReadyDidacticPanel(currentFaultSegment);
  updateSimulationButtonsUI();
}

function onManualFaultSliderInput(val) {
  const num = parseFloat(val);
  if (isNaN(num)) return;
  applyManualFaultPosition(num / 100);
}

function commitManualFaultPositionHistory() {
  manualSlideHistoryRecorded = false;
  syncManualFaultPositionUI(true);
}

function onManualFaultNumberInput(rawVal) {
  if (!currentFaultSegment) return;
  const seg = SEGMENTS_DATA[currentFaultSegment];
  if (!seg) return;
  const parsed = parseFloat(String(rawVal).replace(',', '.'));
  if (isNaN(parsed)) return;
  const frac = manualPosUnit === 'km'
    ? (seg.length > 0 ? parsed / (seg.length / 1000) : 1.0)
    : parsed / 100;
  applyManualFaultPosition(frac);
}

function onManualFaultNumberCommit(rawVal) {
  onManualFaultNumberInput(rawVal);
  manualSlideHistoryRecorded = false;
  syncManualFaultPositionUI(true);
}

function updateDidacticPanel() {
  const emptyState = document.getElementById('emptyPanelState');
  const activeContent = document.getElementById('activePanelContent');

  const en = typeof isEn === 'function' && isEn();

  if (!currentFaultSegment || faultsState.length === 0) {
    emptyState.style.display = 'flex';
    activeContent.style.display = 'none';
    syncManualFaultPositionUI();
    setStatusIndicator('normal', typeof t === 'function' ? t('status_normal_idle') : 'Rede Normal: Operando em regime permanente');
    return;
  }

  if (flisrCompleted) {
    setStatusIndicator('flisr', typeof t === 'function' ? t('status_flisr_done') : 'Rede Recomposta: Self-Healing concluído com sucesso');
  } else if (typeof faultClearedByReclose !== 'undefined' && faultClearedByReclose) {
    setStatusIndicator('normal', typeof t === 'function' ? t('status_temp_cleared_idle') : 'Falta Temporária Extinta: Circuito restabelecido após religamento automático');
  }

  emptyState.style.display = 'none';
  activeContent.style.display = 'flex';
  syncManualFaultPositionUI();

  const snapshot = activeSimRibbonMode === 'manual' ? (simPrePlayEquipmentSnapshot || equipmentState) : null;
  const info = getActiveFaultCurrentInfo(currentFaultSegment, snapshot);
  if (!info) return;

  const { sc, activeCurrent, isGround } = info;
  const seg = sc.seg;
  const coord = evaluateProtectionCoordination(currentFaultSegment, activeCurrent, isGround, null, snapshot);
  const effectiveRelayId = coord.primaryId || seg.upstreamRelay;
  const relay = RELAYS_DATA[effectiveRelayId] || RELAYS_DATA['21I7'];

  ['3F', '2F', 'FT', 'FTm'].forEach((type) => {
    const row = document.getElementById(`row${type}`);
    if (row) {
      if (type === selectedFaultType) {
        row.classList.add('active-row');
      } else {
        row.classList.remove('active-row');
      }
    }
  });

  const numShots = relay.shots ? relay.shots.length : 4;
  const hasReclose = numShots > 1;

  updateDidacticCardsLayout(currentFaultSegment, effectiveRelayId);

  const shot1 = calculateRelayShotTime(effectiveRelayId, activeCurrent, isGround, relay.shots[0] || 'I');
  const shotT = calculateRelayShotTime(effectiveRelayId, activeCurrent, isGround, 'T');

  const fmtA = (v) => (typeof fmtInt === 'function' ? fmtInt(v) : Math.round(v).toLocaleString('pt-BR'));
  const fmtDec = (v, d = 1) => (typeof fmtNum === 'function' ? fmtNum(v, d) : v.toFixed(d).replace('.', ','));

  const formattedCurrent = !sc.energized
    ? (en ? '0 A (De-energized)' : '0 A (Sem tensão)')
    : (selectedFaultType === 'FTm'
        ? `${fmtDec(activeCurrent, 1)} A`
        : `${fmtA(activeCurrent)} A`);

  // Helper seguro para atribuição de texto
  const setField = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  const relayDispName = typeof formatRelayDisplayName === 'function' ? formatRelayDisplayName(effectiveRelayId, coord) : effectiveRelayId;

  // KPIs Superiores da Aba 1 (Passo a Passo)
  const kpiLabelEl = document.getElementById('kpiCurrentLabel');
  if (kpiLabelEl) kpiLabelEl.textContent = `Icc (${selectedFaultType})`;
  setField('kpiCurrent', !sc.energized ? '0 A' : formattedCurrent);
  setField('kpiRelay', !sc.energized
    ? (en ? 'De-energized' : 'Sem tensão')
    : (hasReclose
        ? `${relayDispName} (${relay.cycle})`
        : (seg.isBus
            ? (en ? `${relayDispName} (1I - Bus)` : `${relayDispName} (1I - Barra)`)
            : (en ? `${relayDispName} (1I - No Reclose)` : `${relayDispName} (1I - Sem Relig.)`))));

  const kpiTimeLabel = document.getElementById('kpiTimeLabel');
  if (kpiTimeLabel) {
    kpiTimeLabel.textContent = hasReclose
      ? (en ? '1st Trip / Dead' : '1ª Abertura / Morto')
      : (en ? 'Trip / Lockout' : 'Abertura / Disparo');
  }
  setField('kpiTime', (!sc.energized || coord.unpickup)
    ? (en ? 'No operation' : 'Sem atuação')
    : (hasReclose
        ? `${Math.round(shot1.totalTimeMs)} ms / ${relay.deadTime} s`
        : `${Math.round(shot1.totalTimeMs)} ms / Lockout`));

  // Textos enxutos da Aba 2 (Informações da Falta)
  const faultTypeNames = en
    ? { '3F': '3F', '2F': '2F', 'FT': 'FT', 'FTm': 'FTm (Rc=100 Ω)' }
    : { '3F': 'Trifásica (3F)', '2F': 'Bifásica (2F)', 'FT': 'Fase-Terra (FT)', 'FTm': 'Fase-Terra Mín. (Rc=100 Ω)' };

  const permLabels = en
    ? {
        permanent: 'Permanent',
        temp_1: 'Temp. (1st reclose)',
        temp_2: 'Temp. (2nd reclose)',
        temp_3: 'Temp. (3rd reclose)'
      }
    : {
        permanent: 'Permanente',
        temp_1: 'Temp. (1º relig.)',
        temp_2: 'Temp. (2º relig.)',
        temp_3: 'Temp. (3º relig.)'
      };
  let permDesc = permLabels[faultPermanenceMode] || permLabels.permanent;
  if (typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled()) {
    permDesc = (typeof isEffectiveSelfHealingEnabled === 'function' && isEffectiveSelfHealingEnabled())
      ? (en ? '50BF + Expanded FLISR' : '50BF + SRA expandido')
      : (en ? '50BF (Backup Lockout)' : '50BF (Lockout retaguarda)');
  } else if (typeof resolveTemporaryClearancePlan === 'function') {
    const plan = resolveTemporaryClearancePlan(seg.id, effectiveRelayId);
    if (plan.exceededCycle) {
      permDesc += en ? ` (locks earlier)` : ` (bloqueia antes)`;
    }
  }
  setField('txtFaultTypeDesc', `${faultTypeNames[selectedFaultType] || selectedFaultType} · ${permDesc}`);

  const manualFrac = getEffectiveFaultFraction(seg.id);
  const feederDisplay = en ? String(seg.feederEn || seg.feeder).replace(/^Alimentador\b/, 'Feeder') : seg.feeder;
  if (seg.isBus) {
    setField('txtFaultLocDesc', `${feederDisplay} · ${en ? 'Upstream busbar (0 km)' : 'Montante dos trechos (0 km)'}`);
  } else {
    const locSuffix = activeSimRibbonMode === 'manual'
      ? ` (${fmtDec(manualFrac * 100, 1)}% · ${fmtDec((seg.length * manualFrac) / 1000, 3)} km)`
      : '';
    setField('txtFaultLocDesc', en ? `Section ${seg.id}${locSuffix} · ${feederDisplay}` : `Trecho ${seg.id}${locSuffix} · ${feederDisplay}`);
  }

  const noSupplyTxt = en ? 'No supply (open)' : 'Sem alimentação (aberto)';
  setField('txtTheveninZ1', sc.energized ? `${sc.r1.toFixed(3)} + j${sc.x1.toFixed(3)} pu` : noSupplyTxt);
  setField('txtTheveninZ0', sc.energized ? `${sc.r0.toFixed(3)} + j${sc.x0.toFixed(3)} pu` : noSupplyTxt);

  setField('calcI3F', `${fmtA(sc.i3f)} A`);
  setField('tccI3F', seg.bench ? `${fmtA(seg.bench.i3f)} A` : '—');
  setField('calcI2F', `${fmtA(sc.i2f)} A`);
  setField('tccI2F', seg.bench ? `${fmtA(seg.bench.i2f)} A` : '—');
  setField('calcIFT', `${fmtA(sc.ift)} A`);
  setField('tccIFT', seg.bench ? `${fmtA(seg.bench.ift)} A` : '—');
  setField('calcIFTm', `${fmtDec(sc.iftm, 1)} A`);
  setField('tccIFTm', seg.bench ? `${fmtDec(seg.bench.iftm, 1)} A` : '—');

  const elemCurveObj = isGround ? relay.ground : relay.phase;
  const isNI = elemCurveObj && elemCurveObj.curve === 'NI';
  const curveDialTxt = en
    ? `IEC ${isNI ? 'SI' : 'VI'} (TD = ${elemCurveObj.dial})`
    : `IEC ${isNI ? 'NI' : 'MI'} (TD = ${elemCurveObj.dial})`;
  setField('txtFaultRelayName', !sc.energized
    ? (en ? (seg.isBus ? 'De-energized busbar' : 'De-energized section') : (seg.isBus ? 'Barramento desenergizado' : 'Trecho desenergizado'))
    : `SEL 751 (${relayDispName}) · ${curveDialTxt}`);
  setField('txtCurrentPickup', `${shot1.pickup} A (M = ${shot1.multiple.toFixed(2)} × Ip)`);
  setField('txtFaultRecloseCycle', hasReclose
    ? `${relay.cycle} (${en ? 'dead' : 'morto'}: ${fmtDec(relay.deadTime, 1)} s)`
    : (seg.isBus ? (en ? 'Locked out (No reclose on busbar)' : 'Bloqueado (Sem religamento em barra)') : (en ? '1I (No reclose)' : '1I (Sem religamento)')));

  // Textos enxutos da Aba 3 (Trecho da Rede)
  const normalSrcObj = SOURCES[seg.normalSource];
  const supportSrcObj = SOURCES[seg.supportSource];
  const normalSrcName = normalSrcObj ? normalSrcObj.name : (seg.normalSource || 'SE Aquiraz (AQZ)');
  const supportSrcName = supportSrcObj ? supportSrcObj.name : (seg.supportSource ? `SE ${seg.supportSource}` : 'N/A');

  const loadPct = fmtDec((seg.load / seg.amp) * 100, 1);
  const marginAmps = Math.max(0, seg.amp - seg.load);
  const lenFmt = seg.isBus
    ? (en ? 'Substation bus node (0 m)' : 'Nó concentrado · Barra (0 m)')
    : (typeof formatSegmentLength === 'function' ? formatSegmentLength(seg.length) : `${fmtA(seg.length)} m`);
  const cableDisplay = en
    ? String(seg.cable).replace(/\bCabo\b/gi, 'Cable').replace(/\bCobre nu\b/gi, 'Bare Copper').replace(/\bProtegido\b/gi, 'Covered')
    : seg.cable;

  setField('txtSecId', seg.isBus ? `${en ? seg.labelEn : seg.labelPt}` : `${seg.id} · ${feederDisplay}`);
  setField('txtSecNormalSource', seg.isBus ? normalSrcName : `${normalSrcName} · ${en ? 'Tie' : 'Socorro'}: ${supportSrcName}`);
  setField('txtSecLength', `${lenFmt} · ${cableDisplay}`);
  setField('txtSecLoad', en
    ? `${seg.load} / ${seg.amp} A (${loadPct}% · ${marginAmps} A free)`
    : `${seg.load} / ${seg.amp} A (${loadPct}% · ${marginAmps} A livres)`);

  setField('txtSecZ1', `${seg.z1[0].toFixed(4)} + j${seg.z1[1].toFixed(4)} pu`);
  setField('txtSecZ0', `${seg.z0[0].toFixed(4)} + j${seg.z0[1].toFixed(4)} pu`);

  setField('txtSecBreaker', `${seg.feederBreaker} (${seg.normalSource || 'AQZ'})`);
  setField('txtSecIsolateSwitches', seg.isolateSwitches.join(', '));
  setField('txtSecTieSwitch', seg.tieSwitch
    ? `${seg.tieSwitch} (${en ? 'NO' : 'NA'})`
    : (seg.isBus
        ? (en ? 'N/A (Substation busbar)' : 'N/A (Barramento de subestação)')
        : (en ? 'None (upstream only)' : 'Sem interligação (montante)')));

  renderRelayTccCurve(currentFaultSegment, activeCurrent, isGround, selectedFaultType);
  renderSegmentGeometry(currentFaultSegment);
  if (typeof renderFeederCoordinogram === 'function') {
    renderFeederCoordinogram(currentFaultSegment, activeCurrent, isGround, selectedFaultType);
  }
}


function selectFaultType(type) {
  selectedFaultType = type;
  if (typeof coordModeOverride !== 'undefined') {
    coordModeOverride = null;
  }
  if (currentFaultSegment) {
    refreshAfterProtectionOrFaultOptionChange();
  } else {
    updateDidacticPanel();
  }
}

function syncProtectionToggleButtonsUI() {
  const en = typeof isEn === 'function' && isEn();
  const lbl = document.getElementById('lblProtectionFunctions');
  const expectedLbl = typeof t === 'function' ? t('btn_protection') : 'Proteção';
  if (lbl && lbl.textContent !== expectedLbl) {
    lbl.textContent = expectedLbl;
  }
  const btnProt = document.getElementById('btnProtectionFunctions');
  if (btnProt) {
    btnProt.classList.toggle('has-50bf', Boolean(bf50Enabled));
    btnProt.title = en
      ? `Protection Functions | Logical Selectivity: ${logicalSelectivityEnabled ? 'ON' : 'OFF'} | Self-Healing (FLISR): ${selfHealingEnabled ? 'ON' : 'OFF'} | Breaker Failure (50BF): ${bf50Enabled ? 'ON' : 'OFF'}`
      : `Funções de Proteção | Seletividade Lógica: ${logicalSelectivityEnabled ? 'ON' : 'OFF'} | Self-Healing (SRA): ${selfHealingEnabled ? 'ON' : 'OFF'} | Falha de Disjuntor (50BF): ${bf50Enabled ? 'ON' : 'OFF'}`;
  }
  const protMenu = document.getElementById('protectionDropdownMenu');
  if (protMenu && protMenu.style.display !== 'none') {
    renderProtectionMenuContent();
  }
  syncFaultPermUI();
}

function refreshAfterProtectionOrFaultOptionChange() {
  if (!currentFaultSegment) return;
  if (simState === 'running' || simState === 'paused' || simState === 'completed') {
    stopSimulation();
  }
  setupReadyDidacticPanel(currentFaultSegment);
  updateDidacticPanel();
  updateSimulationButtonsUI();
}

function toggleLogicalSelectivity(checked) {
  logicalSelectivityEnabled = typeof checked === 'boolean' ? checked : !logicalSelectivityEnabled;
  syncProtectionToggleButtonsUI();
  refreshAfterProtectionOrFaultOptionChange();
}

function syncCurrentFlowButtonsUI() {
  const btn = document.getElementById('btnCurrentFlowHeader');
  if (!btn) return;
  const active = Boolean(showCurrentFlow);
  btn.classList.toggle('active', active);
  btn.setAttribute('aria-checked', active ? 'true' : 'false');
}

function toggleCurrentFlowDisplay() {
  showCurrentFlow = !showCurrentFlow;
  syncCurrentFlowButtonsUI();
  renderAll();
}

function toggleSelfHealing(checked) {
  selfHealingEnabled = typeof checked === 'boolean' ? checked : !selfHealingEnabled;
  syncProtectionToggleButtonsUI();
  refreshAfterProtectionOrFaultOptionChange();
}

function toggle50BF(checked) {
  bf50Enabled = typeof checked === 'boolean' ? checked : !bf50Enabled;
  syncProtectionToggleButtonsUI();
  refreshAfterProtectionOrFaultOptionChange();
}

