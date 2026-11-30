/* ==========================================================================
   7. RENDERIZADOR VETORIAL SVG (DUAL-THEME + ESTADO ELETRICO POR TRECHO)
   ========================================================================== */
function updateThemeButtonLabel() {
  const btn = document.getElementById('btnThemeToggle');
  if (btn) {
    const isDark = currentTheme === 'dark';
    btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
    if (typeof t === 'function') {
      btn.title = isDark ? t('theme_dark_title') : t('theme_light_title');
    } else {
      btn.title = isDark
        ? 'Tema Escuro ativo (clique para alternar para Claro)'
        : 'Tema Claro ativo (clique para alternar para Escuro)';
    }
    btn.setAttribute('aria-label', btn.title);
  }
}

function applyThemeTokensToStaticSvg() {
  const t = THEME_TOKENS[currentTheme];
  document.getElementById('svgBgRect').setAttribute('fill', t.viewportBg);
  const minorGrid = document.getElementById('gridMinorPath');
  if (minorGrid) minorGrid.setAttribute('stroke', t.gridMinor || t.gridDots);
  const majorGrid = document.getElementById('gridMajorPath');
  if (majorGrid) majorGrid.setAttribute('stroke', t.gridMajor || t.gridDots);
  document.getElementById('svgTitleMain').setAttribute('fill', t.labelPrimary);
  document.getElementById('svgTextChesf').setAttribute('fill', t.labelMuted);

  ['bus69', 'bus138', 'busESB', 'busAGF'].forEach((id) => {
    document.getElementById(id).setAttribute('stroke', t.busbar);
  });

  ['svgTextESB', 'svgTextAGF'].forEach((id) => {
    document.getElementById(id).setAttribute('fill', t.lineRecomposed);
  });

  document.getElementById('legendBox').setAttribute('fill', t.legendBg);
  document.getElementById('legendBox').setAttribute('stroke', t.legendBorder);
  document.getElementById('legendTitle').setAttribute('fill', t.labelMuted);

  document.getElementById('legOpenRect').setAttribute('fill', t.switchOpen);
  document.getElementById('legOpenRect').setAttribute('stroke', t.switchStroke);
  document.getElementById('legOpenTxt').setAttribute('fill', t.labelPrimary);

  document.getElementById('legClosedRect').setAttribute('fill', t.switchClosed);
  document.getElementById('legClosedRect').setAttribute('stroke', t.switchStroke);
  document.getElementById('legClosedTxt').setAttribute('fill', t.labelPrimary);

  document.getElementById('legLineNorm').setAttribute('stroke', t.lineEnergized);
  document.getElementById('legTxtNorm').setAttribute('fill', t.labelPrimary);

  document.getElementById('legLineDe').setAttribute('stroke', t.lineDeenergized);
  document.getElementById('legTxtDe').setAttribute('fill', t.labelMuted);

  document.getElementById('legLineFault').setAttribute('stroke', t.lineFault);
  document.getElementById('legTxtFault').setAttribute('fill', t.lineFault);

  document.getElementById('legLineRec').setAttribute('stroke', t.lineRecomposed);
  document.getElementById('legTxtRec').setAttribute('fill', t.lineRecomposed);

  applyStaticDiagramFontSizes();
}

function appendRelayStatusBadgeSvg(parentG, cx, by, badgeInfo) {
  if (!badgeInfo) return;
  const badgeStyles = {
    sl:   { bg: '#fef3c7', border: '#d97706', text: '#92400e' },
    trip: { bg: '#fee2e2', border: '#dc2626', text: '#991b1b' },
    blq:  { bg: '#f3e8ff', border: '#7c3aed', text: '#5b21b6' }
  };
  const darkBadgeStyles = {
    sl:   { bg: '#452b09', border: '#f59e0b', text: '#fcd34d' },
    trip: { bg: '#451010', border: '#ef4444', text: '#fca5a5' },
    blq:  { bg: '#2e1065', border: '#a78bfa', text: '#ddd6fe' }
  };
  const bs = (currentTheme === 'dark' ? darkBadgeStyles : badgeStyles)[badgeInfo.kind] || badgeStyles.sl;
  const bw = Math.max(26, badgeInfo.text.length * 6.8 + 10);
  const bh = 14;

  const bRect = document.createElementNS(SVG_NS, 'rect');
  bRect.setAttribute('x', String(cx - bw / 2));
  bRect.setAttribute('y', String(by));
  bRect.setAttribute('width', String(bw));
  bRect.setAttribute('height', String(bh));
  bRect.setAttribute('rx', '3');
  bRect.setAttribute('fill', bs.bg);
  bRect.setAttribute('stroke', bs.border);
  bRect.setAttribute('stroke-width', '1');
  bRect.setAttribute('pointer-events', 'none');
  parentG.appendChild(bRect);

  const bTxt = document.createElementNS(SVG_NS, 'text');
  bTxt.setAttribute('x', String(cx));
  bTxt.setAttribute('y', String(by + 10.5));
  bTxt.setAttribute('font-size', '9.5');
  bTxt.setAttribute('font-weight', '700');
  bTxt.setAttribute('font-family', 'Consolas, monospace');
  bTxt.setAttribute('fill', bs.text);
  bTxt.setAttribute('text-anchor', 'middle');
  bTxt.setAttribute('pointer-events', 'none');
  bTxt.textContent = badgeInfo.text;
  parentG.appendChild(bTxt);
}

function renderTransformers() {
  const container = document.getElementById('transformersLayer');
  container.innerHTML = '';
  const t = THEME_TOKENS[currentTheme];
  const ds = getDiagramFontScale();

  transformerState.forEach((tr) => {
    const g = document.createElementNS(SVG_NS, 'g');
    const c1x = 133, c2x = 155, r = 19.5;

    const lineLeft = document.createElementNS(SVG_NS, 'line');
    lineLeft.setAttribute('x1', '70');
    lineLeft.setAttribute('y1', String(tr.y));
    lineLeft.setAttribute('x2', String(c1x - r));
    lineLeft.setAttribute('y2', String(tr.y));
    lineLeft.setAttribute('stroke', t.lineEnergized);
    lineLeft.setAttribute('stroke-width', '2');
    g.appendChild(lineLeft);

    const lineRight = document.createElementNS(SVG_NS, 'line');
    lineRight.setAttribute('x1', String(c2x + r));
    lineRight.setAttribute('y1', String(tr.y));
    lineRight.setAttribute('x2', '220');
    lineRight.setAttribute('y2', String(tr.y));
    lineRight.setAttribute('stroke', t.lineEnergized);
    lineRight.setAttribute('stroke-width', '2');
    g.appendChild(lineRight);

    const circle1 = document.createElementNS(SVG_NS, 'circle');
    circle1.setAttribute('cx', String(c1x));
    circle1.setAttribute('cy', String(tr.y));
    circle1.setAttribute('r', String(r));
    circle1.setAttribute('fill', 'none');
    circle1.setAttribute('stroke', t.transformer);
    circle1.setAttribute('stroke-width', '2');
    g.appendChild(circle1);

    const circle2 = document.createElementNS(SVG_NS, 'circle');
    circle2.setAttribute('cx', String(c2x));
    circle2.setAttribute('cy', String(tr.y));
    circle2.setAttribute('r', String(r));
    circle2.setAttribute('fill', 'none');
    circle2.setAttribute('stroke', t.transformer);
    circle2.setAttribute('stroke-width', '2');
    g.appendChild(circle2);

    const label = document.createElementNS(SVG_NS, 'text');
    label.setAttribute('x', '144');
    label.setAttribute('y', String(tr.y - Math.round(28 + (ds - 1) * 4)));
    label.setAttribute('font-size', (13.5 * ds).toFixed(1));
    label.setAttribute('font-weight', '700');
    label.setAttribute('fill', t.labelPrimary);
    label.setAttribute('text-anchor', 'middle');
    label.textContent = tr.label;
    g.appendChild(label);

    const leftSwId = `${tr.id}_L`;
    const leftBoxG = document.createElementNS(SVG_NS, 'g');
    leftBoxG.setAttribute('class', 'equip-node');
    leftBoxG.addEventListener('click', (e) => { e.stopPropagation(); handleManualSwitchClick(leftSwId); });
    const rectLeft = document.createElementNS(SVG_NS, 'rect');
    rectLeft.setAttribute('x', '83');
    rectLeft.setAttribute('y', String(tr.y - 9.5));
    rectLeft.setAttribute('width', '19');
    rectLeft.setAttribute('height', '19');
    rectLeft.setAttribute('fill', tr.leftSwitchState === 'closed' ? t.switchClosed : t.switchOpen);
    rectLeft.setAttribute('stroke', t.switchStroke);
    rectLeft.setAttribute('stroke-width', '1.2');
    rectLeft.setAttribute('rx', '4');
    leftBoxG.appendChild(rectLeft);
    g.appendChild(leftBoxG);

    const rightSwId = `${tr.id}_R`;
    const rightBoxG = document.createElementNS(SVG_NS, 'g');
    rightBoxG.setAttribute('class', 'equip-node');
    rightBoxG.addEventListener('click', (e) => { e.stopPropagation(); handleManualSwitchClick(rightSwId); });
    const rectRight = document.createElementNS(SVG_NS, 'rect');
    rectRight.setAttribute('x', '181.5');
    rectRight.setAttribute('y', String(tr.y - 9.5));
    rectRight.setAttribute('width', '19');
    rectRight.setAttribute('height', '19');
    rectRight.setAttribute('fill', tr.rightSwitchState === 'closed' ? t.switchClosed : t.switchOpen);
    rectRight.setAttribute('stroke', t.switchStroke);
    rectRight.setAttribute('stroke-width', '1.2');
    rectRight.setAttribute('rx', '4');
    rightBoxG.appendChild(rectRight);
    if (tr.mvBreaker) {
      const mvLabel = document.createElementNS(SVG_NS, 'text');
      mvLabel.setAttribute('x', '191');
      mvLabel.setAttribute('y', String(tr.y + Math.round(25 + (ds - 1) * 5)));
      mvLabel.setAttribute('font-size', (10.5 * ds).toFixed(1));
      mvLabel.setAttribute('font-weight', '700');
      mvLabel.setAttribute('font-family', 'Consolas, monospace');
      mvLabel.setAttribute('fill', t.labelPrimary);
      mvLabel.setAttribute('text-anchor', 'middle');
      mvLabel.setAttribute('pointer-events', 'none');
      mvLabel.textContent = tr.mvBreaker;
      rightBoxG.appendChild(mvLabel);

      const mvBadge = (typeof activeRelayBadges !== 'undefined' && (activeRelayBadges[tr.mvBreaker] || activeRelayBadges[rightSwId])) || null;
      if (mvBadge) {
        appendRelayStatusBadgeSvg(rightBoxG, 191, tr.y + Math.round(30 + (ds - 1) * 5), mvBadge);
      }
    }
    g.appendChild(rightBoxG);

    container.appendChild(g);
  });
}

function renderFeedersAndSegments() {
  const container = document.getElementById('feedersLinesLayer');
  container.innerHTML = '';
  const t = THEME_TOKENS[currentTheme];
  const ds = getDiagramFontScale();
  const zoneStates = computeZoneElectricalStates();

  SEGMENT_LINES_GEOMETRY.forEach((segLine) => {
    const st = zoneStates[segLine.zone] || 'energized';
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(segLine.x1));
    line.setAttribute('y1', String(segLine.y1));
    line.setAttribute('x2', String(segLine.x2));
    line.setAttribute('y2', String(segLine.y2));

    if (st === 'faulted') {
      line.setAttribute('stroke', t.lineFault);
      line.setAttribute('stroke-width', '3.4');
    } else if (st === 'deenergized') {
      line.setAttribute('stroke', t.lineDeenergized);
      line.setAttribute('stroke-width', '2.2');
      line.setAttribute('stroke-dasharray', '6,4');
    } else if (st === 'recomposed') {
      line.setAttribute('stroke', t.lineRecomposed);
      line.setAttribute('stroke-width', '3.0');
    } else {
      line.setAttribute('stroke', t.lineEnergized);
      line.setAttribute('stroke-width', '2.5');
    }

    line.setAttribute('stroke-linecap', 'square');
    container.appendChild(line);
  });

  segmentLabels.forEach((seg) => {
    const isVert = seg.isVerticalBranch;
    const labelX = isVert ? Math.round(seg.x + (ds - 1) * 14) : seg.x;
    const st = zoneStates[seg.code] || 'energized';

    let labelColor = t.labelPrimary;
    if (st === 'faulted') labelColor = t.lineFault;
    else if (st === 'recomposed') labelColor = t.lineRecomposed;
    else if (st === 'deenergized') labelColor = t.labelMuted;

    const tCode = document.createElementNS(SVG_NS, 'text');
    tCode.setAttribute('x', String(labelX));
    tCode.setAttribute('y', String(isVert ? seg.y : Math.round(seg.y - 7 - (ds - 1) * 3)));
    tCode.setAttribute('font-size', (15 * ds).toFixed(1));
    tCode.setAttribute('font-weight', '700');
    tCode.setAttribute('font-family', 'Consolas, monospace');
    tCode.setAttribute('fill', labelColor);
    tCode.setAttribute('text-anchor', 'middle');
    tCode.setAttribute('pointer-events', 'none');
    tCode.textContent = seg.code;
    container.appendChild(tCode);

    if (showLengths) {
      const segData = typeof SEGMENTS_DATA !== 'undefined' ? SEGMENTS_DATA[seg.code] : null;
      const lenText = segData && typeof formatSegmentLength === 'function'
        ? formatSegmentLength(segData.length)
        : seg.length;
      const tLen = document.createElementNS(SVG_NS, 'text');
      tLen.setAttribute('x', String(labelX));
      tLen.setAttribute('y', String(Math.round(seg.y + 21 + (ds - 1) * 7)));
      tLen.setAttribute('font-size', (11.5 * ds).toFixed(1));
      tLen.setAttribute('font-family', 'Consolas, monospace');
      tLen.setAttribute('fill', t.labelMuted);
      tLen.setAttribute('text-anchor', 'middle');
      tLen.setAttribute('pointer-events', 'none');
      tLen.textContent = lenText;
      container.appendChild(tLen);
    }
  });
}

function renderFaultTargets() {
  const container = document.getElementById('faultTargetsLayer');
  container.innerHTML = '';

  allTargetLines.forEach((seg) => {
    const hitLine = document.createElementNS(SVG_NS, 'line');
    hitLine.setAttribute('x1', String(seg.x1));
    hitLine.setAttribute('y1', String(seg.y1));
    hitLine.setAttribute('x2', String(seg.x2));
    hitLine.setAttribute('y2', String(seg.y2));
    hitLine.setAttribute('stroke-width', '24');
    hitLine.setAttribute('stroke-linecap', 'round');
    hitLine.setAttribute('class', 'clickable-target');

    hitLine.addEventListener('click', (evt) => {
      if (interactionMode !== 'insert_fault') return;
      evt.stopPropagation();
      const pt = getSvgPoint(evt);
      insertFaultAtCoords(seg.targetId, pt.x, pt.y);
    });

    container.appendChild(hitLine);
  });
}

function renderFaults() {
  const container = document.getElementById('faultsLayer');
  container.innerHTML = '';
  if (typeof faultClearedByReclose !== 'undefined' && faultClearedByReclose) {
    return;
  }
  const t = THEME_TOKENS[currentTheme];
  const isDark = currentTheme === 'dark';
  const isManualDraggable = activeSimRibbonMode === 'manual';
  const flowData = (typeof computeSegmentCurrentFlows === 'function') ? computeSegmentCurrentFlows() : { fedBy: {} };

  faultsState.forEach((fault, index) => {
    const g = document.createElementNS(SVG_NS, 'g');
    const draggingCls = (typeof isDraggingFaultBolt !== 'undefined' && isDraggingFaultBolt) ? ' dragging' : '';
    g.setAttribute('class', isManualDraggable ? `fault-bolt draggable${draggingCls}` : 'fault-bolt');
    g.setAttribute('transform', `translate(${fault.x}, ${fault.y})`);

    const flipLeft = fault.zone === 'T7' && fault.y > 315;
    const isEnergized = Boolean(flowData.fedBy && flowData.fedBy[fault.zone]);

    if (isManualDraggable) {
      const hitArea = document.createElementNS(SVG_NS, 'circle');
      hitArea.setAttribute('cx', flipLeft ? '-12' : '12');
      hitArea.setAttribute('cy', '-20');
      hitArea.setAttribute('r', '32');
      hitArea.setAttribute('fill', 'transparent');
      g.appendChild(hitArea);
    }

    // Anel de onda expansiva quando a falta está sob tensão
    if (isEnergized) {
      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('cx', '0');
      ring.setAttribute('cy', '0');
      ring.setAttribute('r', '10');
      ring.setAttribute('fill', 'rgba(239, 68, 68, 0.22)');
      ring.setAttribute('stroke', '#ef4444');
      ring.setAttribute('stroke-width', '1.8');

      const animR = document.createElementNS(SVG_NS, 'animate');
      animR.setAttribute('attributeName', 'r');
      animR.setAttribute('values', '9;20;9');
      animR.setAttribute('dur', '1.6s');
      animR.setAttribute('repeatCount', 'indefinite');
      ring.appendChild(animR);

      const animOp = document.createElementNS(SVG_NS, 'animate');
      animOp.setAttribute('attributeName', 'opacity');
      animOp.setAttribute('values', '0.65;0.1;0.65');
      animOp.setAttribute('dur', '1.6s');
      animOp.setAttribute('repeatCount', 'indefinite');
      ring.appendChild(animOp);
      g.appendChild(ring);
    }

    // Ponto exato de contato da falta sobre a linha
    const contactDot = document.createElementNS(SVG_NS, 'circle');
    contactDot.setAttribute('cx', '0');
    contactDot.setAttribute('cy', '0');
    contactDot.setAttribute('r', '5.2');
    contactDot.setAttribute('fill', isDark ? '#f87171' : '#dc2626');
    contactDot.setAttribute('stroke', isDark ? '#0f172a' : '#ffffff');
    contactDot.setAttribute('stroke-width', '2');
    g.appendChild(contactDot);

    // Raio vetorial nítido acima da linha, apontando exatamente para (0, 0)
    const boltPoints = flipLeft
      ? '-26,-48 -4,-22 -14,-20 -2,-2 -28,-27 -17,-29'
      : '26,-48 4,-22 14,-20 2,-2 28,-27 17,-29';
    const bolt = document.createElementNS(SVG_NS, 'polygon');
    bolt.setAttribute('points', boltPoints);
    bolt.setAttribute('fill', isDark ? '#ef4444' : '#dc2626');
    bolt.setAttribute('stroke', t.viewportBg);
    bolt.setAttribute('stroke-width', '2.4');
    bolt.setAttribute('stroke-linejoin', 'round');
    g.appendChild(bolt);

    // Filete interno luminoso para leitura nítida em qualquer tema
    const innerPoints = flipLeft
      ? '-22,-41 -8,-24 -14,-22 -5,-7 -22,-25 -15,-27'
      : '22,-41 8,-24 14,-22 5,-7 22,-25 15,-27';
    const innerBolt = document.createElementNS(SVG_NS, 'polygon');
    innerBolt.setAttribute('points', innerPoints);
    innerBolt.setAttribute('fill', '#fde047');
    innerBolt.setAttribute('opacity', '0.78');
    g.appendChild(innerBolt);

    if (isManualDraggable) {
      g.addEventListener('pointerdown', (evt) => {
        if (typeof startFaultBoltDrag === 'function') {
          startFaultBoltDrag(evt, index);
        }
      });
    }

    container.appendChild(g);
  });
}

function renderEquipment() {
  const container = document.getElementById('equipmentLayer');
  container.innerHTML = '';
  const t = THEME_TOKENS[currentTheme];
  const ds = getDiagramFontScale();
  const boxSize = 30;
  const half = boxSize / 2;

  equipmentState.forEach((eq) => {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'equip-node');

    g.addEventListener('click', (evt) => {
      evt.stopPropagation();
      handleManualSwitchClick(eq.id);
    });

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(eq.x - half));
    rect.setAttribute('y', String(eq.y - half));
    rect.setAttribute('width', String(boxSize));
    rect.setAttribute('height', String(boxSize));
    rect.setAttribute('rx', '4');
    rect.setAttribute('ry', '2');
    rect.setAttribute('fill', eq.state === 'closed' ? t.switchClosed : t.switchOpen);
    rect.setAttribute('stroke', t.switchStroke);
    rect.setAttribute('stroke-width', '1.4');
    g.appendChild(rect);

    const label = document.createElementNS(SVG_NS, 'text');
    label.setAttribute('x', String(eq.x));
    label.setAttribute('y', String(Math.round(eq.y - half - 6 - (ds - 1) * 3)));
    label.setAttribute('font-size', (14.5 * ds).toFixed(1));
    label.setAttribute('font-weight', '700');
    label.setAttribute('font-family', 'Consolas, monospace');
    label.setAttribute('fill', t.labelPrimary);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('pointer-events', 'none');
    label.textContent = eq.id;
    g.appendChild(label);

    const badgeInfo = (typeof activeRelayBadges !== 'undefined' && activeRelayBadges[eq.id]) ? activeRelayBadges[eq.id] : null;
    if (badgeInfo) {
      appendRelayStatusBadgeSvg(g, eq.x, eq.y + half + 4, badgeInfo);
    }

    container.appendChild(g);
  });
}

function getDiagramNodeCoords(nodeId) {
  if (!nodeId) return null;
  if (nodeId === 'TR1' || nodeId === '01Z1' || nodeId === 'TR1_R') return { x: 191, y: transformerState[0] ? transformerState[0].y : 252 };
  if (nodeId === 'TR2' || nodeId === '01Z2' || nodeId === 'TR2_R') return { x: 191, y: transformerState[1] ? transformerState[1].y : 492 };
  const eq = equipmentState.find((e) => e.id === nodeId);
  if (eq) return { x: eq.x, y: eq.y };
  return null;
}

let isGooseVisualsPaused = false;

function scheduleGooseVisualRemoval(id, delayMs) {
  setTimeout(() => {
    if (isGooseVisualsPaused) return;
    const tNow = Date.now();
    const before = activeGooseVisuals.length;
    activeGooseVisuals = activeGooseVisuals.filter((v) => v.expiresAt > tNow && v.id !== id);
    if (activeGooseVisuals.length !== before) {
      renderGooseOverlay();
    }
  }, Math.max(20, delayMs));
}

function clearGooseVisuals() {
  isGooseVisualsPaused = false;
  activeGooseVisuals = [];
  activeRelayBadges = {};
  const layer = document.getElementById('gooseAnimLayer');
  if (layer) layer.innerHTML = '';
}

function pauseGooseVisuals() {
  isGooseVisualsPaused = true;
  const now = Date.now();
  activeGooseVisuals.forEach((v) => {
    v.pausedRemainingMs = Math.max(0, (v.expiresAt || now) - now);
  });
}

function resumeGooseVisuals() {
  if (!isGooseVisualsPaused) return;
  isGooseVisualsPaused = false;
  const now = Date.now();
  activeGooseVisuals = activeGooseVisuals.filter((v) => (v.pausedRemainingMs || 0) > 0);
  activeGooseVisuals.forEach((v) => {
    const rem = v.pausedRemainingMs || 600;
    v.expiresAt = now + rem;
    delete v.pausedRemainingMs;
    scheduleGooseVisualRemoval(v.id, rem);
  });
  renderGooseOverlay();
}

function emitGooseSignal(fromId, toId, kind, labelText, ttlMs = 1800) {
  const now = Date.now();
  const id = `goose_${now}_${Math.random().toString(36).slice(2, 7)}`;
  activeGooseVisuals = activeGooseVisuals.filter((v) => v.expiresAt > now);
  activeGooseVisuals.push({
    id,
    fromId,
    toId,
    kind: kind || 'SL',
    labelText: labelText || kind || 'GOOSE',
    expiresAt: now + ttlMs,
    pausedRemainingMs: isGooseVisualsPaused ? ttlMs : undefined
  });
  renderGooseOverlay();
  if (!isGooseVisualsPaused) {
    scheduleGooseVisualRemoval(id, ttlMs);
  }
}

function renderGooseOverlay() {
  const layer = document.getElementById('gooseAnimLayer');
  if (!layer) return;
  const now = Date.now();
  if (isGooseVisualsPaused) {
    activeGooseVisuals = activeGooseVisuals.filter((v) => (v.pausedRemainingMs || 0) > 0);
  } else {
    activeGooseVisuals = activeGooseVisuals.filter((v) => v.expiresAt > now);
  }
  layer.innerHTML = '';
  if (!activeGooseVisuals.length) return;

  const isDark = currentTheme === 'dark';
  const ds = getDiagramFontScale();
  const palettes = {
    SL:      { stroke: '#f59e0b', fill: isDark ? '#452b09' : '#fffbeb', text: isDark ? '#fcd34d' : '#b45309' },
    TRIP:    { stroke: '#ef4444', fill: isDark ? '#451010' : '#fef2f2', text: isDark ? '#fca5a5' : '#b91c1c' },
    ISOL:    { stroke: '#8b5cf6', fill: isDark ? '#2e1065' : '#f5f3ff', text: isDark ? '#ddd6fe' : '#6d28d9' },
    RESTORE: { stroke: '#0284c7', fill: isDark ? '#0c3554' : '#f0f9ff', text: isDark ? '#38bdf8' : '#0369a1' }
  };

  activeGooseVisuals.forEach((sig, idx) => {
    const p1 = getDiagramNodeCoords(sig.fromId);
    const p2 = getDiagramNodeCoords(sig.toId);
    if (!p1 || !p2) return;

    const pal = palettes[sig.kind] || palettes.SL;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    const arcHeight = Math.min(72, Math.max(32, dist * 0.25)) + (idx * 8);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const cx = absDy > absDx * 1.15 ? mx + Math.min(64, Math.max(36, dist * 0.22)) + (idx * 8) : mx;
    const cy = absDy > absDx * 1.15 ? my : my - arcHeight;
    const pathD = `M ${p1.x.toFixed(1)},${p1.y.toFixed(1)} Q ${cx.toFixed(1)},${cy.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;

    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'goose-arc-group');

    const gooseAnimDur = (typeof simTimingMode !== 'undefined' && simTimingMode === 'didactic') ? '1.6s' : '0.75s';

    const pathEl = document.createElementNS(SVG_NS, 'path');
    pathEl.setAttribute('d', pathD);
    pathEl.setAttribute('fill', 'none');
    pathEl.setAttribute('stroke', pal.stroke);
    pathEl.setAttribute('stroke-width', '2.2');
    pathEl.setAttribute('stroke-dasharray', '6,4');
    pathEl.setAttribute('class', 'goose-arc-path');
    pathEl.style.animationDuration = gooseAnimDur;
    g.appendChild(pathEl);

    // Seta direcional no destino (tangente final da Bézier quadrática: p2 - ctrl)
    const tx = p2.x - cx;
    const ty = p2.y - cy;
    const tLen = Math.hypot(tx, ty) || 1;
    const ux = tx / tLen;
    const uy = ty / tLen;
    const ax = p2.x - ux * 16;
    const ay = p2.y - uy * 16;
    const px = -uy;
    const py = ux;
    const arrow = document.createElementNS(SVG_NS, 'polygon');
    arrow.setAttribute(
      'points',
      `${(ax + ux * 8).toFixed(1)},${(ay + uy * 8).toFixed(1)} ${(ax - ux * 3 + px * 5).toFixed(1)},${(ay - uy * 3 + py * 5).toFixed(1)} ${(ax - ux * 3 - px * 5).toFixed(1)},${(ay - uy * 3 - py * 5).toFixed(1)}`
    );
    arrow.setAttribute('fill', pal.stroke);
    g.appendChild(arrow);

    // Pacote animado percorrendo o arco GOOSE/Trip
    const packet = document.createElementNS(SVG_NS, 'circle');
    packet.setAttribute('r', '4');
    packet.setAttribute('fill', pal.stroke);
    packet.setAttribute('stroke', '#ffffff');
    packet.setAttribute('stroke-width', '1.2');
    const anim = document.createElementNS(SVG_NS, 'animateMotion');
    anim.setAttribute('dur', gooseAnimDur);
    anim.setAttribute('repeatCount', 'indefinite');
    anim.setAttribute('path', pathD);
    packet.appendChild(anim);
    g.appendChild(packet);

    // Etiqueta no ponto médio da curva (t=0.5 -> 0.25*p1 + 0.5*ctrl + 0.25*p2)
    const lx = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x;
    const ly = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;
    const lblFont = Math.min(13, 9.5 * ds);
    const lblW = Math.max(46, Math.ceil(sig.labelText.length * lblFont * 0.62 + 12));
    const lblH = Math.ceil(lblFont + 6);

    const lblRect = document.createElementNS(SVG_NS, 'rect');
    lblRect.setAttribute('x', (lx - lblW / 2).toFixed(1));
    lblRect.setAttribute('y', (ly - lblH / 2).toFixed(1));
    lblRect.setAttribute('width', String(lblW));
    lblRect.setAttribute('height', String(lblH));
    lblRect.setAttribute('rx', '4');
    lblRect.setAttribute('fill', pal.fill);
    lblRect.setAttribute('stroke', pal.stroke);
    lblRect.setAttribute('stroke-width', '1.1');
    g.appendChild(lblRect);

    const lblTxt = document.createElementNS(SVG_NS, 'text');
    lblTxt.setAttribute('x', lx.toFixed(1));
    lblTxt.setAttribute('y', (ly + lblFont * 0.34).toFixed(1));
    lblTxt.setAttribute('font-size', lblFont.toFixed(1));
    lblTxt.setAttribute('font-weight', '700');
    lblTxt.setAttribute('font-family', 'Consolas, monospace');
    lblTxt.setAttribute('fill', pal.text);
    lblTxt.setAttribute('text-anchor', 'middle');
    lblTxt.textContent = sig.labelText;
    g.appendChild(lblTxt);

    layer.appendChild(g);
  });
}

function formatFlowCurrentLabel(amps) {
  if (!amps || amps <= 0.05) return '0 A';
  if (amps < 100) {
    const rounded = Math.round(amps * 10) / 10;
    if (Math.abs(rounded - Math.round(rounded)) < 0.05) {
      return `${Math.round(rounded)} A`;
    }
    return `${rounded.toFixed(1).replace('.', ',')} A`;
  }
  return `${Math.round(amps).toLocaleString('pt-BR')} A`;
}

function resolveSourceStubFlowInfo(segLine, byZone) {
  const y = segLine.y1;
  if (segLine.zone === 'SRC_AQZ') {
    if (y === 150) return getSwitchState('21I7') === 'closed' && byZone.T1?.fedBy === 'AQZ' ? byZone.T1 : null;
    if (y === 310) return getSwitchState('21I6') === 'closed' && byZone.T5?.fedBy === 'AQZ' ? byZone.T5 : null;
    if (y === 460) return getSwitchState('21I5') === 'closed' && byZone.T8?.fedBy === 'AQZ' ? byZone.T8 : null;
    if (y === 615) return getSwitchState('21I4') === 'closed' && byZone.T12?.fedBy === 'AQZ' ? byZone.T12 : null;
  } else if (segLine.zone === 'SRC_ESB') {
    if (y === 150) return getSwitchState('21S7') === 'closed' && byZone.T4?.fedBy === 'ESB' ? byZone.T4 : null;
    if (y === 460) return getSwitchState('21S1') === 'closed' && byZone.T11?.fedBy === 'ESB' ? byZone.T11 : null;
  } else if (segLine.zone === 'SRC_AGF') {
    if (y === 615) return getSwitchState('21I2') === 'closed' && byZone.T16?.fedBy === 'AGF' ? byZone.T16 : null;
  }
  return null;
}

function buildDirectedFlowPath(lines, dir) {
  if (!lines || !lines.length) return null;
  const seq = dir >= 0
    ? lines.map((l) => ({ x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 }))
    : lines.slice().reverse().map((l) => ({ x1: l.x2, y1: l.y2, x2: l.x1, y2: l.y1 }));

  let d = '';
  let totalLen = 0;
  let lastX = null;
  let lastY = null;

  seq.forEach((seg, idx) => {
    const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    if (segLen < 1) return;
    totalLen += segLen;
    if (idx === 0 || lastX === null || Math.hypot(seg.x1 - lastX, seg.y1 - lastY) > 1.5) {
      d += `${d ? ' ' : ''}M ${seg.x1},${seg.y1} L ${seg.x2},${seg.y2}`;
    } else {
      d += ` L ${seg.x2},${seg.y2}`;
    }
    lastX = seg.x2;
    lastY = seg.y2;
  });

  if (!d || totalLen < 6) return null;
  return { d, totalLen };
}

function renderCurrentFlowOverlay() {
  const layer = document.getElementById('currentFlowLayer');
  if (!layer) return;
  layer.innerHTML = '';
  if (!showCurrentFlow || typeof computeSegmentCurrentFlows !== 'function') return;

  const flowData = computeSegmentCurrentFlows();
  const byZone = flowData.byZone;
  const ds = getDiagramFontScale();
  const isDark = currentTheme === 'dark';

  const flowPalettes = {
    normal: isDark
      ? { halo: '#38bdf8', haloOpacity: '0.24', haloW: '7', dash: '#0284c7', dashW: '2.8', chevronFill: '#38bdf8', chevronStroke: '#0f172a' }
      : { halo: '#0ea5e9', haloOpacity: '0.22', haloW: '7', dash: '#38bdf8', dashW: '2.8', chevronFill: '#0284c7', chevronStroke: '#ffffff' },
    recomposed: isDark
      ? { halo: '#7dd3fc', haloOpacity: '0.26', haloW: '7.5', dash: '#0284c7', dashW: '3.0', chevronFill: '#7dd3fc', chevronStroke: '#0f172a' }
      : { halo: '#0ea5e9', haloOpacity: '0.26', haloW: '7.5', dash: '#7dd3fc', dashW: '3.0', chevronFill: '#0369a1', chevronStroke: '#ffffff' },
    fault: isDark
      ? { halo: '#f87171', haloOpacity: '0.30', haloW: '8.5', dash: '#fde047', dashW: '3.2', chevronFill: '#facc15', chevronStroke: '#7f1d1d' }
      : { halo: '#ef4444', haloOpacity: '0.28', haloW: '8.5', dash: '#fde047', dashW: '3.2', chevronFill: '#dc2626', chevronStroke: '#fef08a' }
  };

  const pillThemes = {
    normal:     { fill: isDark ? '#0c2d48' : '#e0f2fe', stroke: isDark ? '#38bdf8' : '#0284c7', text: isDark ? '#7dd3fc' : '#082f49' },
    recomposed: { fill: isDark ? '#0c3554' : '#dbeafe', stroke: isDark ? '#38bdf8' : '#0369a1', text: isDark ? '#bae6fd' : '#082f49' },
    fault:      { fill: isDark ? '#451010' : '#fee2e2', stroke: isDark ? '#f87171' : '#dc2626', text: isDark ? '#fca5a5' : '#7f1d1d' },
    deenergized:{ fill: isDark ? '#1e2229' : '#e2e8f0', stroke: isDark ? '#484f58' : '#64748b', text: isDark ? '#8b949e' : '#1e293b' }
  };

  const renderAnimatedFlowUnit = (lines, info, dir, isStub) => {
    if (!info || info.current <= 0.05) return;
    const directed = buildDirectedFlowPath(lines, dir);
    if (!directed) return;

    const palKey = info.isFaultFlow ? 'fault' : (info.state === 'recomposed' ? 'recomposed' : 'normal');
    const pal = flowPalettes[palKey];
    const stateCls = info.isFaultFlow ? ' is-fault' : (info.state === 'recomposed' ? ' is-recomposed' : '');

    // 1. Halo luminoso sutil ao longo da linha energizada
    const halo = document.createElementNS(SVG_NS, 'path');
    halo.setAttribute('d', directed.d);
    halo.setAttribute('fill', 'none');
    halo.setAttribute('stroke', pal.halo);
    halo.setAttribute('stroke-width', pal.haloW);
    halo.setAttribute('stroke-linecap', 'round');
    halo.setAttribute('stroke-linejoin', 'round');
    halo.setAttribute('opacity', pal.haloOpacity);
    halo.setAttribute('pointer-events', 'none');
    layer.appendChild(halo);

    // 2. Traço animado de alto contraste sobre a linha do alimentador
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', directed.d);
    path.setAttribute('class', `current-flow-line${stateCls}`);
    path.setAttribute('stroke', pal.dash);
    path.setAttribute('stroke-width', pal.dashW);
    path.setAttribute('stroke-linejoin', 'round');
    layer.appendChild(path);

    // 3. Chevrons direcionais em movimento contínuo proporcional (px/s)
    const speedPxPerSec = info.isFaultFlow
      ? 220
      : 58 + Math.min(42, (info.current / 350) * 42);
    const durSec = Math.max(0.35, directed.totalLen / speedPxPerSec);
    const count = isStub ? 1 : Math.max(2, Math.round(directed.totalLen / 56));
    const chevronPts = info.isFaultFlow ? '7.2,0 -4.8,-5.2 -2,0 -4.8,5.2' : '6,0 -4,-4.4 -1.6,0 -4,4.4';

    for (let k = 0; k < count; k++) {
      const chevron = document.createElementNS(SVG_NS, 'polygon');
      chevron.setAttribute('points', chevronPts);
      chevron.setAttribute('fill', pal.chevronFill);
      chevron.setAttribute('stroke', pal.chevronStroke);
      chevron.setAttribute('stroke-width', info.isFaultFlow ? '1.4' : '1.3');
      chevron.setAttribute('stroke-linejoin', 'round');
      chevron.setAttribute('pointer-events', 'none');

      const anim = document.createElementNS(SVG_NS, 'animateMotion');
      anim.setAttribute('dur', `${durSec.toFixed(2)}s`);
      anim.setAttribute('begin', `${(-(k / count) * durSec).toFixed(2)}s`);
      anim.setAttribute('repeatCount', 'indefinite');
      anim.setAttribute('rotate', 'auto');
      anim.setAttribute('path', directed.d);
      chevron.appendChild(anim);
      layer.appendChild(chevron);
    }
  };

  // Agrupa trechos T1..T16 mantendo polilinhas contínuas (ex.: T7 em L) e desenha stubs ativos
  const zoneGroups = {};
  const zoneOrder = [];
  SEGMENT_LINES_GEOMETRY.forEach((segLine) => {
    if (segLine.zone.startsWith('SRC_')) {
      const info = resolveSourceStubFlowInfo(segLine, byZone);
      const dir = segLine.zone === 'SRC_AQZ' ? 1 : -1;
      renderAnimatedFlowUnit([segLine], info, dir, true);
    } else {
      if (!zoneGroups[segLine.zone]) {
        zoneGroups[segLine.zone] = [];
        zoneOrder.push(segLine.zone);
      }
      zoneGroups[segLine.zone].push(segLine);
    }
  });

  zoneOrder.forEach((zoneId) => {
    const info = byZone[zoneId] || null;
    const dir = info ? info.dir : 1;
    renderAnimatedFlowUnit(zoneGroups[zoneId], info, dir, false);
  });

  const fontSize = Math.min(13.5, 9.8 * ds);
  const pillH = Math.ceil(fontSize + 6);

  segmentLabels.forEach((seg) => {
    const info = byZone[seg.code];
    if (!info) return;

    const isVert = seg.isVerticalBranch;
    const labelX = isVert ? Math.round(seg.x + (ds - 1) * 14) : seg.x;
    const pillCY = showLengths
      ? Math.round(seg.y + 39 + (ds - 1) * 11)
      : Math.round(seg.y + 22 + (ds - 1) * 8);

    const textStr = formatFlowCurrentLabel(info.current);
    const pal = info.current <= 0.05
      ? pillThemes.deenergized
      : (info.isFaultFlow ? pillThemes.fault : (info.state === 'recomposed' ? pillThemes.recomposed : pillThemes.normal));

    const pillW = Math.max(38, Math.ceil(textStr.length * fontSize * 0.62 + 12));

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', (labelX - pillW / 2).toFixed(1));
    rect.setAttribute('y', (pillCY - pillH / 2).toFixed(1));
    rect.setAttribute('width', String(pillW));
    rect.setAttribute('height', String(pillH));
    rect.setAttribute('rx', '4');
    rect.setAttribute('fill', pal.fill);
    rect.setAttribute('stroke', pal.stroke);
    rect.setAttribute('stroke-width', info.isFaultFlow ? '1.3' : '0.95');
    rect.setAttribute('pointer-events', 'none');
    layer.appendChild(rect);

    const txt = document.createElementNS(SVG_NS, 'text');
    txt.setAttribute('x', String(labelX));
    txt.setAttribute('y', (pillCY + fontSize * 0.35).toFixed(1));
    txt.setAttribute('font-size', fontSize.toFixed(1));
    txt.setAttribute('font-weight', '700');
    txt.setAttribute('font-family', 'Consolas, monospace');
    txt.setAttribute('fill', pal.text);
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('pointer-events', 'none');
    txt.textContent = textStr;
    layer.appendChild(txt);
  });
}

function renderAll() {
  applyThemeTokensToStaticSvg();
  renderTransformers();
  renderFeedersAndSegments();
  renderCurrentFlowOverlay();
  renderFaultTargets();
  renderFaults();
  renderEquipment();
  renderGooseOverlay();
}

function setSvgAttrs(id, attrs) {
  const el = document.getElementById(id);
  if (!el) return;
  for (const k in attrs) {
    el.setAttribute(k, String(attrs[k]));
  }
}

function adaptDiagramToContainer() {
  const container = document.getElementById('viewportCanvas');
  const svg = document.getElementById('unifilarSvg');
  if (!container || !svg) return;

  const cw = container.clientWidth;
  const ch = container.clientHeight;
  if (cw <= 0 || ch <= 0) return;

  const aspect = cw / ch;
  let vWidth = BASE_DIAGRAM_WIDTH;
  let vHeight = BASE_DIAGRAM_HEIGHT;

  if (aspect >= BASE_DIAGRAM_WIDTH / BASE_DIAGRAM_HEIGHT) {
    vHeight = BASE_DIAGRAM_HEIGHT;
    vWidth = Math.max(BASE_DIAGRAM_WIDTH, Math.round(vHeight * aspect));
  } else {
    vWidth = BASE_DIAGRAM_WIDTH;
    vHeight = Math.max(BASE_DIAGRAM_HEIGHT, Math.round(vWidth / aspect));
  }

  svg.setAttribute('viewBox', `0 0 ${vWidth} ${vHeight}`);

  // Atualiza fundo e grade para cobrir toda a área dinâmica
  setSvgAttrs('svgBgRect', { width: vWidth, height: vHeight });
  setSvgAttrs('svgGridLayer', { width: vWidth, height: vHeight });

  // Atualiza barramentos da SE ESB e SE AGF no extremo direito
  const rightBusX = vWidth - 70;
  const textX = rightBusX + 22;
  setSvgAttrs('busESB', { x1: rightBusX, x2: rightBusX });
  setSvgAttrs('svgTextESB', { x: textX, transform: `rotate(90, ${textX}, 285)` });
  setSvgAttrs('busAGF', { x1: rightBusX, x2: rightBusX });
  setSvgAttrs('svgTextAGF', { x: textX, transform: `rotate(90, ${textX}, 608)` });

  // Atualiza caixa da legenda no rodapé e distribui os itens proporcionalmente ao tamanho de fonte
  const ds = getDiagramFontScale();
  const boxX = 24;
  const boxWidth = Math.max(952, vWidth - 48);
  const boxH = Math.round(64 + (ds - 1) * 20);
  setSvgAttrs('legendLayer', { transform: `translate(0, ${Math.min(-6, -10 - Math.round((ds - 1) * 6))})` });
  setSvgAttrs('legendBox', { x: boxX, width: boxWidth, height: boxH });
  setSvgAttrs('legendTitle', { x: boxX + 14, y: Math.round(716 + (ds - 1) * 4) });

  const availW = boxWidth - 28;
  const weights = [1.04, 1.12, 1.00, 1.10, 0.84, 0.90];
  const totalWeight = 6.0;
  let curX = boxX + 14;
  const slotStarts = weights.map((w) => {
    const sx = Math.round(curX);
    curX += (availW * w) / totalWeight;
    return sx;
  });
  const lineLen = 22;
  const swatchGap = 6;
  const textY = Math.round(742 + (ds - 1) * 10);
  const rectY = textY - 15;
  const lineY = textY - 5;

  setSvgAttrs('legOpenRect', { x: slotStarts[0], y: rectY });
  setSvgAttrs('legOpenTxt', { x: slotStarts[0] + 18 + swatchGap, y: textY });

  setSvgAttrs('legClosedRect', { x: slotStarts[1], y: rectY });
  setSvgAttrs('legClosedTxt', { x: slotStarts[1] + 18 + swatchGap, y: textY });

  setSvgAttrs('legLineNorm', { x1: slotStarts[2], x2: slotStarts[2] + lineLen, y1: lineY, y2: lineY });
  setSvgAttrs('legTxtNorm', { x: slotStarts[2] + lineLen + swatchGap, y: textY });

  setSvgAttrs('legLineDe', { x1: slotStarts[3], x2: slotStarts[3] + lineLen, y1: lineY, y2: lineY });
  setSvgAttrs('legTxtDe', { x: slotStarts[3] + lineLen + swatchGap, y: textY });

  setSvgAttrs('legLineFault', { x1: slotStarts[4], x2: slotStarts[4] + lineLen, y1: lineY, y2: lineY });
  setSvgAttrs('legTxtFault', { x: slotStarts[4] + lineLen + swatchGap, y: textY });

  setSvgAttrs('legLineRec', { x1: slotStarts[5], x2: slotStarts[5] + lineLen, y1: lineY, y2: lineY });
  setSvgAttrs('legTxtRec', { x: slotStarts[5] + lineLen + swatchGap, y: textY });

  // Atualiza coordenadas dos equipamentos (chaves e disjuntores)
  equipmentState.forEach((eq) => {
    const base = BASE_EQUIPMENT_DATA.find((b) => b.id === eq.id);
    if (base) {
      eq.x = Math.round(mapDiagramX(base.x, vWidth));
    }
  });
  initialEquipmentData.forEach((eq) => {
    const base = BASE_EQUIPMENT_DATA.find((b) => b.id === eq.id);
    if (base) {
      eq.x = Math.round(mapDiagramX(base.x, vWidth));
    }
  });

  // Atualiza geometria dos trechos dos alimentadores
  SEGMENT_LINES_GEOMETRY.forEach((seg, i) => {
    const base = BASE_SEGMENT_LINES_GEOMETRY[i];
    if (base) {
      seg.x1 = Math.round(mapDiagramX(base.x1, vWidth));
      seg.x2 = Math.round(mapDiagramX(base.x2, vWidth));
    }
  });

  // Atualiza linhas de alvo de clique para faltas
  allTargetLines.forEach((target, i) => {
    const base = BASE_TARGET_LINES[i];
    if (base) {
      target.x1 = Math.round(mapDiagramX(base.x1, vWidth));
      target.x2 = Math.round(mapDiagramX(base.x2, vWidth));
    }
  });

  // Atualiza posições dos rótulos de trecho e comprimento
  segmentLabels.forEach((label, i) => {
    const base = BASE_SEGMENT_LABELS[i];
    if (base) {
      label.x = Math.round(mapDiagramX(base.x, vWidth));
    }
  });

  // Atualiza posições de faltas ativas, se houver
  faultsState.forEach((fault) => {
    if (activeSimRibbonMode === 'manual' && typeof fault.fraction === 'number' && fault.zone) {
      const pt = getPointOnSegmentAtFraction(fault.zone, fault.fraction);
      if (pt) {
        fault.x = Math.round(pt.x);
        fault.y = Math.round(pt.y);
        fault.baseX = pt.baseX;
        return;
      }
    }
    if (fault.baseX) {
      fault.x = Math.round(mapDiagramX(fault.baseX, vWidth));
    }
  });

  renderAll();
}

function getSegmentGeometryPolyline(segKey) {
  return SEGMENT_LINES_GEOMETRY.filter((s) => s.zone === segKey);
}

function getPointOnSegmentAtFraction(segKey, fraction) {
  const lines = getSegmentGeometryPolyline(segKey);
  if (!lines.length) return null;

  const frac = Math.max(0, Math.min(1, Number(fraction) || 0));
  const lengths = lines.map((l) => Math.hypot(l.x2 - l.x1, l.y2 - l.y1));
  const totalLen = lengths.reduce((a, b) => a + b, 0);
  if (totalLen < 1e-6) {
    const svg = document.getElementById('unifilarSvg');
    const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
    const curW = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
    return { x: lines[0].x1, y: lines[0].y1, baseX: unmapDiagramX(lines[0].x1, curW) };
  }

  let targetDist = frac * totalLen;
  let ptX = lines[lines.length - 1].x2;
  let ptY = lines[lines.length - 1].y2;
  for (let i = 0; i < lines.length; i++) {
    const len = lengths[i];
    if (targetDist <= len || i === lines.length - 1) {
      const localT = len > 1e-6 ? Math.max(0, Math.min(1, targetDist / len)) : 0;
      ptX = lines[i].x1 + localT * (lines[i].x2 - lines[i].x1);
      ptY = lines[i].y1 + localT * (lines[i].y2 - lines[i].y1);
      break;
    }
    targetDist -= len;
  }

  const svg = document.getElementById('unifilarSvg');
  const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
  const curW = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
  return { x: ptX, y: ptY, baseX: unmapDiagramX(ptX, curW) };
}

function projectSvgPointToSegment(segKey, rawX, rawY) {
  const lines = getSegmentGeometryPolyline(segKey);
  if (!lines.length) return { zone: segKey, x: rawX, y: rawY, baseX: rawX, fraction: 1.0, dist: Infinity };

  const lengths = lines.map((l) => Math.hypot(l.x2 - l.x1, l.y2 - l.y1));
  const totalLen = lengths.reduce((a, b) => a + b, 0);
  let bestDist = Infinity;
  let bestX = lines[0].x1;
  let bestY = lines[0].y1;
  let bestFrac = 1.0;
  let cumLen = 0;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const len = lengths[i];
    const dx = l.x2 - l.x1;
    const dy = l.y2 - l.y1;
    const lenSq = dx * dx + dy * dy;
    const localT = lenSq > 1e-6
      ? Math.max(0, Math.min(1, ((rawX - l.x1) * dx + (rawY - l.y1) * dy) / lenSq))
      : 0;
    const px = l.x1 + localT * dx;
    const py = l.y1 + localT * dy;
    const dist = Math.hypot(rawX - px, rawY - py);
    if (dist < bestDist) {
      bestDist = dist;
      bestX = px;
      bestY = py;
      bestFrac = totalLen > 1e-6 ? Math.max(0, Math.min(1, (cumLen + localT * len) / totalLen)) : 1.0;
    }
    cumLen += len;
  }

  const svg = document.getElementById('unifilarSvg');
  const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
  const curW = vb && vb.width ? vb.width : BASE_DIAGRAM_WIDTH;
  return {
    zone: segKey,
    x: bestX,
    y: bestY,
    baseX: unmapDiagramX(bestX, curW),
    fraction: bestFrac,
    dist: bestDist
  };
}

function projectSvgPointToClosestSegment(rawX, rawY) {
  const segKeys = Object.keys(SEGMENTS_DATA);
  let best = null;
  for (let i = 0; i < segKeys.length; i++) {
    const proj = projectSvgPointToSegment(segKeys[i], rawX, rawY);
    if (!best || proj.dist < best.dist) {
      best = proj;
    }
  }
  return best;
}

let resizeRaf = null;
function scheduleDiagramAdaptation() {
  if (resizeRaf) cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    adaptDiagramToContainer();
    resizeRaf = null;
  });
}

