let lastTccRenderParams = null;

function tccRectsOverlap(a, b, pad = 0) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

function tccSegmentIntersectsRect(x1, y1, x2, y2, rect, pad = 0) {
  const minX = rect.x - pad;
  const maxX = rect.x + rect.w + pad;
  const minY = rect.y - pad;
  const maxY = rect.y + rect.h + pad;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks = [
    [-dx, x1 - minX],
    [dx, maxX - x1],
    [-dy, y1 - minY],
    [dy, maxY - y1]
  ];
  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function tccPolylineHitsRect(points, rect, pad = 0) {
  let hits = 0;
  for (let i = 0; i < points.length - 1; i++) {
    if (tccSegmentIntersectsRect(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], rect, pad)) {
      hits++;
    }
  }
  return hits;
}

function tccSegmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) => (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

function tccPointToSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function tccRectMinDistToPolyline(rect, points) {
  if (points.length < 2) return 999;
  const samples = [
    [rect.x, rect.y],
    [rect.x + rect.w / 2, rect.y],
    [rect.x + rect.w, rect.y],
    [rect.x, rect.y + rect.h / 2],
    [rect.x + rect.w / 2, rect.y + rect.h / 2],
    [rect.x + rect.w, rect.y + rect.h / 2],
    [rect.x, rect.y + rect.h],
    [rect.x + rect.w / 2, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h]
  ];
  let minDist = Infinity;
  for (let s = 0; s < samples.length; s++) {
    const sx = samples[s][0];
    const sy = samples[s][1];
    for (let i = 0; i < points.length - 1; i++) {
      const d = tccPointToSegDist(sx, sy, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

function tccClosestRectPoint(rect, tx, ty) {
  return {
    x: Math.max(rect.x, Math.min(rect.x + rect.w, tx)),
    y: Math.max(rect.y, Math.min(rect.y + rect.h, ty))
  };
}

function resolveDisplayRelayId(segKey, activeCurrent, isGround) {
  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (activeSimRibbonMode === 'manual' && typeof evaluateProtectionCoordination === 'function') {
    const snap = typeof simPrePlayEquipmentSnapshot !== 'undefined' && simPrePlayEquipmentSnapshot
      ? simPrePlayEquipmentSnapshot
      : equipmentState;
    const cur = (typeof activeCurrent === 'number' && activeCurrent > 0) ? activeCurrent : 0;
    const coord = evaluateProtectionCoordination(segKey, cur, Boolean(isGround), null, snap);
    if (coord && coord.primaryId && RELAYS_DATA[coord.primaryId]) {
      return coord.primaryId;
    }
    if (typeof traceEnergizedPathToSegment === 'function') {
      const path = traceEnergizedPathToSegment(segKey, snap);
      if (path.energized && path.relayIds.length > 0) {
        return path.relayIds[0];
      }
    }
  }
  return seg ? seg.upstreamRelay : '21I7';
}

function buildLogGridLineSvg(x1, y1, x2, y2, isMajor, expanded) {
  const stroke = isMajor ? 'var(--chart-grid-major)' : 'var(--chart-grid-minor)';
  const width = expanded ? (isMajor ? 1.1 : 0.78) : (isMajor ? 0.9 : 0.65);
  const dashAttr = isMajor ? '' : ` stroke-dasharray="${expanded ? '3,3' : '2,2'}"`;
  const op = isMajor ? '0.85' : '0.68';
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${width}"${dashAttr} opacity="${op}"/>`;
}

function buildChartHoverSvgShell(pLeft, pTop, pRight, pBottom) {
  const w = Math.max(10, pRight - pLeft);
  const h = Math.max(10, pBottom - pTop);
  return `
    <g class="chart-hover-layer" pointer-events="none" style="display: none;">
      <line class="hover-vline" x1="${pLeft}" y1="${pTop}" x2="${pLeft}" y2="${pBottom}" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="3,3" opacity="0.75"/>
      <line class="hover-hline" x1="${pLeft}" y1="${pTop}" x2="${pRight}" y2="${pTop}" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="3,3" opacity="0.75"/>
      <circle class="hover-dot-halo" cx="${pLeft}" cy="${pTop}" r="8" fill="rgba(2, 132, 199, 0.22)" stroke="#0284c7" stroke-width="1.3"/>
      <circle class="hover-dot" cx="${pLeft}" cy="${pTop}" r="4.2" fill="#0284c7" stroke="#ffffff" stroke-width="1.5"/>
    </g>
    <rect class="chart-hit-rect" x="${pLeft}" y="${pTop}" width="${w}" height="${h}" fill="transparent" style="cursor: crosshair;"/>
  `;
}

function closestPointOnSegment2D(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) {
    return { x: a.x, y: a.y, frac: 0, dist: Math.hypot(px - a.x, py - a.y) };
  }
  const frac = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
  const cx = a.x + frac * dx;
  const cy = a.y + frac * dy;
  return { x: cx, y: cy, frac, dist: Math.hypot(px - cx, py - cy) };
}

function initChartHoverInteraction(containerEl, meta) {
  if (!containerEl || !meta || !Array.isArray(meta.series) || !meta.series.length) return;
  const svg = containerEl.querySelector('svg');
  const hitRect = containerEl.querySelector('.chart-hit-rect');
  const hoverLayer = containerEl.querySelector('.chart-hover-layer');
  if (!svg || !hitRect || !hoverLayer) return;

  let tooltip = containerEl.querySelector('.chart-hover-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.className = 'chart-hover-tooltip';
    tooltip.style.display = 'none';
    containerEl.appendChild(tooltip);
  }

  const vLine = hoverLayer.querySelector('.hover-vline');
  const hLine = hoverLayer.querySelector('.hover-hline');
  const dotHalo = hoverLayer.querySelector('.hover-dot-halo');
  const dotCore = hoverLayer.querySelector('.hover-dot');
  const pathEls = Array.from(svg.querySelectorAll('.tcc-series-path'));
  const extEls = Array.from(svg.querySelectorAll('.tcc-series-ext'));

  const resetHover = () => {
    hoverLayer.style.display = 'none';
    tooltip.style.display = 'none';
    pathEls.forEach((p) => {
      p.style.opacity = '';
      p.style.strokeWidth = '';
    });
    extEls.forEach((p) => {
      p.style.opacity = '';
    });
  };

  hitRect.addEventListener('mouseleave', resetHover);
  hitRect.addEventListener('mousemove', (evt) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const loc = pt.matrixTransform(ctm.inverse());

    let best = null;
    meta.series.forEach((s) => {
      const pts = s.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const proj = closestPointOnSegment2D(loc.x, loc.y, a, b);
        if (!best || proj.dist < best.dist) {
          best = { dist: proj.dist, px: proj.x, py: proj.y, frac: proj.frac, a, b, series: s };
        }
      }
    });

    const maxDist = meta.expanded ? 34 : 26;
    if (!best || best.dist > maxDist) {
      resetHover();
      return;
    }

    const { a, b, frac, series } = best;
    let iVal = a.iVal;
    let tSec = a.tSec;
    let region = b.region || a.region || 'timed';

    if (Math.abs(a.x - b.x) < 0.25) {
      iVal = a.iVal;
      const logTa = Math.log10(Math.max(1e-4, a.tSec));
      const logTb = Math.log10(Math.max(1e-4, b.tSec));
      tSec = Math.pow(10, logTa + frac * (logTb - logTa));
      region = 'inst';
    } else {
      const logIa = Math.log10(Math.max(1, a.iVal));
      const logIb = Math.log10(Math.max(1, b.iVal));
      iVal = Math.pow(10, logIa + frac * (logIb - logIa));
      if (a.region === 'inst' && b.region === 'inst') {
        tSec = a.tSec;
        region = 'inst';
      } else {
        tSec = computeRelayTotalTimeSec(series.elem, iVal);
        region = 'timed';
      }
    }

    const en = typeof isEn === 'function' && isEn();
    const curStr = iVal < 100
      ? `${typeof fmtNum === 'function' ? fmtNum(iVal, 1) : iVal.toFixed(1)} A`
      : `${typeof fmtInt === 'function' ? fmtInt(iVal) : Math.round(iVal)} A`;
    const tMs = tSec * 1000;
    const timeStr = tMs < 1000
      ? `${tMs < 100 ? (typeof fmtNum === 'function' ? fmtNum(tMs, 1) : tMs.toFixed(1)) : Math.round(tMs)} ms`
      : `${typeof fmtNum === 'function' ? fmtNum(tSec, 2) : tSec.toFixed(2)} s`;

    const curveCode = series.elem.curve === 'NI' ? (en ? 'IEC NI' : 'IEC NI') : (en ? 'IEC VI' : 'IEC MI');
    const elemTag = region === 'inst'
      ? `${meta.isGround ? '50N' : '50'} ${en ? 'Inst.' : 'Inst.'}`
      : `${meta.isGround ? '51N' : '51'} (${curveCode} · TD = ${typeof fmtNum === 'function' ? fmtNum(series.elem.dial, 2) : series.elem.dial})`;

    hoverLayer.style.display = 'block';
    if (vLine) {
      vLine.setAttribute('x1', best.px.toFixed(1));
      vLine.setAttribute('x2', best.px.toFixed(1));
      vLine.setAttribute('stroke', series.color);
    }
    if (hLine) {
      hLine.setAttribute('y1', best.py.toFixed(1));
      hLine.setAttribute('y2', best.py.toFixed(1));
      hLine.setAttribute('stroke', series.color);
    }
    if (dotHalo) {
      dotHalo.setAttribute('cx', best.px.toFixed(1));
      dotHalo.setAttribute('cy', best.py.toFixed(1));
      dotHalo.setAttribute('stroke', series.color);
      dotHalo.setAttribute('fill', `${series.color}33`);
    }
    if (dotCore) {
      dotCore.setAttribute('cx', best.px.toFixed(1));
      dotCore.setAttribute('cy', best.py.toFixed(1));
      dotCore.setAttribute('fill', series.color);
    }

    if (meta.series.length > 1) {
      pathEls.forEach((p) => {
        const isHit = p.getAttribute('data-series-idx') === String(series.idx);
        p.style.opacity = isHit ? '1' : '0.32';
        p.style.strokeWidth = isHit ? `${(series.baseWidth + 1.5).toFixed(1)}` : '';
      });
      extEls.forEach((p) => {
        const isHit = p.getAttribute('data-series-idx') === String(series.idx);
        p.style.opacity = isHit ? '0.75' : '0.18';
      });
    } else if (pathEls[0]) {
      pathEls[0].style.strokeWidth = `${(series.baseWidth + 1.1).toFixed(1)}`;
    }

    const opTag = series.isPrimary ? ` · ${en ? 'Operating' : 'Atuante'}` : '';
    tooltip.innerHTML = `
      <div class="chart-tooltip-head">
        <span class="chart-tooltip-dot" style="background:${series.color};"></span>
        <span>${series.name}${opTag}</span>
      </div>
      <div class="chart-tooltip-sub">${elemTag}</div>
      <div class="chart-tooltip-metrics">
        <span>I = ${curStr}</span>
        <span>t = ${timeStr}</span>
      </div>
    `;
    tooltip.style.display = 'flex';

    const wrapRect = containerEl.getBoundingClientRect();
    const tw = tooltip.offsetWidth || 170;
    const th = tooltip.offsetHeight || 64;
    let tx = evt.clientX - wrapRect.left + 14;
    let ty = evt.clientY - wrapRect.top - th - 10;
    if (tx + tw > wrapRect.width - 8) {
      tx = evt.clientX - wrapRect.left - tw - 14;
    }
    if (ty < 8) {
      ty = evt.clientY - wrapRect.top + 14;
    }
    tx = Math.max(6, Math.min(wrapRect.width - tw - 6, tx));
    ty = Math.max(6, Math.min(wrapRect.height - th - 6, ty));
    tooltip.style.left = `${Math.round(tx)}px`;
    tooltip.style.top = `${Math.round(ty)}px`;
  });
}

function buildRelayTccSvg(params, options = {}) {
  const { segKey, activeCurrent, isGround, faultType } = params;
  const expanded = Boolean(options.expanded);

  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) return null;

  const relayId = resolveDisplayRelayId(segKey, activeCurrent, isGround);
  const relay = RELAYS_DATA[relayId] || RELAYS_DATA['21I7'];
  const elem = isGround ? relay.ground : relay.phase;
  const ip = elem.pickup;
  const td = elem.dial;
  const inst = elem.inst;
  const instDelay = elem.instDelay || 0.05;
  const isNI = elem.curve === 'NI';
  const hasInst = relay.shots && relay.shots[0] === 'I' && inst > 0;

  const shot1 = calculateRelayShotTime(relayId, activeCurrent, isGround, (relay.shots && relay.shots[0]) || 'I');

  // Geometria do SVG (Compacto vs. Expandido) com escala de fonte configurável
  const rawFontScale = getTccSvgFontScale();
  const svgFontScale = expanded ? rawFontScale : (1 + (rawFontScale - 1) * 0.72);
  const W = expanded ? 920 : 380;
  const H = expanded ? 500 : 232;
  const pLeft = Math.round((expanded ? 80 : 62) * (0.85 + 0.15 * svgFontScale));
  const pRight = expanded ? 892 : 368;
  const pTop = Math.round((expanded ? 32 : 28) * (0.85 + 0.15 * svgFontScale));
  const pBottom = H - Math.round((expanded ? 48 : 46) * (0.85 + 0.15 * svgFontScale));

  // Escala Log-Log
  const xMin = isGround ? 10.0 : 100.0;
  const xMax = (activeCurrent > 9200 || seg.isBus) ? 20000.0 : 10000.0;
  const yMin = 0.04;
  const yMax = 10.0;

  const toSvgX = (iVal) => {
    const c = Math.max(xMin, Math.min(xMax, iVal));
    return pLeft + (Math.log10(c) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * (pRight - pLeft);
  };

  const toSvgY = (tVal) => {
    const c = Math.max(yMin, Math.min(yMax, tVal));
    return pBottom - (Math.log10(c) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin)) * (pBottom - pTop);
  };

  // Ponto de Atuação da Falta (Corrente e Tempo)
  const tTripSec = shot1.totalTimeMs / 1000;
  const xOp = toSvgX(activeCurrent);
  const yOp = toSvgY(tTripSec);

  const formattedCurrent = faultType === 'FTm'
    ? `${activeCurrent.toFixed(1).replace('.', ',')} A`
    : `${Math.round(activeCurrent).toLocaleString('pt-BR')} A`;

  // Dimensões e Posições dos Badges nos Eixos (com supressão de ticks conflitantes)
  const axisTitleFont = Number(((expanded ? 12 : 9) * svgFontScale).toFixed(2));
  const axisTitleY_X = expanded ? 16 : 11;
  const yBadgeText = expanded ? `${Math.round(shot1.totalTimeMs)} ms` : `${Math.round(shot1.totalTimeMs)}ms`;
  const badgeFontSize = Number(((expanded ? 10 : 7.5) * svgFontScale).toFixed(2));
  const badgeXW = Math.max(
    Math.round((expanded ? 54 : 38) * svgFontScale),
    Math.ceil(formattedCurrent.length * (expanded ? 6.0 : 4.5) * svgFontScale + (expanded ? 12 : 8))
  );
  const badgeXH = Math.round((expanded ? 17 : 12) * svgFontScale);
  const badgeX = Math.max(pLeft, Math.min(pRight - badgeXW, xOp - badgeXW / 2));
  const badgeXTop = pBottom + (expanded ? 4 : 3);

  const yTitleSafeX = Math.ceil(axisTitleY_X + axisTitleFont * 0.75 + 2);
  const badgeYW = Math.min(
    pLeft - 3 - yTitleSafeX,
    Math.max(
      Math.round((expanded ? 46 : 34) * svgFontScale),
      Math.ceil(yBadgeText.length * (expanded ? 5.6 : 4.5) * svgFontScale + (expanded ? 10 : 8))
    )
  );
  const badgeYH = Math.round((expanded ? 17 : 12) * svgFontScale);
  const badgeYLeft = pLeft - 3 - badgeYW;
  const badgeY = Math.max(pTop, Math.min(pBottom - badgeYH, yOp - badgeYH / 2));

  // Ticks dos Eixos
  const xTicks = isGround
    ? [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, ...(xMax > 10000 ? [20000] : [])]
    : [100, 200, 300, 500, 700, 1000, 2000, 3000, 5000, 7000, 10000, ...(xMax > 10000 ? [20000] : [])];
  const xLabels = isGround
    ? { 10: '10', 50: '50', 100: '100', 500: '500', 1000: '1k', 5000: '5k', 10000: '10k', ...(xMax > 10000 ? { 20000: '20k' } : {}) }
    : { 100: '100', 200: '200', 500: '500', 1000: '1k', 2000: '2k', 5000: '5k', 10000: '10k', ...(xMax > 10000 ? { 20000: '20k' } : {}) };

  const yTicks = [0.04, 0.05, 0.07, 0.1, 0.2, 0.3, 0.5, 0.7, 1.0, 2.0, 3.0, 5.0, 7.0, 10.0];
  const yLabels = { 0.05: '0.05', 0.1: '0.1', 0.2: '0.2', 0.5: '0.5', 1.0: '1', 2.0: '2', 5.0: '5', 10.0: '10' };

  const tickFontSize = Number(((expanded ? 10.5 : 8) * svgFontScale).toFixed(2));
  const tickCharW = (expanded ? 6.0 : 4.8) * svgFontScale;
  const tickLabelH = (expanded ? 12 : 9) * svgFontScale;

  let gridSvg = '';
  xTicks.forEach((t) => {
    const x = toSvgX(t);
    const isMajor = Boolean(xLabels[t]);
    gridSvg += buildLogGridLineSvg(x, pTop, x, pBottom, isMajor, expanded);
    if (xLabels[t]) {
      const halfW = (xLabels[t].length * tickCharW) / 2;
      const overlapsXBadge = (x + halfW > badgeX - 3) && (x - halfW < badgeX + badgeXW + 3);
      if (!overlapsXBadge) {
        const labelY = pBottom + Math.round((expanded ? 16 : 12) * (0.85 + 0.15 * svgFontScale));
        gridSvg += `<text x="${x.toFixed(1)}" y="${labelY.toFixed(1)}" fill="var(--text-muted)" font-size="${tickFontSize}px" text-anchor="middle" font-weight="400">${xLabels[t]}</text>`;
      }
    }
  });

  yTicks.forEach((t) => {
    const y = toSvgY(t);
    const isMajor = Boolean(yLabels[t]);
    gridSvg += buildLogGridLineSvg(pLeft, y, pRight, y, isMajor, expanded);
    if (yLabels[t]) {
      const halfH = tickLabelH / 2;
      const overlapsYBadge = (y + halfH > badgeY - 2) && (y - halfH < badgeY + badgeYH + 2);
      if (!overlapsYBadge) {
        gridSvg += `<text x="${(pLeft - 5).toFixed(1)}" y="${(y + (expanded ? 3.5 : 2.5)).toFixed(1)}" fill="var(--text-muted)" font-size="${tickFontSize}px" text-anchor="end" font-weight="400">${yLabels[t]}</text>`;
      }
    }
  });

  // Cálculo dos Pontos da Curva Parametrizada (IEC NI ou MI)
  const calcTimedTotalSec = (curI) => {
    const mult = Math.min(30.0, Math.max(1.01, curI / ip));
    const tCurve = isNI
      ? td * (0.14 / (Math.pow(mult, 0.02) - 1.0))
      : td * (13.5 / (mult - 1.0));
    return tCurve + 0.063;
  };
  const mStart = isNI
    ? Math.pow(1.0 + (0.14 * td) / Math.max(0.05, yMax - 0.063), 50)
    : 1.0 + (13.5 * td) / (yMax - 0.063);
  const iStart = Math.max(xMin, mStart * ip);
  const cutoffInst = (hasInst && inst < xMax) ? inst : xMax;

  const mainCurvePts = [];
  const hoverPts = [];
  if (cutoffInst > iStart) {
    const steps = 48;
    const logStart = Math.log10(iStart);
    const logCutoff = Math.log10(cutoffInst);
    for (let s = 0; s <= steps; s++) {
      const curI = Math.pow(10, logStart + (logCutoff - logStart) * (s / steps));
      const tSec = calcTimedTotalSec(curI);
      const sx = toSvgX(curI);
      const sy = toSvgY(tSec);
      mainCurvePts.push([sx, sy]);
      hoverPts.push({ x: sx, y: sy, iVal: curI, tSec, region: 'timed' });
    }
  } else {
    const startI = Math.min(xMax, Math.max(xMin, iStart));
    const tSec = calcTimedTotalSec(startI);
    const sx = toSvgX(startI);
    const sy = toSvgY(tSec);
    mainCurvePts.push([sx, sy]);
    hoverPts.push({ x: sx, y: sy, iVal: startI, tSec, region: 'timed' });
  }

  const dashedCurvePts = [];
  let y50 = pBottom;
  if (hasInst && inst < xMax) {
    const t50 = instDelay + 0.063;
    const xInst = toSvgX(inst);
    y50 = toSvgY(t50);
    const xMaxSvg = toSvgX(xMax);
    mainCurvePts.push([xInst, y50]);
    mainCurvePts.push([xMaxSvg, y50]);
    hoverPts.push({ x: xInst, y: y50, iVal: inst, tSec: t50, region: 'inst' });
    hoverPts.push({ x: xMaxSvg, y: y50, iVal: xMax, tSec: t50, region: 'inst' });

    dashedCurvePts.push([xInst, toSvgY(calcTimedTotalSec(inst))]);
    const logCutoff = Math.log10(cutoffInst);
    const logEnd = Math.log10(xMax);
    for (let s = 1; s <= 24; s++) {
      const curI = Math.pow(10, logCutoff + (logEnd - logCutoff) * (s / 24));
      const tSec = calcTimedTotalSec(curI);
      dashedCurvePts.push([toSvgX(curI), toSvgY(tSec)]);
    }
  }

  const dCurve = `M ${mainCurvePts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`;
  const dDashed51 = dashedCurvePts.length > 1
    ? `M ${dashedCurvePts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`
    : '';

  // Linhas Verticais de Limiar (Ip e 50/50N) + Pílulas Anti-Sobreposição no Topo
  let thresholdsSvg = '';
  const thresholdSegments = [];
  const topPills = [];
  const topSafeRight = expanded ? pRight : (W - 40);
  const pillH = Math.round((expanded ? 18 : 13) * svgFontScale);
  const pillY = Math.max(2, Math.floor((pTop - pillH) * 0.45));
  const pillFontSize = Number(((expanded ? 10.5 : 7.5) * svgFontScale).toFixed(2));
  const pillCharW = (expanded ? 5.9 : 4.3) * svgFontScale;
  const pillPad = Math.round((expanded ? 12 : 8) * svgFontScale);

  if (ip >= xMin && ip <= xMax) {
    const xIp = toSvgX(ip);
    thresholdsSvg += `<line x1="${xIp.toFixed(1)}" y1="${pTop}" x2="${xIp.toFixed(1)}" y2="${pBottom}" stroke="#d97706" stroke-width="${expanded ? 1.25 : 1}" stroke-dasharray="3,2" opacity="0.85"/>`;
    thresholdSegments.push([xIp, pTop, xIp, pBottom]);
    const txt = `Ip (${ip}A)`;
    const pw = Math.ceil(txt.length * pillCharW + pillPad);
    topPills.push({
      xLine: xIp,
      text: txt,
      color: '#d97706',
      w: pw,
      x: Math.max(pLeft, Math.min(topSafeRight - pw, xIp - pw / 2))
    });
  }

  if (hasInst && inst >= xMin && inst <= xMax) {
    const xInst = toSvgX(inst);
    thresholdsSvg += `<line x1="${xInst.toFixed(1)}" y1="${pTop}" x2="${xInst.toFixed(1)}" y2="${y50.toFixed(1)}" stroke="#8b5cf6" stroke-width="${expanded ? 1.25 : 1}" stroke-dasharray="3,2" opacity="0.85"/>`;
    thresholdSegments.push([xInst, pTop, xInst, y50]);
    const txt = `${isGround ? '50N' : '50'} (${Math.round(inst)}A)`;
    const pw = Math.ceil(txt.length * pillCharW + pillPad);
    topPills.push({
      xLine: xInst,
      text: txt,
      color: '#8b5cf6',
      w: pw,
      x: Math.max(pLeft, Math.min(topSafeRight - pw, xInst - pw / 2))
    });
  }

  topPills.sort((a, b) => a.xLine - b.xLine);
  if (topPills.length === 2) {
    const minGap = expanded ? 10 : 6;
    const leftPill = topPills[0];
    const rightPill = topPills[1];
    if (leftPill.x + leftPill.w + minGap > rightPill.x) {
      const mid = (leftPill.x + leftPill.w / 2 + rightPill.x + rightPill.w / 2) / 2;
      const totalW = leftPill.w + minGap + rightPill.w;
      let startX = mid - totalW / 2;
      if (startX < pLeft) startX = pLeft;
      if (startX + totalW > topSafeRight) startX = Math.max(pLeft, topSafeRight - totalW);
      leftPill.x = startX;
      rightPill.x = startX + leftPill.w + minGap;
    }
  }

  topPills.forEach((pill) => {
    const stemX = Math.max(pill.x + 4, Math.min(pill.x + pill.w - 4, pill.xLine));
    thresholdsSvg += `
      <line x1="${stemX.toFixed(1)}" y1="${(pillY + pillH).toFixed(1)}" x2="${pill.xLine.toFixed(1)}" y2="${pTop}" stroke="${pill.color}" stroke-width="0.9" stroke-dasharray="2,1.5" opacity="0.85"/>
      <rect x="${pill.x.toFixed(1)}" y="${pillY}" width="${pill.w}" height="${pillH}" rx="3" fill="var(--bg-card)" stroke="${pill.color}" stroke-width="0.9" opacity="0.96"/>
      <text x="${(pill.x + pill.w / 2).toFixed(1)}" y="${(pillY + pillH * 0.72).toFixed(1)}" fill="${pill.color}" font-size="${pillFontSize}px" text-anchor="middle" font-weight="500">${pill.text}</text>
    `;
  });

  // Posicionamento Dinâmico Anti-Sobreposição do Balão de Rótulo (Callout)
  const en = typeof isEn === 'function' && isEn();
  const opLabel = en ? 'Trip' : 'Atuação';
  const calloutLine1 = expanded
    ? `${opLabel}: ${shot1.shortCode} (${typeof fmtNum === 'function' ? fmtNum(shot1.totalTimeMs, 1) : shot1.totalTimeMs.toFixed(1).replace('.', ',')} ms)`
    : `${opLabel}: ${shot1.shortCode} (${Math.round(shot1.totalTimeMs)} ms)`;
  const calloutLine2 = expanded
    ? `Icc = ${formattedCurrent} (M = ${typeof fmtNum === 'function' ? fmtNum(shot1.multiple, 2) : shot1.multiple.toFixed(2).replace('.', ',')}×)`
    : `Icc = ${formattedCurrent}`;

  const calloutFontSize = Number(((expanded ? 11.5 : 8) * svgFontScale).toFixed(2));
  const calloutW = Math.max(
    Math.round((expanded ? 168 : 98) * svgFontScale),
    Math.ceil(Math.max(calloutLine1.length, calloutLine2.length) * (expanded ? 6.4 : 4.5) * svgFontScale + (expanded ? 20 : 14))
  );
  const calloutH = Math.round((expanded ? 38 : 28) * svgFontScale);

  const minCx = pLeft + 4;
  const maxCx = Math.max(minCx, pRight - 4 - calloutW);
  const minCy = pTop + 4;
  const maxCy = Math.max(minCy, pBottom - 4 - calloutH);

  const clampRect = (cx, cy) => ({
    x: Math.max(minCx, Math.min(maxCx, cx)),
    y: Math.max(minCy, Math.min(maxCy, cy)),
    w: calloutW,
    h: calloutH
  });

  const candidates = [];
  const radOffsets = expanded ? [22, 42, 68, 100] : [14, 26, 42, 62];
  const dirs = [
    [1, -1], [-1, -1], [1, 1], [-1, 1],
    [1, 0], [-1, 0], [0, -1], [0, 1]
  ];
  dirs.forEach(([dx, dy]) => {
    radOffsets.forEach((d) => {
      const cx = dx > 0 ? xOp + d : (dx < 0 ? xOp - calloutW - d : xOp - calloutW / 2);
      const cy = dy > 0 ? yOp + d : (dy < 0 ? yOp - calloutH - d : yOp - calloutH / 2);
      candidates.push(clampRect(cx, cy));
    });
  });

  const gridCols = 17;
  const gridRows = 13;
  for (let gx = 0; gx <= gridCols; gx++) {
    const cx = minCx + (maxCx - minCx) * (gx / gridCols);
    for (let gy = 0; gy <= gridRows; gy++) {
      const cy = minCy + (maxCy - minCy) * (gy / gridRows);
      candidates.push({ x: cx, y: cy, w: calloutW, h: calloutH });
    }
  }

  const opHaloHalf = expanded ? 15 : 11;
  const opHaloRect = {
    x: xOp - opHaloHalf,
    y: yOp - opHaloHalf,
    w: opHaloHalf * 2,
    h: opHaloHalf * 2
  };
  const expandBtnZone = expanded ? null : { x: W - 40, y: 0, w: 40, h: 38 };
  const dropLines = [
    [xOp, yOp, xOp, pBottom],
    [xOp, yOp, pLeft, yOp]
  ];

  let bestRect = candidates[0];
  let bestScore = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const rect = candidates[i];
    const anchor = tccClosestRectPoint(rect, xOp, yOp);
    const dist = Math.hypot(anchor.x - xOp, anchor.y - yOp);

    let score = 0;
    score += tccPolylineHitsRect(mainCurvePts, rect, expanded ? 9 : 6) * 100000;
    if (dashedCurvePts.length > 1) {
      score += tccPolylineHitsRect(dashedCurvePts, rect, expanded ? 7 : 5) * 60000;
    }
    if (tccRectsOverlap(rect, opHaloRect, 2)) {
      score += 100000;
    }
    if (expandBtnZone && tccRectsOverlap(rect, expandBtnZone, 2)) {
      score += 100000;
    }

    for (let d = 0; d < dropLines.length; d++) {
      const dl = dropLines[d];
      if (tccSegmentIntersectsRect(dl[0], dl[1], dl[2], dl[3], rect, 3)) {
        score += 4000;
      }
    }
    for (let t = 0; t < thresholdSegments.length; t++) {
      const ts = thresholdSegments[t];
      if (tccSegmentIntersectsRect(ts[0], ts[1], ts[2], ts[3], rect, 3)) {
        score += 2500;
      }
    }

    if (dist > opHaloHalf + 2) {
      const ux = (anchor.x - xOp) / dist;
      const uy = (anchor.y - yOp) / dist;
      const endX = xOp + ux * opHaloHalf;
      const endY = yOp + uy * opHaloHalf;
      for (let k = 0; k < mainCurvePts.length - 1; k++) {
        if (tccSegmentsIntersect(anchor.x, anchor.y, endX, endY, mainCurvePts[k][0], mainCurvePts[k][1], mainCurvePts[k + 1][0], mainCurvePts[k + 1][1])) {
          score += 1500;
          break;
        }
      }
    }

    const minDistMain = tccRectMinDistToPolyline(rect, mainCurvePts);
    score += dist * (expanded ? 1.2 : 2.0);
    score -= Math.min(expanded ? 28 : 16, minDistMain) * 1.5;

    if (score < bestScore) {
      bestScore = score;
      bestRect = rect;
    }
  }

  const bestAnchor = tccClosestRectPoint(bestRect, xOp, yOp);
  const bestDist = Math.hypot(bestAnchor.x - xOp, bestAnchor.y - yOp);
  const ringR = expanded ? 9.5 : 7.5;
  let leaderSvg = '';
  if (bestDist > (expanded ? 12 : 9)) {
    const endX = xOp + ((bestAnchor.x - xOp) / bestDist) * ringR;
    const endY = yOp + ((bestAnchor.y - yOp) / bestDist) * ringR;
    leaderSvg = `
      <line x1="${bestAnchor.x.toFixed(1)}" y1="${bestAnchor.y.toFixed(1)}" x2="${endX.toFixed(1)}" y2="${endY.toFixed(1)}" stroke="#ef4444" stroke-width="${expanded ? 1.4 : 1.0}" stroke-dasharray="2,2" opacity="0.85"/>
      <circle cx="${bestAnchor.x.toFixed(1)}" cy="${bestAnchor.y.toFixed(1)}" r="${expanded ? 2.5 : 1.8}" fill="#ef4444"/>
    `;
  }

  const axisTitleX = (pLeft + pRight) / 2;
  const axisTitleX_Y = H - Math.round((expanded ? 11 : 7) * (0.85 + 0.15 * svgFontScale));
  const axisTitleY_Y = (pTop + pBottom) / 2;

  const baseTccStroke = expanded ? 3.0 : 2.3;
  if (options && options.metaOut) {
    options.metaOut.pLeft = pLeft;
    options.metaOut.pRight = pRight;
    options.metaOut.pTop = pTop;
    options.metaOut.pBottom = pBottom;
    options.metaOut.isGround = isGround;
    options.metaOut.expanded = expanded;
    options.metaOut.series = [{
      idx: 0,
      name: relayId,
      color: '#0284c7',
      isPrimary: true,
      baseWidth: baseTccStroke,
      elem,
      pts: hoverPts
    }];
  }

  return `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" style="font-family: inherit;">
      <!-- Grade de Fundo e Ticks -->
      ${gridSvg}

      <!-- Eixos Cartesianos Principais -->
      <line x1="${pLeft}" y1="${pTop}" x2="${pLeft}" y2="${pBottom}" stroke="var(--border-medium)" stroke-width="${expanded ? 1.5 : 1.2}"/>
      <line x1="${pLeft}" y1="${pBottom}" x2="${pRight}" y2="${pBottom}" stroke="var(--border-medium)" stroke-width="${expanded ? 1.5 : 1.2}"/>

      <!-- Títulos dos Eixos -->
      <text x="${axisTitleX.toFixed(1)}" y="${axisTitleX_Y}" fill="var(--text-secondary)" font-size="${axisTitleFont}px" text-anchor="middle" font-weight="400">${isEn() ? 'Fault Current (A)' : 'Corrente de Falta (A)'}</text>
      <text x="${axisTitleY_X}" y="${axisTitleY_Y.toFixed(1)}" fill="var(--text-secondary)" font-size="${axisTitleFont}px" text-anchor="middle" font-weight="400" transform="rotate(-90 ${axisTitleY_X} ${axisTitleY_Y.toFixed(1)})">${isEn() ? 'Time (s)' : 'Tempo (s)'}</text>

      <!-- Marcadores de Limiar (Ip e 50/50N) -->
      ${thresholdsSvg}

      <!-- Continuação Tracejada 51 Temporizada -->
      ${dDashed51 ? `<path class="tcc-series-ext" data-series-idx="0" d="${dDashed51}" fill="none" stroke="var(--border-focus)" stroke-width="${expanded ? 1.6 : 1.2}" stroke-dasharray="${expanded ? '5,4' : '3,3'}" opacity="0.55"/>` : ''}

      <!-- Curva Parametrizada de Atuação -->
      <path class="tcc-series-path" data-series-idx="0" d="${dCurve}" fill="none" stroke="var(--border-focus)" stroke-width="${baseTccStroke}" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Linhas de Projeção (Drop-Lines) para os Eixos -->
      <line x1="${xOp.toFixed(1)}" y1="${yOp.toFixed(1)}" x2="${xOp.toFixed(1)}" y2="${pBottom}" stroke="#ef4444" stroke-width="${expanded ? 1.5 : 1.2}" stroke-dasharray="${expanded ? '4,3' : '3,2'}"/>
      <line x1="${xOp.toFixed(1)}" y1="${yOp.toFixed(1)}" x2="${pLeft}" y2="${yOp.toFixed(1)}" stroke="#ef4444" stroke-width="${expanded ? 1.5 : 1.2}" stroke-dasharray="${expanded ? '4,3' : '3,2'}"/>

      <!-- Badges de Projeção nos Eixos com os Valores Exatos -->
      <rect x="${badgeX.toFixed(1)}" y="${badgeXTop}" width="${badgeXW}" height="${badgeXH}" rx="2.5" fill="#ef4444" opacity="0.92"/>
      <text x="${(badgeX + badgeXW / 2).toFixed(1)}" y="${(badgeXTop + badgeXH * 0.74).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${badgeFontSize}px" font-weight="500">${formattedCurrent}</text>

      <rect x="${badgeYLeft.toFixed(1)}" y="${badgeY.toFixed(1)}" width="${badgeYW}" height="${badgeYH}" rx="2.5" fill="#ef4444" opacity="0.92"/>
      <text x="${(badgeYLeft + badgeYW / 2).toFixed(1)}" y="${(badgeY + badgeYH * 0.74).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${badgeFontSize}px" font-weight="500">${yBadgeText}</text>

      <!-- Linha-guia do Balão até o Ponto de Atuação -->
      ${leaderSvg}

      <!-- Ponto de Atuação Destacado na Curva com Pulso -->
      <circle cx="${xOp.toFixed(1)}" cy="${yOp.toFixed(1)}" r="${ringR}" fill="rgba(239, 68, 68, 0.25)" stroke="#ef4444" stroke-width="${expanded ? 1.5 : 1.2}">
        <animate attributeName="r" values="${expanded ? '8.5;12;8.5' : '6.5;9.5;6.5'}" dur="2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.85;0.35;0.85" dur="2s" repeatCount="indefinite"/>
      </circle>
      <circle cx="${xOp.toFixed(1)}" cy="${yOp.toFixed(1)}" r="${expanded ? 4.5 : 3.5}" fill="#dc2626" stroke="#ffffff" stroke-width="${expanded ? 1.8 : 1.5}"/>

      <!-- Balão com os Dados da Operação -->
      <rect x="${bestRect.x.toFixed(1)}" y="${bestRect.y.toFixed(1)}" width="${bestRect.w}" height="${bestRect.h}" rx="${expanded ? 5 : 4}" fill="var(--bg-card)" stroke="#ef4444" stroke-width="${expanded ? 1.3 : 1}" opacity="0.97"/>
      <text x="${(bestRect.x + bestRect.w / 2).toFixed(1)}" y="${(bestRect.y + bestRect.h * 0.41).toFixed(1)}" text-anchor="middle" fill="#ef4444" font-size="${calloutFontSize}px" font-weight="600">${calloutLine1}</text>
      <text x="${(bestRect.x + bestRect.w / 2).toFixed(1)}" y="${(bestRect.y + bestRect.h * 0.77).toFixed(1)}" text-anchor="middle" fill="var(--text-primary)" font-size="${calloutFontSize}px" font-weight="400">${calloutLine2}</text>

      ${buildChartHoverSvgShell(pLeft, pTop, pRight, pBottom)}
    </svg>
  `;
}

function renderTccExpandedModalContent() {
  if (!lastTccRenderParams) return;
  const { segKey, activeCurrent, isGround, faultType } = lastTccRenderParams;
  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) return;

  const relayId = resolveDisplayRelayId(segKey, activeCurrent, isGround);
  const relay = RELAYS_DATA[relayId] || RELAYS_DATA['21I7'];
  const elem = isGround ? relay.ground : relay.phase;
  const td = elem.dial;
  const isNI = elem.curve === 'NI';
  const hasInst = relay.shots && relay.shots[0] === 'I' && elem.inst > 0;
  const shot1 = calculateRelayShotTime(relayId, activeCurrent, isGround, (relay.shots && relay.shots[0]) || 'I');

  const en = typeof isEn === 'function' && isEn();
  const formattedCurrent = faultType === 'FTm'
    ? `${fmtNum(activeCurrent, 1)} A`
    : `${fmtInt(activeCurrent)} A`;
  const feederDisplay = en ? String(seg.feederEn || seg.feeder).replace(/^Alimentador\b/, 'Feeder') : seg.feeder;

  const subtitleEl = document.getElementById('tccModalSubtitle');
  if (subtitleEl) {
    subtitleEl.textContent = seg.isBus
      ? (en
        ? `${seg.labelEn || seg.feederEn} · Fault ${faultType} · Operating: ${relay.label || relayId}`
        : `${seg.labelPt || seg.feeder} · Falta ${faultType} · Atuante: ${relay.label || relayId}`)
      : (en
        ? `Section ${seg.id} (${feederDisplay}) · Fault ${faultType} · Operating: ${relayId}`
        : `Trecho ${seg.id} (${seg.feeder}) · Falta ${faultType} · Atuante: ${relayId}`);
  }

  const badgesEl = document.getElementById('tccModalBadges');
  if (badgesEl) {
    badgesEl.innerHTML = `
      <span class="tcc-badge">SEL 751 (${relay.label || relayId})</span>
      <span class="tcc-badge">${en ? (isNI ? 'IEC SI' : 'IEC VI') : (isNI ? 'IEC NI' : 'IEC MI')} (TD = ${fmtNum(td, 2)})</span>
      <span class="tcc-badge">${isGround ? (en ? 'Ground (50N/51N)' : 'Neutro (50N/51N)') : (en ? 'Phase (50/51)' : 'Fase (50/51)')}</span>
    `;
  }

  const svgContainer = document.getElementById('tccExpandedSvgContainer');
  if (svgContainer) {
    const hoverMeta = {};
    const svgHtml = buildRelayTccSvg(lastTccRenderParams, { expanded: true, metaOut: hoverMeta });
    if (svgHtml) {
      svgContainer.innerHTML = svgHtml;
      initChartHoverInteraction(svgContainer, hoverMeta);
    }
  }

  const legendEl = document.getElementById('tccExpandedLegend');
  if (legendEl) {
    legendEl.innerHTML = `
      <div class="tcc-modal-legend-items">
        <span class="tcc-legend-item">
          <span class="tcc-legend-line" style="border-top-color: var(--border-focus);"></span>
          ${en ? 'Active curve (51/50)' : 'Curva ativa (51/50)'}
        </span>
        ${hasInst ? `
        <span class="tcc-legend-item">
          <span class="tcc-legend-line" style="border-top-color: #8b5cf6; border-top-style: dashed;"></span>
          ${isGround ? '50N' : '50'} = ${Math.round(elem.inst)} A
        </span>` : ''}
        <span class="tcc-legend-item">
          <span class="tcc-legend-line" style="border-top-color: #d97706; border-top-style: dashed;"></span>
          Ip = ${elem.pickup} A
        </span>
        <span class="tcc-legend-item">
          <span class="tcc-legend-dot" style="background: #dc2626; border: 2px solid rgba(239, 68, 68, 0.35);"></span>
          ${en ? 'Fault point' : 'Ponto da falta'}
        </span>
      </div>
      <span class="tcc-modal-hover-tip">${en ? 'Hover curve to inspect I & t' : 'Passe o mouse sobre a curva para ler I e t'}</span>
    `;
  }

  const summaryGridEl = document.getElementById('tccExpandedSummary');
  if (summaryGridEl) {
    const devWord = en ? 'curve' : 'curva';
    const brkWord = en ? 'brk.' : 'disj.';
    summaryGridEl.innerHTML = `
      <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Element:' : 'Elemento:'}</span> <span class="tcc-modal-summary-val">${shot1.element}</span></span>
      <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Fault Current:' : 'Corrente:'}</span> <span class="tcc-modal-summary-val">${formattedCurrent} (M = ${fmtNum(shot1.multiple, 2)}×)</span></span>
      <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Total Time:' : 'Tempo Total:'}</span> <span class="tcc-modal-summary-val">${fmtNum(shot1.totalTimeMs, 1)} ms (${fmtNum(shot1.curveTimeMs, 1)} ${devWord} + 63 ${brkWord})</span></span>
    `;
  }
}

let expandedChartModalMode = 'tcc'; // 'tcc' | 'coordinogram'

function openTccExpandedModal() {
  const modal = document.getElementById('tccExpandedModal');
  if (!modal || !lastTccRenderParams) return;
  expandedChartModalMode = 'tcc';
  const titleEl = document.getElementById('tccModalTitle');
  if (titleEl) titleEl.textContent = isEn() ? 'Relay Parameterized Curve (TCC)' : 'Curva Parametrizada do Relé (TCC)';
  renderTccExpandedModalContent();
  modal.classList.add('open');
  const closeBtn = document.getElementById('btnCloseTccModal');
  if (closeBtn) closeBtn.focus();
}

function closeTccExpandedModal() {
  const modal = document.getElementById('tccExpandedModal');
  if (!modal || !modal.classList.contains('open')) return;
  modal.classList.remove('open');
  const targetBtnId = expandedChartModalMode === 'coordinogram' ? 'btnExpandCoordChart' : 'btnExpandTccChart';
  const expandBtn = document.getElementById(targetBtnId);
  if (expandBtn) expandBtn.focus();
}

function renderRelayTccCurve(segKey, activeCurrent, isGround, faultType) {
  const container = document.getElementById('tccSvgContainer');
  const summaryEl = document.getElementById('tccPointSummary');
  if (!container || !summaryEl) return;

  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) return;

  lastTccRenderParams = { segKey, activeCurrent, isGround, faultType };

  const en = typeof isEn === 'function' && isEn();
  const relayId = resolveDisplayRelayId(segKey, activeCurrent, isGround);
  const relay = RELAYS_DATA[relayId] || RELAYS_DATA['21I7'];
  const elem = isGround ? relay.ground : relay.phase;
  const td = elem.dial;
  const isNI = elem.curve === 'NI';

  // Atualiza Badges Superiores
  const relayBadge = document.getElementById('tccRelayBadge');
  const curveBadge = document.getElementById('tccCurveBadge');
  const elemBadge = document.getElementById('tccElemBadge');
  if (relayBadge) relayBadge.textContent = `${(relayId.startsWith('21') || relayId.startsWith('01')) ? 'IED SEL 751' : (en ? 'Recloser' : 'Religador')} (${relay.label || relayId})`;
  if (curveBadge) curveBadge.textContent = `${en ? (isNI ? 'IEC Standard Inverse' : 'IEC Very Inverse') : (isNI ? 'IEC Normalmente Inversa' : 'IEC Muito Inversa')} (TD = ${fmtNum(td, 2)})`;
  if (elemBadge) elemBadge.textContent = isGround ? (en ? 'Ground Protection (50N/51N)' : 'Proteção Neutro (50N/51N)') : (en ? 'Phase Protection (50/51)' : 'Proteção Fase (50/51)');

  const shot1 = calculateRelayShotTime(relayId, activeCurrent, isGround, relay.shots[0] || 'I');

  const hoverMeta = {};
  const svgHtml = buildRelayTccSvg(lastTccRenderParams, { expanded: false, metaOut: hoverMeta });
  if (svgHtml) {
    container.innerHTML = svgHtml;
    initChartHoverInteraction(container, hoverMeta);
  }

  const devWord = en ? 'curve' : 'curva';
  const brkWord = en ? 'brk.' : 'disj.';
  summaryEl.innerHTML = `
    <div class="tcc-summary-item">
      <span class="tcc-summary-label">${shot1.element} · ${en ? 'Total Time:' : 'Tempo Total:'}</span>
      <span class="tcc-summary-val">${fmtNum(shot1.totalTimeMs, 1)} ms (${fmtNum(shot1.curveTimeMs, 1)} ms ${devWord} + 63 ms ${brkWord})</span>
    </div>
  `;

  const modal = document.getElementById('tccExpandedModal');
  if (modal && modal.classList.contains('open')) {
    renderTccExpandedModalContent();
  }
}

let activeGeoStructureType = 'n1';

function switchGeoStructure(segKey, type) {
  renderSegmentGeometry(segKey, type);
}

function getBusbarGeometrySvg(seg) {
  const gs = getGeoSvgFontScale();
  const fPhase = Math.min(9.5, 7 * gs).toFixed(1);
  const fDim = (7.5 * gs).toFixed(1);
  const fGround = (7 * gs).toFixed(1);
  const boxW = Math.min(182, Math.round(146 + (gs - 1) * 90));
  const boxX = 350 - boxW;
  const boxCenterX = boxX + boxW / 2;
  const rowH = Math.round(9.5 * (0.85 + 0.15 * gs));
  const boxH = Math.max(29, rowH * 3 + 2);
  const boxY = 197 - boxH;
  const yR1 = boxY + Math.round(rowH * 0.78);
  const yR2 = boxY + rowH + Math.round(rowH * 0.78);
  const yR3 = boxY + rowH * 2 + Math.round(rowH * 0.78);
  const subLabel = (seg && seg.normalSource) ? `SE ${seg.normalSource}` : 'SE AQZ';

  const drawPostInsulator = (cx) => `
    <rect x="${cx - 9}" y="94" width="18" height="4" fill="#64748b" stroke="#1e293b" stroke-width="0.9"/>
    <path d="M ${cx - 7} 94 L ${cx + 7} 94 L ${cx + 5} 86 L ${cx - 5} 86 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
    <path d="M ${cx - 8} 86 L ${cx + 8} 86 L ${cx + 5} 79 L ${cx - 5} 79 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
    <path d="M ${cx - 8} 79 L ${cx + 8} 79 L ${cx + 5} 72 L ${cx - 5} 72 Z" fill="#9a3412" stroke="#291508" stroke-width="0.9"/>
    <rect x="${cx - 6}" y="68" width="12" height="4" fill="#64748b" stroke="#1e293b" stroke-width="0.8"/>
  `;

  return `
    <svg viewBox="0 0 360 205" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <defs>
        <marker id="cadArrowBus" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#1e293b"/>
        </marker>
      </defs>
      <rect width="100%" height="100%" fill="#ffffff"/>
      <rect x="5" y="5" width="350" height="195" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="7.5" y="7.5" width="345" height="190" fill="none" stroke="#cbd5e1" stroke-width="0.6"/>

      <!-- Piso da Subestação / Base de Concreto -->
      <line x1="15" y1="195" x2="345" y2="195" stroke="#475569" stroke-width="1.2"/>
      <text x="18" y="191" text-anchor="start" fill="#64748b" font-size="${fGround}px" font-weight="400">PÁTIO 13,8 kV (${subLabel})</text>

      <!-- Pilares de Concreto do Pórtico de Barramento -->
      <rect x="55" y="108" width="14" height="87" fill="#d1d5db" stroke="#334155" stroke-width="1.1"/>
      <rect x="275" y="108" width="14" height="87" fill="#d1d5db" stroke="#334155" stroke-width="1.1"/>
      <!-- Viga Metálica Galvanizada de Suporte dos Isoladores Pedestal -->
      <rect x="48" y="98" width="248" height="11" rx="1" fill="#64748b" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="50" y1="100" x2="294" y2="100" stroke="#94a3b8" stroke-width="0.8"/>

      ${drawPostInsulator(90)}
      ${drawPostInsulator(172)}
      ${drawPostInsulator(254)}

      <!-- Barras Rígidas Tubulares 13,8 kV -->
      <circle cx="90" cy="60" r="8.5" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/>
      <circle cx="90" cy="60" r="5" fill="#e2e8f0" stroke="#475569" stroke-width="0.8"/>
      <text x="90" y="62.5" text-anchor="middle" fill="#0f172a" font-size="${fPhase}px" font-weight="600">A</text>

      <circle cx="172" cy="60" r="8.5" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
      <circle cx="172" cy="60" r="5" fill="#e2e8f0" stroke="#475569" stroke-width="0.8"/>
      <text x="172" y="62.5" text-anchor="middle" fill="#0f172a" font-size="${fPhase}px" font-weight="600">B</text>

      <circle cx="254" cy="60" r="8.5" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
      <circle cx="254" cy="60" r="5" fill="#e2e8f0" stroke="#475569" stroke-width="0.8"/>
      <text x="254" y="62.5" text-anchor="middle" fill="#0f172a" font-size="${fPhase}px" font-weight="600">C</text>

      <!-- Cotas Típicas entre Fases da Barra 13,8 kV -->
      <line x1="90" y1="50" x2="90" y2="26" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="172" y1="50" x2="172" y2="26" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="254" y1="50" x2="254" y2="26" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="93" y1="30" x2="169" y2="30" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowBus)" marker-end="url(#cadArrowBus)"/>
      <rect x="111" y="22" width="40" height="14" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="131" y="32" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">0,80 m</text>
      <line x1="175" y1="30" x2="251" y2="30" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowBus)" marker-end="url(#cadArrowBus)"/>
      <rect x="193" y="22" width="40" height="14" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="213" y="32" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">0,80 m</text>

      <!-- Carimbo CAD -->
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="#f8fafc" stroke="#475569" stroke-width="0.9"/>
      <line x1="${boxX}" y1="${boxY + rowH}" x2="350" y2="${boxY + rowH}" stroke="#cbd5e1" stroke-width="0.6"/>
      <line x1="${boxX}" y1="${boxY + rowH * 2}" x2="350" y2="${boxY + rowH * 2}" stroke="#cbd5e1" stroke-width="0.6"/>
      <text x="${boxCenterX.toFixed(1)}" y="${yR1}" text-anchor="middle" fill="#1e293b" font-size="${(6.2 * gs).toFixed(1)}px" font-weight="500">BARRAMENTO 13,8 kV (${subLabel})</text>
      <text x="${boxCenterX.toFixed(1)}" y="${yR2}" text-anchor="middle" fill="#334155" font-size="${(5.8 * gs).toFixed(1)}px" font-weight="400">ISOLADORES PEDESTAL MARRONS</text>
      <text x="${boxCenterX.toFixed(1)}" y="${yR3}" text-anchor="middle" fill="#0284c7" font-size="${(6.3 * gs).toFixed(1)}px" font-weight="600">NÓ DE BARRA (Z_linha = 0)</text>
    </svg>
  `;
}

function renderSegmentGeometry(segKey, forcedType = null) {
  const container = document.getElementById('geoSvgContainer');
  const pillsContainer = document.getElementById('geoPillsContainer');
  if (!container || !pillsContainer) return;

  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) return;

  if (seg.isBus) {
    pillsContainer.style.display = 'none';
    pillsContainer.innerHTML = '';
    container.innerHTML = getBusbarGeometrySvg(seg);
    return;
  }

  const en = typeof isEn === 'function' && isEn();
  const cableLower = (seg.cable || '').toLowerCase();
  const hasSpacer = cableLower.includes('spacer') || segKey === 'T4' || segKey === 'T11' || segKey === 'T16';
  const hasBare = cableLower.includes('caa') || cableLower.includes('cobre') || segKey === 'T4' || segKey === 'T11' || segKey === 'T16' || !hasSpacer;
  const isMixed = hasSpacer && hasBare;

  if (forcedType) {
    activeGeoStructureType = forcedType;
  } else if (hasSpacer && !hasBare) {
    activeGeoStructureType = 'spacer';
  } else if (!hasSpacer) {
    activeGeoStructureType = 'n1';
  } else {
    activeGeoStructureType = (segKey === 'T11') ? 'spacer' : 'n1';
  }

  // Botões de alternância exibidos somente em trechos mistos (CAD já contém estrutura e DMG)
  if (isMixed) {
    pillsContainer.style.display = 'flex';
    pillsContainer.innerHTML = `
      <button type="button" class="geo-tab-btn ${activeGeoStructureType === 'n1' ? 'active' : ''}" onclick="switchGeoStructure('${segKey}', 'n1')">${en ? 'N1 Crossarm (Bare)' : 'Cruzeta N1 (Cabos Nus)'}</button>
      <button type="button" class="geo-tab-btn ${activeGeoStructureType === 'spacer' ? 'active' : ''}" onclick="switchGeoStructure('${segKey}', 'spacer')">${en ? 'Spacer Cable' : 'Rede Compacta (Spacer)'}</button>
    `;
  } else {
    pillsContainer.style.display = 'none';
    pillsContainer.innerHTML = '';
  }

  container.innerHTML = activeGeoStructureType === 'spacer'
    ? getSpacerCableSvg(seg)
    : getCruzetaN1Svg(seg);
}

function getCruzetaN1Svg(seg) {
  const gs = getGeoSvgFontScale();
  const fGround = (7 * gs).toFixed(1);
  const fPhase = Math.min(9.5, 7 * gs).toFixed(1);
  const fDim = (7.5 * gs).toFixed(1);
  const dimH = Math.ceil(7.5 * gs + 6);
  const dimYOff = Math.round(dimH / 2);
  const w120 = Math.max(46, Math.ceil(6 * 7.5 * gs * 0.62 + 10));
  const w060 = Math.max(38, Math.ceil(6 * 7.5 * gs * 0.62 + 10));
  const w180 = Math.max(58, Math.ceil(12 * 7.5 * gs * 0.58 + 10));

  const boxW = Math.min(176, Math.round(142 + (gs - 1) * 90));
  const boxX = 350 - boxW;
  const boxCenterX = boxX + boxW / 2;
  const rowH = Math.round(9.5 * (0.85 + 0.15 * gs));
  const boxH = rowH * 3 + 3;
  const boxY = 196 - boxH;
  const fStamp1 = Math.min(7.9, 6.0 * gs).toFixed(1);
  const fStamp2 = Math.min(7.5, 5.7 * gs).toFixed(1);
  const fStamp3 = Math.min(8.2, 6.3 * gs).toFixed(1);

  return `
    <svg viewBox="0 0 360 205" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <defs>
        <marker id="cadArrowN1" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#1e293b"/>
        </marker>
      </defs>

      <!-- Fundo 100% Branco Estilo Folha de Desenho CAD -->
      <rect width="100%" height="100%" fill="#ffffff"/>

      <!-- Moldura Técnica de Prancha CAD -->
      <rect x="5" y="5" width="350" height="195" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="7.5" y="7.5" width="345" height="190" fill="none" stroke="#cbd5e1" stroke-width="0.6"/>

      <!-- Linha de Nível do Solo com Hachuras -->
      <line x1="15" y1="195" x2="345" y2="195" stroke="#475569" stroke-width="1.2"/>
      <line x1="22" y1="195" x2="18" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="32" y1="195" x2="28" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="42" y1="195" x2="38" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="52" y1="195" x2="48" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="62" y1="195" x2="58" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <text x="16" y="191" text-anchor="start" fill="#334155" font-size="${fGround}px" font-weight="500">${isEn() ? 'GROUND LEVEL (H = 9 to 11 m)' : 'NÍVEL DO SOLO (H = 9 a 11 m)'}</text>

      <!-- ======================================================================
           POSTE DE CONCRETO ARMADO DUPLO T (TEXTURA REALÍSTICA VETORIAL CAD)
           ====================================================================== -->
      <!-- Topo do Poste (Estende-se acima da cruzeta) -->
      <polygon points="153,65 155,62 165,62 167,65 167,80 153,80" fill="#d1d5db" stroke="#334155" stroke-width="1.2"/>
      <polygon points="153,65 155,62 165,62 167,65" fill="#e5e7eb"/>
      <!-- Furo Passante no Topo do Poste Acima da Cruzeta -->
      <circle cx="160" cy="71" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>

      <!-- Fuste Inferior do Poste de Concreto com Perfil Duplo T -->
      <polygon points="153,98 167,98 170,195 150,195" fill="#d1d5db" stroke="#334155" stroke-width="1.2"/>
      <!-- Rebaixo Central Estrutural (Alma do Poste DT) -->
      <polygon points="155,100 165,100 167,193 153,193" fill="#b0b7c3" stroke="#64748b" stroke-width="0.6"/>

      <!-- Juntas de Concretagem das Fôrmas Metálicas -->
      <line x1="152" y1="124" x2="168" y2="124" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="152" y1="124.6" x2="168" y2="124.6" stroke="#f1f5f9" stroke-width="0.5"/>
      <line x1="151.5" y1="145" x2="168.5" y2="145" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="151.5" y1="145.6" x2="168.5" y2="145.6" stroke="#f1f5f9" stroke-width="0.5"/>
      <line x1="151" y1="168" x2="169" y2="168" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="151" y1="168.6" x2="169" y2="168.6" stroke="#f1f5f9" stroke-width="0.5"/>

      <!-- Textura Vetorial de Porosidade e Agregados Minerais do Concreto -->
      <circle cx="156" cy="112" r="0.6" fill="#64748b"/>
      <circle cx="163" cy="115" r="0.5" fill="#ffffff"/>
      <circle cx="157" cy="127" r="0.7" fill="#64748b"/>
      <circle cx="163" cy="136" r="0.6" fill="#cbd5e1"/>
      <circle cx="157" cy="153" r="0.6" fill="#64748b"/>
      <circle cx="164" cy="159" r="0.5" fill="#ffffff"/>
      <circle cx="156" cy="171" r="0.7" fill="#64748b"/>
      <circle cx="163" cy="179" r="0.5" fill="#cbd5e1"/>
      <circle cx="158" cy="191" r="0.6" fill="#64748b"/>
      <circle cx="160" cy="75" r="0.5" fill="#64748b"/>

      <!-- Furos Circulares Passantes Padronizados no Eixo Central do Poste (x = 160) -->
      <circle cx="160" cy="118" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="160" cy="132" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="160" cy="146" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="160" cy="160" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="160" cy="174" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="160" cy="188" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>

      <!-- Símbolo de Ruptura / Interrupção Técnica CAD no Poste -->
      <path d="M 158 181 L 162 184 L 158 187 L 162 190" fill="none" stroke="#334155" stroke-width="1"/>

      <!-- Arruela Losangular / Quadrada Curva 2 (Abaixo da Cruzeta no Poste) -->
      <polygon points="160,100 165,105 160,110 155,105" fill="#cbd5e1" stroke="#0f172a" stroke-width="1"/>
      <polygon points="160,101.5 163.5,105 160,108.5 156.5,105" fill="#94a3b8" stroke="#0f172a" stroke-width="0.6"/>
      <circle cx="160" cy="105" r="2" fill="#475569" stroke="#0f172a" stroke-width="0.8"/>

      <!-- ======================================================================
           CRUZETA NORMAL N1 DE CONCRETO ARMADO (2,40 m COM TEXTURA VETORIAL)
           ====================================================================== -->
      <!-- Corpo da Cruzeta com Textura de Concreto Armado e Perfil Afunilado -->
      <polygon points="45,80 275,80 275,93 160,98 45,93" fill="#d5dae2" stroke="#1e293b" stroke-width="1.3" stroke-linejoin="round"/>
      <!-- Friso e Chanfro Superior de Concreto -->
      <line x1="46" y1="81" x2="274" y2="81" stroke="#f8fafc" stroke-width="0.8"/>
      <line x1="48" y1="83" x2="272" y2="83" stroke="#cbd5e1" stroke-width="0.6"/>
      <line x1="46" y1="92.5" x2="160" y2="97.5" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="160" y1="97.5" x2="274" y2="92.5" stroke="#94a3b8" stroke-width="0.8"/>

      <!-- Textura Vetorial de Porosidade na Cruzeta -->
      <circle cx="88" cy="85" r="0.5" fill="#64748b"/>
      <circle cx="98" cy="88" r="0.6" fill="#cbd5e1"/>
      <circle cx="138" cy="86" r="0.5" fill="#64748b"/>
      <circle cx="146" cy="90" r="0.5" fill="#ffffff"/>
      <circle cx="178" cy="89" r="0.6" fill="#64748b"/>
      <circle cx="228" cy="86" r="0.5" fill="#cbd5e1"/>
      <circle cx="252" cy="88" r="0.6" fill="#64748b"/>

      <!-- Furações Padronizadas e Reforços na Cruzeta (Conforme Imagem Técnica) -->
      <circle cx="52" cy="86.5" r="1.6" fill="#ffffff" stroke="#334155" stroke-width="0.7"/>
      <circle cx="72" cy="86.5" r="1.6" fill="#ffffff" stroke="#334155" stroke-width="0.7"/>

      <!-- Zona de Fixação / Chapa de Reforço Esquerda (Linhas Pontilhadas) -->
      <line x1="113" y1="80" x2="113" y2="95.5" stroke="#94a3b8" stroke-width="0.8" stroke-dasharray="2,1.5"/>
      <circle cx="118" cy="88" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <line x1="123" y1="80" x2="123" y2="96" stroke="#94a3b8" stroke-width="0.8" stroke-dasharray="2,1.5"/>

      <!-- Arruela Losangular / Quadrada Curva 1 (No Centro da Cruzeta / Parafuso Principal) -->
      <polygon points="160,82 165,87 160,92 155,87" fill="#cbd5e1" stroke="#0f172a" stroke-width="1"/>
      <polygon points="160,83.5 163.5,87 160,90.5 156.5,87" fill="#94a3b8" stroke="#0f172a" stroke-width="0.6"/>
      <circle cx="160" cy="87" r="2.2" fill="#475569" stroke="#0f172a" stroke-width="0.8"/>

      <!-- Furo intermediário direito -->
      <circle cx="196" cy="87.5" r="1.6" fill="#ffffff" stroke="#334155" stroke-width="0.7"/>

      <!-- Zona de Fixação / Chapa de Reforço Direita (Linhas Pontilhadas) -->
      <line x1="208" y1="80" x2="208" y2="95.5" stroke="#94a3b8" stroke-width="0.8" stroke-dasharray="2,1.5"/>
      <circle cx="213" cy="87.5" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <line x1="218" y1="80" x2="218" y2="95" stroke="#94a3b8" stroke-width="0.8" stroke-dasharray="2,1.5"/>

      <!-- Furo extremo direito -->
      <circle cx="260" cy="86.5" r="1.6" fill="#ffffff" stroke="#334155" stroke-width="0.7"/>

      <!-- ======================================================================
           ISOLADORES DE PINO 15 kV EM PORCELANA VITRIFICADA MARROM (REALÍSTICOS)
           ====================================================================== -->

      <!-- ISOLADOR 1 / FASE A (Extremo Esquerdo, x = 60) -->
      <rect x="58.5" y="80" width="3" height="19" fill="#94a3b8" stroke="#334155" stroke-width="0.7"/>
      <polygon points="58.5,99 60,102 61.5,99" fill="#94a3b8" stroke="#334155" stroke-width="0.6"/>
      <rect x="57" y="93.5" width="6" height="3" fill="#64748b" stroke="#1e293b" stroke-width="0.7"/>
      <!-- Corpo de Porcelana Marrom com Saias Convectivas e Brilho Cerâmico -->
      <path d="M 52 80 L 68 80 L 66 74 L 54 74 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
      <path d="M 55 79 L 65 79 L 64 75 L 56 75 Z" fill="#854d0e"/>
      <path d="M 53 74 L 67 74 L 65 68 L 55 68 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
      <line x1="56" y1="70" x2="64" y2="70" stroke="#b45309" stroke-width="0.8"/>
      <!-- Saia Superior Cônica Ampla Marrom -->
      <path d="M 50 68 L 70 68 L 65 62 L 55 62 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
      <path d="M 53 66 L 67 66 L 64 63 L 56 63 Z" fill="#9a3412"/>
      <!-- Cabeça e Garganta de Amarração -->
      <path d="M 57 62 C 57 58 63 58 63 62 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
      <!-- Laço de Amarração Preformado -->
      <path d="M 54 60 Q 60 63 66 60" fill="none" stroke="#94a3b8" stroke-width="1.2"/>

      <!-- ISOLADOR 2 / FASE B (Intermediário Direito, x = 180) -->
      <rect x="178.5" y="80" width="3" height="20" fill="#94a3b8" stroke="#334155" stroke-width="0.7"/>
      <polygon points="178.5,100 180,103 181.5,100" fill="#94a3b8" stroke="#334155" stroke-width="0.6"/>
      <rect x="177" y="94.5" width="6" height="3" fill="#64748b" stroke="#1e293b" stroke-width="0.7"/>
      <!-- Corpo de Porcelana Marrom com Saias Convectivas e Brilho Cerâmico -->
      <path d="M 172 80 L 188 80 L 186 74 L 174 74 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
      <path d="M 175 79 L 185 79 L 184 75 L 176 75 Z" fill="#854d0e"/>
      <path d="M 173 74 L 187 74 L 185 68 L 175 68 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
      <line x1="176" y1="70" x2="184" y2="70" stroke="#b45309" stroke-width="0.8"/>
      <!-- Saia Superior Cônica Ampla Marrom -->
      <path d="M 170 68 L 190 68 L 185 62 L 175 62 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
      <path d="M 173 66 L 187 66 L 184 63 L 176 63 Z" fill="#9a3412"/>
      <!-- Cabeça e Garganta de Amarração -->
      <path d="M 177 62 C 177 58 183 58 183 62 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
      <!-- Laço de Amarração Preformado -->
      <path d="M 174 60 Q 180 63 186 60" fill="none" stroke="#94a3b8" stroke-width="1.2"/>

      <!-- ISOLADOR 3 / FASE C (Extremo Direito, x = 240) -->
      <rect x="238.5" y="80" width="3" height="19" fill="#94a3b8" stroke="#334155" stroke-width="0.7"/>
      <polygon points="238.5,99 240,102 241.5,99" fill="#94a3b8" stroke="#334155" stroke-width="0.6"/>
      <rect x="237" y="93.5" width="6" height="3" fill="#64748b" stroke="#1e293b" stroke-width="0.7"/>
      <!-- Corpo de Porcelana Marrom com Saias Convectivas e Brilho Cerâmico -->
      <path d="M 232 80 L 248 80 L 246 74 L 234 74 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
      <path d="M 235 79 L 245 79 L 244 75 L 236 75 Z" fill="#854d0e"/>
      <path d="M 233 74 L 247 74 L 245 68 L 235 68 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
      <line x1="236" y1="70" x2="244" y2="70" stroke="#b45309" stroke-width="0.8"/>
      <!-- Saia Superior Cônica Ampla Marrom -->
      <path d="M 230 68 L 250 68 L 245 62 L 235 62 Z" fill="#6b2f11" stroke="#291508" stroke-width="0.9"/>
      <path d="M 233 66 L 247 66 L 244 63 L 236 63 Z" fill="#9a3412"/>
      <!-- Cabeça e Garganta de Amarração -->
      <path d="M 237 62 C 237 58 243 58 243 62 Z" fill="#78350f" stroke="#291508" stroke-width="0.9"/>
      <!-- Laço de Amarração Preformado -->
      <path d="M 234 60 Q 240 63 246 60" fill="none" stroke="#94a3b8" stroke-width="1.2"/>

      <!-- ======================================================================
           CONDUTORES DE FASE NUS COM IDENTIFICAÇÃO E NÚCLEO DE ALUMÍNIO
           ====================================================================== -->
      <!-- Condutor Fase A (x = 60, y = 56) -->
      <circle cx="60" cy="56" r="7" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.4"/>
      <circle cx="60" cy="56" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="0.8"/>
      <text x="60" y="${(56 + parseFloat(fPhase) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fPhase}px" font-weight="600">A</text>

      <!-- Condutor Fase B (x = 180, y = 56) -->
      <circle cx="180" cy="56" r="7" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.4"/>
      <circle cx="180" cy="56" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="0.8"/>
      <text x="180" y="${(56 + parseFloat(fPhase) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fPhase}px" font-weight="600">B</text>

      <!-- Condutor Fase C (x = 240, y = 56) -->
      <circle cx="240" cy="56" r="7" fill="#16a34a" stroke="#14532d" stroke-width="1.4"/>
      <circle cx="240" cy="56" r="4.5" fill="#cbd5e1" stroke="#475569" stroke-width="0.8"/>
      <text x="240" y="${(56 + parseFloat(fPhase) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fPhase}px" font-weight="600">C</text>

      <!-- ======================================================================
           LINHAS DE CHAMADA E COTAS CAD DE ALTA PRECISÃO
           ====================================================================== -->
      <line x1="60" y1="48" x2="60" y2="16" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="180" y1="48" x2="180" y2="33" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="240" y1="48" x2="240" y2="16" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>

      <!-- Cota Dab = 1,20 m -->
      <line x1="63" y1="38" x2="177" y2="38" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowN1)" marker-end="url(#cadArrowN1)"/>
      <rect x="${123 - w120 / 2}" y="${38 - dimYOff}" width="${w120}" height="${dimH}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="123" y="${(38 + parseFloat(fDim) * 0.35).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">1,20 m</text>

      <!-- Cota Dbc = 0,60 m -->
      <line x1="183" y1="38" x2="237" y2="38" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowN1)" marker-end="url(#cadArrowN1)"/>
      <rect x="${212 - w060 / 2}" y="${38 - dimYOff}" width="${w060}" height="${dimH}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="212" y="${(38 + parseFloat(fDim) * 0.35).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">0,60 m</text>

      <!-- Cota Dac = 1,80 m (Extremos) -->
      <line x1="63" y1="19" x2="237" y2="19" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowN1)" marker-end="url(#cadArrowN1)"/>
      <rect x="${154 - w180 / 2}" y="${19 - dimYOff}" width="${w180}" height="${dimH}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="154" y="${(19 + parseFloat(fDim) * 0.35).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">Dac = 1,80 m</text>

      <!-- Carimbo Técnico CAD (Selo no Canto Inferior Direito) -->
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="#f8fafc" stroke="#475569" stroke-width="0.9"/>
      <line x1="${boxX}" y1="${boxY + rowH}" x2="350" y2="${boxY + rowH}" stroke="#cbd5e1" stroke-width="0.6"/>
      <line x1="${boxX}" y1="${boxY + rowH * 2}" x2="350" y2="${boxY + rowH * 2}" stroke="#cbd5e1" stroke-width="0.6"/>
      <text x="${boxCenterX}" y="${(boxY + rowH * 0.76).toFixed(1)}" text-anchor="middle" fill="#020617" font-size="${fStamp1}px" font-weight="600">${isEn() ? 'NORMAL N1 STRUCTURE (BARE)' : 'ESTRUTURA NORMAL N1 (CABOS NUS)'}</text>
      <text x="${boxCenterX}" y="${(boxY + rowH * 1.76).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fStamp2}px" font-weight="500">${isEn() ? '2.40 m CONCRETE CROSSARM' : 'CRUZETA DE CONCRETO 2,40 m'}</text>
      <text x="${boxCenterX}" y="${(boxY + rowH * 2.76).toFixed(1)}" text-anchor="middle" fill="#0369a1" font-size="${fStamp3}px" font-weight="600">${isEn() ? 'GMD = 1.0903 m (1.09 m)' : 'DMG = 1,0903 m (1,09 m)'}</text>
    </svg>
  `;
}

function getSpacerCableSvg(seg) {
  const gs = getGeoSvgFontScale();
  const fGround = (7 * gs).toFixed(1);
  const fMess = Math.min(7.5, 5.5 * gs).toFixed(1);
  const fPhase = Math.min(9.5, 7 * gs).toFixed(1);
  const fDim = (7.2 * gs).toFixed(1);
  const dimH = Math.ceil(7.2 * gs + 6);
  const dimYOff = Math.round(dimH / 2);
  const wD = Math.max(56, Math.ceil(10 * 7.2 * gs * 0.6 + 10));
  const wEF = Math.max(54, Math.ceil(10 * 7.2 * gs * 0.6 + 10));

  const boxW = Math.min(176, Math.round(142 + (gs - 1) * 90));
  const boxX = 350 - boxW;
  const boxCenterX = boxX + boxW / 2;
  const rowH = Math.round(9.5 * (0.85 + 0.15 * gs));
  const boxH = rowH * 3 + 3;
  const boxY = 196 - boxH;
  const fStamp1 = Math.min(7.9, 6.0 * gs).toFixed(1);
  const fStamp2 = Math.min(7.5, 5.7 * gs).toFixed(1);
  const fStamp3 = Math.min(8.2, 6.3 * gs).toFixed(1);

  return `
    <svg viewBox="0 0 360 205" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <defs>
        <marker id="cadArrowSp" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 2 L 9 5 L 0 8 z" fill="#1e293b"/>
        </marker>
      </defs>

      <!-- Fundo 100% Branco Estilo Folha CAD -->
      <rect width="100%" height="100%" fill="#ffffff"/>

      <!-- Moldura Técnica de Prancha CAD -->
      <rect x="5" y="5" width="350" height="195" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="7.5" y="7.5" width="345" height="190" fill="none" stroke="#cbd5e1" stroke-width="0.6"/>

      <!-- Linha de Nível do Solo com Hachuras -->
      <line x1="12" y1="195" x2="348" y2="195" stroke="#475569" stroke-width="1.2"/>
      <line x1="18" y1="195" x2="14" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="28" y1="195" x2="24" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="38" y1="195" x2="34" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="48" y1="195" x2="44" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <line x1="58" y1="195" x2="54" y2="200" stroke="#64748b" stroke-width="0.8"/>
      <text x="58" y="191" text-anchor="start" fill="#334155" font-size="${fGround}px" font-weight="500">${isEn() ? 'GROUND LEVEL (H = 9 to 11 m)' : 'NÍVEL DO SOLO (H = 9 a 11 m)'}</text>

      <!-- ======================================================================
           POSTE DE CONCRETO ARMADO DUPLO T (LATERAL ESQUERDA)
           ====================================================================== -->
      <!-- Corpo do Poste DT Lateral com Textura de Concreto -->
      <polygon points="28,16 32,12 50,12 54,16 54,195 28,195" fill="#d1d5db" stroke="#334155" stroke-width="1.2"/>
      <!-- Alma Central Rebaixada do Poste DT -->
      <polygon points="31,18 34,15 48,15 51,18 51,193 31,193" fill="#b0b7c3" stroke="#64748b" stroke-width="0.6"/>

      <!-- Juntas de Concretagem das Fôrmas Metálicas -->
      <line x1="28" y1="48" x2="54" y2="48" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="28" y1="48.6" x2="54" y2="48.6" stroke="#f1f5f9" stroke-width="0.5"/>
      <line x1="28" y1="85" x2="54" y2="85" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="28" y1="85.6" x2="54" y2="85.6" stroke="#f1f5f9" stroke-width="0.5"/>
      <line x1="28" y1="125" x2="54" y2="125" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="28" y1="125.6" x2="54" y2="125.6" stroke="#f1f5f9" stroke-width="0.5"/>
      <line x1="28" y1="165" x2="54" y2="165" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="28" y1="165.6" x2="54" y2="165.6" stroke="#f1f5f9" stroke-width="0.5"/>

      <!-- Textura Vetorial de Agregados e Porosidade do Concreto -->
      <circle cx="36" cy="28" r="0.6" fill="#64748b"/>
      <circle cx="46" cy="42" r="0.5" fill="#ffffff"/>
      <circle cx="35" cy="65" r="0.6" fill="#64748b"/>
      <circle cx="47" cy="78" r="0.5" fill="#cbd5e1"/>
      <circle cx="36" cy="102" r="0.6" fill="#64748b"/>
      <circle cx="46" cy="118" r="0.5" fill="#ffffff"/>
      <circle cx="35" cy="142" r="0.6" fill="#64748b"/>
      <circle cx="47" cy="155" r="0.5" fill="#cbd5e1"/>
      <circle cx="36" cy="178" r="0.6" fill="#64748b"/>
      <circle cx="45" cy="188" r="0.5" fill="#ffffff"/>

      <!-- Furos Circulares Passantes Padronizados no Eixo Central do Poste (x = 41) -->
      <circle cx="41" cy="22" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="41" cy="54" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="41" cy="94" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="41" cy="114" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="41" cy="134" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="41" cy="154" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>
      <circle cx="41" cy="174" r="1.8" fill="#ffffff" stroke="#334155" stroke-width="0.8"/>

      <!-- PARAFUSOS PASSANTES DE FIXAÇÃO DO BRAÇO (Cavilhas com Porca e Arruela Curva) -->
      <!-- Parafuso Superior (y = 36) -->
      <rect x="18" y="34.5" width="10" height="3" fill="#94a3b8" stroke="#1e293b" stroke-width="0.7"/>
      <polygon points="18,34.5 15,36 18,37.5" fill="#94a3b8" stroke="#1e293b" stroke-width="0.7"/>
      <rect x="21" y="32.5" width="3.5" height="7" rx="0.5" fill="#64748b" stroke="#0f172a" stroke-width="0.8"/>
      <rect x="24.5" y="31" width="3.5" height="10" rx="0.5" fill="#475569" stroke="#0f172a" stroke-width="0.8"/>
      <line x1="28" y1="36" x2="54" y2="36" stroke="#1e293b" stroke-width="1.8" stroke-dasharray="2,1"/>

      <!-- Parafuso Inferior (y = 74) -->
      <rect x="18" y="72.5" width="10" height="3" fill="#94a3b8" stroke="#1e293b" stroke-width="0.7"/>
      <polygon points="18,72.5 15,74 18,75.5" fill="#94a3b8" stroke="#1e293b" stroke-width="0.7"/>
      <rect x="21" y="70.5" width="3.5" height="7" rx="0.5" fill="#64748b" stroke="#0f172a" stroke-width="0.8"/>
      <rect x="24.5" y="69" width="3.5" height="10" rx="0.5" fill="#475569" stroke="#0f172a" stroke-width="0.8"/>
      <line x1="28" y1="74" x2="54" y2="74" stroke="#1e293b" stroke-width="1.8" stroke-dasharray="2,1"/>

      <!-- ======================================================================
           BRAÇO SUPORTE TIPO C (Idêntico ao Desenho de Engenharia Fornecido)
           ====================================================================== -->
      <!-- Chapa de Base / Encosto Apoiada na Face do Poste -->
      <rect x="54" y="26" width="6" height="56" rx="1" fill="#475569" stroke="#0f172a" stroke-width="1.2"/>
      <!-- Porcas e Arruelas de Fixação Dianteiras -->
      <rect x="56" y="33" width="4" height="6" rx="0.5" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.8"/>
      <rect x="56" y="71" width="4" height="6" rx="0.5" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.8"/>

      <!-- Corpo do Braço Tipo C: Flange Superior Horizontal, Nervuras e Arco Inferior Suave -->
      <path d="M 60 30 L 155 30 L 155 33 L 186 33 L 186 38 L 155 38 L 155 40 C 120 44, 90 58, 60 80 L 60 72 C 85 53, 115 39, 145 37 L 60 37 Z" fill="#64748b" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>

      <!-- Nervuras Internas Estruturais (Treliça conforme imagem enviada) -->
      <path d="M 92 37 L 92 53 L 97 51 L 97 37 Z" fill="#475569" stroke="#0f172a" stroke-width="0.9"/>
      <path d="M 97 48 L 126 37 L 132 37 L 97 52 Z" fill="#475569" stroke="#0f172a" stroke-width="0.9"/>
      <!-- Aberturas Vazadas Internas do Perfil Tipo C (Fundo Branco CAD) -->
      <polygon points="65,37 87,37 87,55 65,70" fill="#ffffff" stroke="#0f172a" stroke-width="0.8"/>
      <polygon points="97,37 122,37 97,46" fill="#ffffff" stroke="#0f172a" stroke-width="0.8"/>
      <path d="M 103 52 C 118 46, 132 41, 144 38 L 130 38 Z" fill="#ffffff" stroke="#0f172a" stroke-width="0.8"/>

      <!-- Grampo de Suspensão com Sela / Estribo Articulado para o Cabo Mensageiro -->
      <rect x="180" y="26" width="11" height="15" rx="1.5" fill="#475569" stroke="#0f172a" stroke-width="1"/>
      <circle cx="185.5" cy="29.5" r="1.8" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.8"/>

      <!-- Eixos de Simetria Técnicos CAD (Traço-Ponto) -->
      <line x1="188" y1="18" x2="188" y2="182" stroke="#94a3b8" stroke-width="0.6" stroke-dasharray="6,2,1,2"/>
      <line x1="120" y1="91" x2="256" y2="91" stroke="#94a3b8" stroke-width="0.6" stroke-dasharray="6,2,1,2"/>

      <!-- ======================================================================
           ESPAÇADOR LOSANGULAR (POLIMÉRICO MARROM ANTI-TRILHAMENTO 15 kV)
           ====================================================================== -->
      <!-- Gancho Superior com Trava de Retenção Envolvendo o Cabo Mensageiro -->
      <path d="M 185 54 L 185 40 C 185 34 191 32 196 34 C 199 36 198 40 193 40 C 190 40 189 38 189 36" fill="none" stroke="#291508" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 183 54 L 183 36 C 183 29 190 25 197 27 C 203 29 205 36 201 41 C 198 44 193 42 191 40 L 191 54 Z" fill="#78350f" stroke="#291508" stroke-width="1.2"/>
      <polygon points="197,24 199,27 201,24 203,27 200,22" fill="#5c2c16" stroke="#291508" stroke-width="0.7"/>

      <!-- Aletas Verticais de Isolamento no Pescoço Superior -->
      <line x1="181" y1="46" x2="181" y2="56" stroke="#92400e" stroke-width="1.4"/>
      <line x1="195" y1="46" x2="195" y2="56" stroke="#92400e" stroke-width="1.4"/>

      <!-- Cabo Mensageiro de Aço (Preso no Berço do Gancho a y = 36) -->
      <circle cx="188" cy="36" r="5" fill="#334155" stroke="#0f172a" stroke-width="1.2"/>
      <circle cx="188" cy="36" r="2.5" fill="#94a3b8" stroke="#475569" stroke-width="0.6"/>
      <text x="188" y="${(36 + parseFloat(fMess) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fMess}px" font-weight="600">M</text>

      <!-- Corpo Losangular Principal do Espaçador Polimérico Marrom -->
      <path d="M 188 54 L 219 91 L 188 128 L 157 91 Z" fill="#78350f" stroke="#291508" stroke-width="2" stroke-linejoin="round"/>
      <!-- Abertura Central Losangular (Vazada em Fundo Branco CAD) -->
      <polygon points="188,70 202,91 188,112 174,91" fill="#ffffff" stroke="#291508" stroke-width="1.2" stroke-linejoin="round"/>

      <!-- Aletas / Saias de Isolação Verticais Marrons (Conforme Imagem Técnica) -->
      <!-- Aletas Superior Esquerda -->
      <line x1="166" y1="69" x2="166" y2="87" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="175" y1="61" x2="175" y2="79" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Aletas Superior Direita -->
      <line x1="210" y1="69" x2="210" y2="87" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="201" y1="61" x2="201" y2="79" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Aletas Inferior Esquerda -->
      <line x1="166" y1="95" x2="166" y2="113" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="175" y1="103" x2="175" y2="121" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Aletas Inferior Direita -->
      <line x1="210" y1="95" x2="210" y2="113" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="201" y1="103" x2="201" y2="121" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Berço Lateral Esquerdo para Condutor Fase A (x = 145, y = 91) -->
      <path d="M 157 91 L 151 91 C 151 97 139 97 139 91 C 139 85 147 83 151 86" fill="none" stroke="#291508" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 137 86 L 134 83 L 138 80 L 141 83 Z" fill="#5c2c16" stroke="#291508" stroke-width="0.8"/>

      <!-- Berço Lateral Direito para Condutor Fase B (x = 231, y = 91) -->
      <path d="M 219 91 L 225 91 C 225 97 237 97 237 91 C 237 85 229 83 225 86" fill="none" stroke="#291508" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 239 86 L 242 83 L 238 80 L 235 83 Z" fill="#5c2c16" stroke="#291508" stroke-width="0.8"/>

      <!-- Haste e Berço Inferior para Condutor Fase C (x = 188, y = 158) -->
      <path d="M 186 128 L 186 148 L 190 148 L 190 128 Z" fill="#78350f" stroke="#291508" stroke-width="1.2"/>
      <!-- Olhal Lateral Esquerdo de Articulação da Presilha (Conforme Imagem Técnica) -->
      <circle cx="180" cy="144" r="2.5" fill="#cbd5e1" stroke="#1e293b" stroke-width="1"/>
      <circle cx="180" cy="144" r="0.9" fill="#0f172a"/>
      <!-- Berço Inferior com Trava e Dentes de Fechamento -->
      <path d="M 190 148 C 190 156 180 158 180 164 C 180 169 196 169 196 162 L 192 156" fill="none" stroke="#291508" stroke-width="2.5" stroke-linecap="round"/>
      <polygon points="185,170 188,166 191,170 193,167 188,174" fill="#5c2c16" stroke="#291508" stroke-width="0.8"/>

      <!-- CONDUTORES DE FASE PROTEGIDOS (XLPE 15 kV com Núcleo Compacto de Alumínio) -->
      <!-- Fase A (Esquerda, x = 145, y = 91) -->
      <circle cx="145" cy="91" r="8" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/>
      <circle cx="145" cy="91" r="5" fill="#cbd5e1" stroke="#334155" stroke-width="0.8"/>
      <text x="145" y="${(91 + parseFloat(fPhase) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fPhase}px" font-weight="600">A</text>

      <!-- Fase B (Direita, x = 231, y = 91) -->
      <circle cx="231" cy="91" r="8" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
      <circle cx="231" cy="91" r="5" fill="#cbd5e1" stroke="#334155" stroke-width="0.8"/>
      <text x="231" y="${(91 + parseFloat(fPhase) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fPhase}px" font-weight="600">B</text>

      <!-- Fase C (Inferior, x = 188, y = 158) -->
      <circle cx="188" cy="158" r="8" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
      <circle cx="188" cy="158" r="5" fill="#cbd5e1" stroke="#334155" stroke-width="0.8"/>
      <text x="188" y="${(158 + parseFloat(fPhase) * 0.35).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${fPhase}px" font-weight="600">C</text>

      <!-- ======================================================================
           COTAS TÉCNICAS CAD NORMATIZADAS
           ====================================================================== -->
      <!-- Cota Horizontal D (entre Fase A e B) = 305 mm (30,5 cm) -->
      <line x1="145" y1="83" x2="145" y2="16" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="231" y1="83" x2="231" y2="16" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="148" y1="18" x2="228" y2="18" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowSp)" marker-end="url(#cadArrowSp)"/>
      <rect x="${188 - wD / 2}" y="${18 - dimYOff}" width="${wD}" height="${dimH}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="188" y="${(18 + parseFloat(fDim) * 0.35).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">D = 305 mm</text>

      <!-- Cota Diagonal E (entre Fase A e Fase C) = 285 mm (28,5 cm) -->
      <line x1="139" y1="97" x2="103" y2="131" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="182" y1="164" x2="146" y2="198" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="106" y1="128" x2="148" y2="195" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowSp)" marker-end="url(#cadArrowSp)"/>
      <rect x="${122 - wEF / 2}" y="${161 - dimYOff}" width="${wEF}" height="${dimH}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="122" y="${(161 + parseFloat(fDim) * 0.35).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">E = 285 mm</text>

      <!-- Cota Diagonal F (entre Fase B e Fase C) = 285 mm (28,5 cm) -->
      <line x1="237" y1="97" x2="258" y2="114" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="194" y1="164" x2="215" y2="181" stroke="#64748b" stroke-width="0.7" stroke-dasharray="2,2"/>
      <line x1="255" y1="116" x2="218" y2="175" stroke="#1e293b" stroke-width="1" marker-start="url(#cadArrowSp)" marker-end="url(#cadArrowSp)"/>
      <rect x="${246 - wEF / 2}" y="${145 - dimYOff}" width="${wEF}" height="${dimH}" fill="#ffffff" stroke="#94a3b8" stroke-width="0.6"/>
      <text x="246" y="${(145 + parseFloat(fDim) * 0.35).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fDim}px" font-weight="500">F = 285 mm</text>

      <!-- Carimbo Técnico CAD (Selo no Canto Inferior Direito) -->
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="#f8fafc" stroke="#475569" stroke-width="0.9"/>
      <line x1="${boxX}" y1="${boxY + rowH}" x2="350" y2="${boxY + rowH}" stroke="#cbd5e1" stroke-width="0.6"/>
      <line x1="${boxX}" y1="${boxY + rowH * 2}" x2="350" y2="${boxY + rowH * 2}" stroke="#cbd5e1" stroke-width="0.6"/>
      <text x="${boxCenterX}" y="${(boxY + rowH * 0.76).toFixed(1)}" text-anchor="middle" fill="#020617" font-size="${fStamp1}px" font-weight="600">${isEn() ? 'TANGENT STRUCTURE (TYPE C ARM)' : 'ESTRUTURA TANGENTE (BRAÇO TIPO C)'}</text>
      <text x="${boxCenterX}" y="${(boxY + rowH * 1.76).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="${fStamp2}px" font-weight="500">${isEn() ? '15 kV COMPACT LINE (SPACER CABLE)' : 'REDE COMPACTA 15 kV (SPACER CABLE)'}</text>
      <text x="${boxCenterX}" y="${(boxY + rowH * 2.76).toFixed(1)}" text-anchor="middle" fill="#0369a1" font-size="${fStamp3}px" font-weight="600">${isEn() ? 'GMD = 29.15 cm (0.2915 m)' : 'DMG = 29,15 cm (0,2915 m)'}</text>
    </svg>
  `;
}

/* ==========================================================================
   COORDENOGRAMA DO ALIMENTADOR (TEMPO x CORRENTE - FIGS. 4.9 A 4.13 DO TCC)
   ========================================================================== */
let lastCoordRenderParams = null;
let coordModeOverride = null; // null | 'phase' | 'ground'

const COORD_CURVE_COLORS = ['#6366f1', '#0284c7', '#16a34a', '#d97706', '#9333ea', '#ec4899'];

function computeRelayTotalTimeSec(elem, curI) {
  const ip = elem.pickup;
  const td = elem.dial;
  const inst = elem.inst || 0;
  const instDelay = elem.instDelay || 0.05;
  if (inst > 0 && curI >= inst) {
    return instDelay + 0.063;
  }
  const mult = Math.min(30.0, Math.max(1.01, curI / ip));
  const isNI = elem.curve === 'NI';
  const tCurve = isNI
    ? td * (0.14 / (Math.pow(mult, 0.02) - 1.0))
    : td * (13.5 / (mult - 1.0));
  return tCurve + 0.063;
}

function computeRelayTimedOnlySec(elem, curI) {
  const ip = elem.pickup;
  const td = elem.dial;
  const mult = Math.min(30.0, Math.max(1.01, curI / ip));
  const isNI = elem.curve === 'NI';
  const tCurve = isNI
    ? td * (0.14 / (Math.pow(mult, 0.02) - 1.0))
    : td * (13.5 / (mult - 1.0));
  return tCurve + 0.063;
}

function getCoordinogramActiveSnapshot() {
  if (typeof simState !== 'undefined' && simState !== 'idle' && typeof simPrePlayEquipmentSnapshot !== 'undefined' && simPrePlayEquipmentSnapshot) {
    return simPrePlayEquipmentSnapshot;
  }
  if (typeof activeSimRibbonMode !== 'undefined' && activeSimRibbonMode === 'manual' && typeof simPrePlayEquipmentSnapshot !== 'undefined' && simPrePlayEquipmentSnapshot) {
    return simPrePlayEquipmentSnapshot;
  }
  return typeof equipmentState !== 'undefined' ? equipmentState : null;
}

function getCoordinogramBusBreakerLabel() {
  const en = typeof isEn === 'function' && isEn();
  const tr1On = typeof getSwitchState === 'function'
    && getSwitchState('TR1_L') === 'closed' && getSwitchState('TR1_R') === 'closed';
  const tr2On = typeof getSwitchState === 'function'
    && getSwitchState('TR2_L') === 'closed' && getSwitchState('TR2_R') === 'closed';
  if (tr1On && tr2On) return '01Z1/01Z2';
  if (tr1On && !tr2On) return en ? '01Z1 (Bus)' : '01Z1 (Barra)';
  return en ? '01Z2 (Bus)' : '01Z2 (Barra)';
}

function getCoordinogramHeaderMeta(segKey, path, fallbackCfg) {
  const en = typeof isEn === 'function' && isEn();
  const targetSeg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : null;
  if (!path || !path.energized) {
    return {
      title: en ? (targetSeg && targetSeg.isBus ? 'De-energized Busbar' : 'De-energized Section') : (targetSeg && targetSeg.isBus ? 'Barramento Desenergizado' : 'Trecho Desenergizado'),
      ref: en ? 'No supply' : 'Sem alimentação'
    };
  }
  if (targetSeg && targetSeg.isBus && path.isBus) {
    return {
      title: en ? (targetSeg.feederEn || targetSeg.feeder) : targetSeg.feeder,
      ref: 'Tab. 4.13'
    };
  }
  if (path.source === 'AQZ') {
    const rootBreaker = path.relayIds && path.relayIds.length
      ? path.relayIds[path.relayIds.length - 1]
      : null;
    if (rootBreaker && typeof FEEDER_COORDINOGRAMS !== 'undefined') {
      const keys = Object.keys(FEEDER_COORDINOGRAMS);
      for (let i = 0; i < keys.length; i++) {
        const cfg = FEEDER_COORDINOGRAMS[keys[i]];
        if (cfg.devices && cfg.devices.includes(rootBreaker)) {
          return {
            title: en ? String(cfg.title).replace(/^Alimentador\b/, 'Feeder') : cfg.title,
            ref: cfg.ref
          };
        }
      }
    }
    return {
      title: fallbackCfg ? (en ? String(fallbackCfg.title).replace(/^Alimentador\b/, 'Feeder') : fallbackCfg.title) : 'SE Aquiraz',
      ref: (fallbackCfg && fallbackCfg.ref) || 'Fig. 4.13'
    };
  }
  const rootSw = (path.switchIds && path.switchIds.length)
    ? path.switchIds[path.switchIds.length - 1]
    : (path.source === 'AGF' ? '21I2' : '21S7');
  if (path.source === 'ESB') {
    return {
      title: `SE Eusébio (${rootSw})`,
      ref: en ? 'Support Feeder' : 'Alimentador Socorro'
    };
  }
  if (path.source === 'AGF') {
    return {
      title: `SE Água Fria (${rootSw})`,
      ref: en ? 'Support Feeder' : 'Alimentador Socorro'
    };
  }
  return {
    title: fallbackCfg ? fallbackCfg.title : 'SE Aquiraz',
    ref: (fallbackCfg && fallbackCfg.ref) || 'Fig. 4.13'
  };
}

function getCoordinogramRefCurrent(segKey, activeCurrent, faultIsGround, faultType, displayIsGround, snap = null, path = null) {
  if (path && !path.energized) {
    return {
      current: 0,
      label: `Icc (${faultType})`,
      isActiveFaultMode: displayIsGround === faultIsGround
    };
  }
  if (displayIsGround === faultIsGround) {
    return {
      current: activeCurrent || 0,
      label: `Icc (${faultType})`,
      isActiveFaultMode: true
    };
  }
  const sc = calculateShortCircuitForSegment(segKey, undefined, snap);
  if (!sc || sc.energized === false) {
    return {
      current: 0,
      label: `Icc (${faultType})`,
      isActiveFaultMode: false
    };
  }
  return displayIsGround
    ? { current: sc.ift, label: 'Ref. FT', isActiveFaultMode: false }
    : { current: sc.i3f, label: 'Ref. 3F', isActiveFaultMode: false };
}

function resolveActivePrimaryRelayId(segKey, devList, refCurrent, displayIsGround) {
  if (!devList || !devList.length || refCurrent <= 0.05) return null;
  const candidate = resolveDisplayRelayId(segKey, refCurrent, displayIsGround);
  if (candidate && devList.includes(candidate)) {
    const r = RELAYS_DATA[candidate];
    const elem = r ? (displayIsGround ? r.ground : r.phase) : null;
    if (elem && refCurrent > elem.pickup) {
      return candidate;
    }
  }
  let bestId = null;
  let bestTime = Infinity;
  for (let i = devList.length - 1; i >= 0; i--) {
    const devId = devList[i];
    const r = RELAYS_DATA[devId];
    if (!r) continue;
    const elem = displayIsGround ? r.ground : r.phase;
    if (!elem || refCurrent <= elem.pickup) continue;
    const tSec = computeRelayTotalTimeSec(elem, refCurrent);
    if (tSec < bestTime - 1e-6) {
      bestTime = tSec;
      bestId = devId;
    }
  }
  return bestId;
}

function getCoordinogramDeviceSeries(segKey, displayIsGround, ctx = null) {
  const seg = SEGMENTS_DATA[segKey];
  const baseCfg = getFeederCoordinogramConfig(segKey);
  const snap = getCoordinogramActiveSnapshot();
  const path = typeof traceEnergizedPathToSegment === 'function'
    ? traceEnergizedPathToSegment(segKey, snap)
    : null;
  const cfg = getCoordinogramHeaderMeta(segKey, path, baseCfg);

  const fallbackParams = (typeof lastCoordRenderParams !== 'undefined' && lastCoordRenderParams && lastCoordRenderParams.segKey === segKey)
    ? lastCoordRenderParams
    : null;
  const activeCur = ctx && typeof ctx.activeCurrent === 'number'
    ? ctx.activeCurrent
    : (fallbackParams ? fallbackParams.activeCurrent : 0);
  const faultIsGround = ctx && typeof ctx.faultIsGround === 'boolean'
    ? ctx.faultIsGround
    : (fallbackParams ? fallbackParams.isGround : displayIsGround);
  const faultType = (ctx && ctx.faultType) || (fallbackParams && fallbackParams.faultType) || '3F';

  if (path && !path.energized) {
    return {
      cfg,
      seg,
      path,
      snap,
      refInfo: getCoordinogramRefCurrent(segKey, 0, faultIsGround, faultType, displayIsGround, snap, path),
      items: []
    };
  }

  const devList = [];
  if (path && path.energized) {
    if (path.source === 'AQZ' && RELAYS_DATA['01Z2']) {
      devList.push('01Z2');
    }
    const upstreamToDownstream = path.relayIds.slice().reverse();
    upstreamToDownstream.forEach((id) => {
      if (RELAYS_DATA[id] && !devList.includes(id)) {
        devList.push(id);
      }
    });
  } else {
    baseCfg.devices.forEach((id) => {
      if (RELAYS_DATA[id] && !devList.includes(id)) {
        devList.push(id);
      }
    });
  }

  const refInfo = getCoordinogramRefCurrent(segKey, activeCur, faultIsGround, faultType, displayIsGround, snap, path);
  const primaryRelayId = resolveActivePrimaryRelayId(segKey, devList, refInfo.current, displayIsGround);

  const busLabel = getCoordinogramBusBreakerLabel();
  const items = [];
  devList.forEach((devId, idx) => {
    const relay = RELAYS_DATA[devId];
    if (!relay) return;
    const elem = displayIsGround ? relay.ground : relay.phase;
    const isPrimary = Boolean(
      primaryRelayId && (devId === primaryRelayId || (primaryRelayId === 'RL3' && devId.startsWith('RL3')))
    );
    items.push({
      devId,
      displayName: devId === '01Z2' ? busLabel : (relay.label || relay.id),
      relay,
      elem,
      color: COORD_CURVE_COLORS[idx % COORD_CURVE_COLORS.length],
      isPrimary
    });
  });
  return { cfg, seg, path, snap, refInfo, items };
}

function findCoordinogramBackupItem(items, primaryItem, refCurrent) {
  if (!primaryItem || !items || !items.length || refCurrent <= 0) return null;
  const primaryIdx = items.indexOf(primaryItem);
  for (let k = primaryIdx - 1; k >= 0; k--) {
    const cand = items[k];
    if (refCurrent > cand.elem.pickup) {
      return cand;
    }
  }
  return null;
}

function buildFeederCoordinogramSvg(params, options = {}) {
  const { segKey, activeCurrent, isGround, faultType, displayMode } = params;
  const expanded = Boolean(options.expanded);
  const displayIsGround = displayMode === 'ground';

  const { refInfo, items } = getCoordinogramDeviceSeries(segKey, displayIsGround, {
    activeCurrent,
    faultIsGround: isGround,
    faultType
  });
  const refCurrent = refInfo.current;

  const rawFontScale = getTccSvgFontScale();
  const svgFontScale = expanded ? rawFontScale : (1 + (rawFontScale - 1) * 0.72);
  const W = expanded ? 920 : 380;
  const H = expanded ? 505 : 248;
  const pLeft = Math.round((expanded ? 78 : 58) * (0.85 + 0.15 * svgFontScale));
  const pRight = expanded ? 892 : 368;
  const pTop = Math.round((expanded ? 28 : 22) * (0.85 + 0.15 * svgFontScale));
  const pBottom = H - Math.round((expanded ? 48 : 44) * (0.85 + 0.15 * svgFontScale));

  const xMin = displayIsGround ? 10.0 : 100.0;
  const xMax = 10000.0;
  const yMin = 0.04;
  const yMax = 20.0;

  const toSvgX = (iVal) => {
    const c = Math.max(xMin, Math.min(xMax, iVal));
    return pLeft + (Math.log10(c) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * (pRight - pLeft);
  };
  const toSvgY = (tVal) => {
    const c = Math.max(yMin, Math.min(yMax, tVal));
    return pBottom - (Math.log10(c) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin)) * (pBottom - pTop);
  };

  if (!items.length) {
    const en = typeof isEn === 'function' && isEn();
    if (options && options.metaOut) {
      options.metaOut.series = [];
    }
    const cx = (pLeft + pRight) / 2;
    const cy = (pTop + pBottom) / 2;
    const boxW = expanded ? 430 : 256;
    const boxH = expanded ? 72 : 52;
    const titleFont = expanded ? 14 : 10.5;
    const subFont = expanded ? 11.5 : 8.5;
    return `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" style="font-family: inherit;">
        <rect x="${pLeft}" y="${pTop}" width="${pRight - pLeft}" height="${pBottom - pTop}" fill="none" stroke="var(--chart-grid-major)" stroke-dasharray="3,3" opacity="0.72"/>
        <line x1="${pLeft}" y1="${pTop}" x2="${pLeft}" y2="${pBottom}" stroke="var(--border-strong)" stroke-width="1.3" opacity="0.85"/>
        <line x1="${pLeft}" y1="${pBottom}" x2="${pRight}" y2="${pBottom}" stroke="var(--border-strong)" stroke-width="1.3" opacity="0.85"/>
        <rect x="${(cx - boxW / 2).toFixed(1)}" y="${(cy - boxH / 2).toFixed(1)}" width="${boxW}" height="${boxH}" rx="8" fill="var(--bg-card)" stroke="var(--border-medium)" stroke-width="1"/>
        <text x="${cx.toFixed(1)}" y="${(cy - (expanded ? 8 : 5)).toFixed(1)}" text-anchor="middle" fill="var(--text-primary)" font-size="${titleFont}px" font-weight="600">${en ? 'De-energized Section' : 'Trecho Desenergizado'}</text>
        <text x="${cx.toFixed(1)}" y="${(cy + (expanded ? 14 : 11)).toFixed(1)}" text-anchor="middle" fill="var(--text-secondary)" font-size="${subFont}px">${en ? 'No active relay curves on this path' : 'Nenhuma curva ativa neste caminho'}</text>
      </svg>
    `;
  }

  const formattedRef = (refInfo.isActiveFaultMode && faultType === 'FTm') || refCurrent < 100
    ? `${refCurrent.toFixed(1).replace('.', ',')} A`
    : `${Math.round(refCurrent).toLocaleString('pt-BR')} A`;

  const xRef = toSvgX(refCurrent);
  const axisTitleFont = Number(((expanded ? 12 : 9) * svgFontScale).toFixed(2));
  const badgeFontSize = Number(((expanded ? 10 : 7.5) * svgFontScale).toFixed(2));
  const badgeXW = Math.max(
    Math.round((expanded ? 58 : 40) * svgFontScale),
    Math.ceil(formattedRef.length * (expanded ? 6.0 : 4.5) * svgFontScale + (expanded ? 12 : 8))
  );
  const badgeXH = Math.round((expanded ? 17 : 12) * svgFontScale);
  const badgeX = Math.max(pLeft, Math.min(pRight - badgeXW, xRef - badgeXW / 2));
  const badgeXTop = pBottom + (expanded ? 4 : 3);

  const xTicks = displayIsGround
    ? [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
    : [100, 200, 300, 500, 700, 1000, 2000, 3000, 5000, 7000, 10000];
  const xLabels = displayIsGround
    ? { 10: '10', 50: '50', 100: '100', 500: '500', 1000: '1k', 5000: '5k', 10000: '10k' }
    : { 100: '100', 200: '200', 500: '500', 1000: '1k', 2000: '2k', 5000: '5k', 10000: '10k' };
  const yTicks = [0.04, 0.05, 0.07, 0.1, 0.2, 0.3, 0.5, 0.7, 1.0, 2.0, 3.0, 5.0, 7.0, 10.0, 20.0];
  const yLabels = { 0.05: '0.05', 0.1: '0.1', 0.2: '0.2', 0.5: '0.5', 1.0: '1', 2.0: '2', 5.0: '5', 10.0: '10', 20.0: '20' };

  const tickFontSize = Number(((expanded ? 10.5 : 8) * svgFontScale).toFixed(2));
  const tickCharW = (expanded ? 6.0 : 4.8) * svgFontScale;

  let gridSvg = '';
  xTicks.forEach((t) => {
    const x = toSvgX(t);
    const isMajor = Boolean(xLabels[t]);
    gridSvg += buildLogGridLineSvg(x, pTop, x, pBottom, isMajor, expanded);
    if (xLabels[t]) {
      const halfW = (xLabels[t].length * tickCharW) / 2;
      const overlapsXBadge = (x + halfW > badgeX - 3) && (x - halfW < badgeX + badgeXW + 3);
      if (!overlapsXBadge) {
        const labelY = pBottom + Math.round((expanded ? 16 : 12) * (0.85 + 0.15 * svgFontScale));
        gridSvg += `<text x="${x.toFixed(1)}" y="${labelY.toFixed(1)}" fill="var(--text-muted)" font-size="${tickFontSize}px" text-anchor="middle" font-weight="400">${xLabels[t]}</text>`;
      }
    }
  });

  yTicks.forEach((t) => {
    const y = toSvgY(t);
    const isMajor = Boolean(yLabels[t]);
    gridSvg += buildLogGridLineSvg(pLeft, y, pRight, y, isMajor, expanded);
    if (yLabels[t]) {
      gridSvg += `<text x="${(pLeft - 5).toFixed(1)}" y="${(y + (expanded ? 3.5 : 2.5)).toFixed(1)}" fill="var(--text-muted)" font-size="${tickFontSize}px" text-anchor="end" font-weight="400">${yLabels[t]}</text>`;
    }
  });

  let curvesSvg = '';
  let dotsSvg = '';
  const placedLabels = [];
  const labelRectsSvg = [];
  const hoverSeries = [];

  items.forEach((item, sIdx) => {
    const elem = item.elem;
    const ip = elem.pickup;
    const td = elem.dial;
    const inst = elem.inst || 0;
    const instDelay = elem.instDelay || 0.05;
    const hasInst = inst > 0 && inst < xMax;
    const isNI = elem.curve === 'NI';

    let mStart = 1.01;
    if (isNI) {
      const denom = (yMax - 0.063) / Math.max(0.01, td);
      const ratio = 0.14 / Math.max(0.02, denom);
      mStart = Math.max(1.01, Math.pow(1 + ratio, 1 / 0.02));
    } else {
      mStart = Math.max(1.01, 1.0 + (13.5 * td) / (yMax - 0.063));
    }

    const iStart = Math.max(xMin, Math.min(xMax, mStart * ip));
    const cutoffInst = hasInst ? Math.max(iStart, inst) : xMax;

    const mainPts = [];
    const hoverPts = [];
    if (cutoffInst > iStart) {
      const steps = 40;
      const logStart = Math.log10(iStart);
      const logCut = Math.log10(cutoffInst);
      for (let s = 0; s <= steps; s++) {
        const curI = Math.pow(10, logStart + (logCut - logStart) * (s / steps));
        const tSec = computeRelayTimedOnlySec(elem, curI);
        const sx = toSvgX(curI);
        const sy = toSvgY(tSec);
        mainPts.push([sx, sy]);
        hoverPts.push({ x: sx, y: sy, iVal: curI, tSec, region: 'timed' });
      }
    } else {
      const tSec = computeRelayTimedOnlySec(elem, iStart);
      const sx = toSvgX(iStart);
      const sy = toSvgY(tSec);
      mainPts.push([sx, sy]);
      hoverPts.push({ x: sx, y: sy, iVal: iStart, tSec, region: 'timed' });
    }

    const dashedPts = [];
    if (hasInst) {
      const t50 = instDelay + 0.063;
      const xInst = toSvgX(inst);
      const y50 = toSvgY(t50);
      const xMaxSvg = toSvgX(xMax);
      mainPts.push([xInst, y50]);
      mainPts.push([xMaxSvg, y50]);
      hoverPts.push({ x: xInst, y: y50, iVal: inst, tSec: t50, region: 'inst' });
      hoverPts.push({ x: xMaxSvg, y: y50, iVal: xMax, tSec: t50, region: 'inst' });

      const tAtInst = computeRelayTimedOnlySec(elem, inst);
      dashedPts.push([xInst, toSvgY(tAtInst)]);
      const logCut = Math.log10(inst);
      const logEnd = Math.log10(xMax);
      for (let s = 1; s <= 18; s++) {
        const curI = Math.pow(10, logCut + (logEnd - logCut) * (s / 18));
        dashedPts.push([toSvgX(curI), toSvgY(computeRelayTimedOnlySec(elem, curI))]);
      }
    }

    const strokeW = item.isPrimary ? (expanded ? 3.2 : 2.5) : (expanded ? 2.1 : 1.55);
    const opacity = item.isPrimary ? '1' : '0.88';
    const dMain = `M ${mainPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`;

    hoverSeries.push({
      idx: sIdx,
      name: item.displayName,
      color: item.color,
      isPrimary: Boolean(item.isPrimary),
      baseWidth: strokeW,
      elem,
      pts: hoverPts
    });

    if (dashedPts.length > 1) {
      const dDash = `M ${dashedPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`;
      curvesSvg += `<path class="tcc-series-ext" data-series-idx="${sIdx}" d="${dDash}" fill="none" stroke="${item.color}" stroke-width="${(strokeW * 0.72).toFixed(2)}" stroke-dasharray="4,3" opacity="0.45"/>`;
    }
    curvesSvg += `<path class="tcc-series-path" data-series-idx="${sIdx}" d="${dMain}" fill="none" stroke="${item.color}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;

    if (expanded) {
      const lblFont = Number((9.5 * svgFontScale).toFixed(1));
      const lblW = Math.ceil(item.displayName.length * 5.6 * svgFontScale + 10);
      const lblH = Math.round(15 * svgFontScale);
      const anchorPt = mainPts[Math.min(mainPts.length - 1, Math.floor(mainPts.length * 0.14))];
      let lx = Math.max(pLeft + 4, Math.min(pRight - lblW - 4, anchorPt[0] + 6));
      let ly = Math.max(pTop + 3, Math.min(pBottom - lblH - 3, anchorPt[1] - lblH * 0.5));

      for (let attempt = 0; attempt < 16; attempt++) {
        const cand = { x: lx, y: ly, w: lblW, h: lblH };
        const hitsOther = placedLabels.some((r) => tccRectsOverlap(cand, r, 3));
        const hitsRefLine = Math.abs((cand.x + cand.w / 2) - xRef) < (cand.w / 2 + 8);
        if (!hitsOther && !hitsRefLine) break;
        if (hitsRefLine) {
          lx = lx < xRef ? Math.max(pLeft + 4, xRef - lblW - 10) : Math.min(pRight - lblW - 4, xRef + 10);
        } else {
          ly = ly + (attempt % 2 === 0 ? 1 : -1) * Math.ceil((attempt + 1) * 0.5) * (lblH + 3);
          ly = Math.max(pTop + 3, Math.min(pBottom - lblH - 3, ly));
        }
      }
      placedLabels.push({ x: lx, y: ly, w: lblW, h: lblH });
      labelRectsSvg.push(`
        <rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${lblW}" height="${lblH}" rx="3" fill="var(--bg-card)" stroke="${item.color}" stroke-width="${item.isPrimary ? 1.4 : 0.9}" opacity="0.95"/>
        <text x="${(lx + lblW / 2).toFixed(1)}" y="${(ly + lblH * 0.72).toFixed(1)}" fill="${item.color}" font-size="${lblFont}px" text-anchor="middle" font-weight="${item.isPrimary ? 700 : 600}">${item.displayName}</text>
      `);
    }

    if (refCurrent > ip) {
      const tOpSec = computeRelayTotalTimeSec(elem, refCurrent);
      const yOp = toSvgY(tOpSec);
      if (item.isPrimary) {
        dotsSvg += `
          <circle cx="${xRef.toFixed(1)}" cy="${yOp.toFixed(1)}" r="${expanded ? 9 : 7}" fill="rgba(239, 68, 68, 0.22)" stroke="${item.color}" stroke-width="1.3">
            <animate attributeName="r" values="${expanded ? '8;11.5;8' : '6;9;6'}" dur="2s" repeatCount="indefinite"/>
          </circle>
          <circle cx="${xRef.toFixed(1)}" cy="${yOp.toFixed(1)}" r="${expanded ? 4.5 : 3.5}" fill="${item.color}" stroke="#ffffff" stroke-width="1.5"/>
        `;
      } else {
        dotsSvg += `<circle cx="${xRef.toFixed(1)}" cy="${yOp.toFixed(1)}" r="${expanded ? 3.5 : 2.7}" fill="${item.color}" stroke="#ffffff" stroke-width="1.1"/>`;
      }
    }
  });

  const faultPillFont = Number(((expanded ? 10 : 7.5) * svgFontScale).toFixed(2));
  const faultPillW = Math.ceil(refInfo.label.length * (expanded ? 5.8 : 4.4) * svgFontScale + (expanded ? 12 : 8));
  const faultPillH = Math.round((expanded ? 16 : 12) * svgFontScale);
  const faultPillX = Math.max(pLeft + 2, Math.min((expanded ? pRight : W - 40) - faultPillW, xRef - faultPillW / 2));
  const faultPillY = Math.max(2, Math.floor((pTop - faultPillH) * 0.45));

  const axisTitleX = (pLeft + pRight) / 2;
  const axisTitleX_Y = H - Math.round((expanded ? 11 : 7) * (0.85 + 0.15 * svgFontScale));
  const axisTitleY_X = expanded ? 16 : 11;
  const axisTitleY_Y = (pTop + pBottom) / 2;

  if (options && options.metaOut) {
    options.metaOut.pLeft = pLeft;
    options.metaOut.pRight = pRight;
    options.metaOut.pTop = pTop;
    options.metaOut.pBottom = pBottom;
    options.metaOut.isGround = displayIsGround;
    options.metaOut.expanded = expanded;
    options.metaOut.series = hoverSeries;
  }

  return `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" style="font-family: inherit;">
      ${gridSvg}

      <!-- Eixos Principais -->
      <line x1="${pLeft}" y1="${pTop}" x2="${pLeft}" y2="${pBottom}" stroke="var(--border-medium)" stroke-width="${expanded ? 1.5 : 1.2}"/>
      <line x1="${pLeft}" y1="${pBottom}" x2="${pRight}" y2="${pBottom}" stroke="var(--border-medium)" stroke-width="${expanded ? 1.5 : 1.2}"/>

      <!-- Títulos dos Eixos -->
      <text x="${axisTitleX.toFixed(1)}" y="${axisTitleX_Y}" fill="var(--text-secondary)" font-size="${axisTitleFont}px" text-anchor="middle" font-weight="400">${isEn() ? 'Current (A)' : 'Corrente (A)'}</text>
      <text x="${axisTitleY_X}" y="${axisTitleY_Y.toFixed(1)}" fill="var(--text-secondary)" font-size="${axisTitleFont}px" text-anchor="middle" font-weight="400" transform="rotate(-90 ${axisTitleY_X} ${axisTitleY_Y.toFixed(1)})">${isEn() ? 'Time (s)' : 'Tempo (s)'}</text>

      <!-- Curvas do Coordenograma -->
      ${curvesSvg}

      <!-- Linha Vertical da Corrente de Falta de Referência -->
      <line x1="${xRef.toFixed(1)}" y1="${pTop}" x2="${xRef.toFixed(1)}" y2="${pBottom}" stroke="#ef4444" stroke-width="${expanded ? 1.5 : 1.2}" stroke-dasharray="${expanded ? '4,3' : '3,2'}" opacity="0.9"/>
      <rect x="${faultPillX.toFixed(1)}" y="${faultPillY}" width="${faultPillW}" height="${faultPillH}" rx="3" fill="var(--bg-card)" stroke="#ef4444" stroke-width="0.9"/>
      <text x="${(faultPillX + faultPillW / 2).toFixed(1)}" y="${(faultPillY + faultPillH * 0.72).toFixed(1)}" fill="#ef4444" font-size="${faultPillFont}px" text-anchor="middle" font-weight="600">${refInfo.label}</text>

      <!-- Badge de Corrente no Eixo X -->
      <rect x="${badgeX.toFixed(1)}" y="${badgeXTop}" width="${badgeXW}" height="${badgeXH}" rx="2.5" fill="#ef4444" opacity="0.92"/>
      <text x="${(badgeX + badgeXW / 2).toFixed(1)}" y="${(badgeXTop + badgeXH * 0.74).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${badgeFontSize}px" font-weight="500">${formattedRef}</text>

      ${dotsSvg}
      ${labelRectsSvg.join('')}
      ${buildChartHoverSvgShell(pLeft, pTop, pRight, pBottom)}
    </svg>
  `;
}

function buildCoordinogramLegendHtml(items) {
  const en = typeof isEn === 'function' && isEn();
  if (!items || !items.length) {
    return `<span class="coord-legend-empty" style="font-size:0.74rem;color:var(--text-muted);">${en ? 'No active relay curves energizing this section.' : 'Nenhum relé ativo energizando este trecho.'}</span>`;
  }
  const actingSuffix = en ? ' (Operating)' : ' (Atuante)';
  return items.map((item) => `
    <span class="coord-legend-chip${item.isPrimary ? ' is-primary' : ''}">
      <span class="coord-legend-swatch" style="border-top-color: ${item.color};"></span>
      <span>${item.displayName}${item.isPrimary ? actingSuffix : ''}</span>
    </span>
  `).join('');
}

function buildCoordinogramSummaryTableHtml(segKey, activeCurrent, isGround, faultType, displayIsGround) {
  const en = typeof isEn === 'function' && isEn();
  const { refInfo, items } = getCoordinogramDeviceSeries(segKey, displayIsGround, {
    activeCurrent,
    faultIsGround: isGround,
    faultType
  });
  const refCurrent = refInfo.current;

  if (!items.length) {
    return `<div class="coord-margin-note">${en ? 'De-energized section: no closed path from a substation reaches this segment, so upstream/isolated relays do not operate.' : 'Trecho desenergizado: não há caminho fechado de subestação até este ponto; relés isolados ou separados não atuam.'}</div>`;
  }

  const formattedRef = (refInfo.isActiveFaultMode && faultType === 'FTm') || refCurrent < 100
    ? `${fmtNum(refCurrent, 1)} A`
    : `${fmtInt(refCurrent)} A`;

  let primaryTimeMs = null;

  const rows = items.map((item) => {
    const elem = item.elem;
    const isSensitized = refCurrent > elem.pickup;
    const tMs = isSensitized ? computeRelayTotalTimeSec(elem, refCurrent) * 1000 : null;
    if (item.isPrimary) primaryTimeMs = tMs;

    const instStr = elem.inst > 0 ? `${Math.round(elem.inst)} A` : (en ? 'Block.' : 'Bloq.');
    const timeStr = tMs !== null ? `${Math.round(tMs)} ms` : (en ? 'No pickup' : 'Não sensib.');
    return `
      <tr class="${item.isPrimary ? 'coord-primary-row' : ''}">
        <td><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${item.color};margin-right:4px;"></span>${item.displayName}</td>
        <td>${elem.curve || 'MI'}</td>
        <td>${elem.pickup} A</td>
        <td>${fmtNum(elem.dial, 2)}</td>
        <td>${instStr}</td>
        <td>${timeStr}</td>
      </tr>
    `;
  }).join('');

  const primaryItem = items.find((i) => i.isPrimary) || null;
  const bkpItem = findCoordinogramBackupItem(items, primaryItem, refCurrent);
  const nearestBackup = (bkpItem && primaryTimeMs !== null)
    ? { name: bkpItem.displayName, marginMs: computeRelayTotalTimeSec(bkpItem.elem, refCurrent) * 1000 - primaryTimeMs }
    : null;

  const marginNote = nearestBackup
    ? (en
        ? `<div class="coord-margin-note">At <b>${refInfo.label} = ${formattedRef}</b>: backup <b>${nearestBackup.name}</b> has <b>Δt = ${Math.round(nearestBackup.marginMs)} ms</b>${nearestBackup.marginMs <= 65 ? ' (tight margin without GOOSE SL)' : ' on curves'}.</div>`
        : `<div class="coord-margin-note">Em <b>${refInfo.label} = ${formattedRef}</b>: retaguarda <b>${nearestBackup.name}</b> apresenta <b>Δt = ${Math.round(nearestBackup.marginMs)} ms</b>${nearestBackup.marginMs <= 65 ? ' (margem estreita sem GOOSE SL)' : ' pelas curvas'}.</div>`)
    : `<div class="coord-margin-note">${en ? 'Plotted reference:' : 'Referência plotada:'} <b>${refInfo.label} = ${formattedRef}</b>.</div>`;

  return `
    <table class="coord-summary-table">
      <thead>
        <tr>
          <th>${en ? 'Device' : 'Dispositivo'}</th>
          <th>${en ? 'Curve' : 'Curva'}</th>
          <th>Ip</th>
          <th>TD</th>
          <th>${displayIsGround ? '50N' : '50'}</th>
          <th>t (${refInfo.label})</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    ${marginNote}
  `;
}

function renderFeederCoordinogram(segKey, activeCurrent, isGround, faultType, forcedMode = null) {
  const container = document.getElementById('coordSvgContainer');
  const legendEl = document.getElementById('coordLegendContainer');
  const summaryEl = document.getElementById('coordSummaryContainer');
  if (!container) return;

  const seg = SEGMENTS_DATA[segKey];
  if (!seg) return;

  let displayMode = forcedMode || coordModeOverride || (isGround ? 'ground' : 'phase');
  if (displayMode !== 'phase' && displayMode !== 'ground') displayMode = 'phase';
  const displayIsGround = displayMode === 'ground';

  lastCoordRenderParams = { segKey, activeCurrent, isGround, faultType, displayMode };

  const { cfg, items } = getCoordinogramDeviceSeries(segKey, displayIsGround, {
    activeCurrent,
    faultIsGround: isGround,
    faultType
  });

  const btnPhase = document.getElementById('btnCoordPhase');
  const btnGround = document.getElementById('btnCoordGround');
  if (btnPhase) btnPhase.classList.toggle('active', !displayIsGround);
  if (btnGround) btnGround.classList.toggle('active', displayIsGround);

  const badge = document.getElementById('coordFeederBadge');
  if (badge) badge.textContent = `${cfg.title} · ${cfg.ref}`;

  const hoverMeta = {};
  const svgHtml = buildFeederCoordinogramSvg(lastCoordRenderParams, { expanded: false, metaOut: hoverMeta });
  container.innerHTML = svgHtml;
  if (hoverMeta.series && hoverMeta.series.length) {
    initChartHoverInteraction(container, hoverMeta);
  }
  if (legendEl) legendEl.innerHTML = buildCoordinogramLegendHtml(items);
  if (summaryEl) summaryEl.innerHTML = buildCoordinogramSummaryTableHtml(segKey, activeCurrent, isGround, faultType, displayIsGround);

  const modal = document.getElementById('tccExpandedModal');
  if (modal && modal.classList.contains('open') && expandedChartModalMode === 'coordinogram') {
    renderCoordExpandedModalContent();
  }
}

function switchCoordinogramMode(mode) {
  if (mode !== 'phase' && mode !== 'ground') return;
  coordModeOverride = mode;
  if (lastCoordRenderParams) {
    renderFeederCoordinogram(
      lastCoordRenderParams.segKey,
      lastCoordRenderParams.activeCurrent,
      lastCoordRenderParams.isGround,
      lastCoordRenderParams.faultType,
      mode
    );
  }
}

function renderCoordExpandedModalContent() {
  if (!lastCoordRenderParams) return;
  const en = typeof isEn === 'function' && isEn();
  const { segKey, activeCurrent, isGround, faultType, displayMode } = lastCoordRenderParams;
  const displayIsGround = displayMode === 'ground';
  const { cfg, seg, refInfo, items } = getCoordinogramDeviceSeries(segKey, displayIsGround, {
    activeCurrent,
    faultIsGround: isGround,
    faultType
  });
  if (!seg) return;

  const formattedRef = (refInfo.isActiveFaultMode && faultType === 'FTm') || refInfo.current < 100
    ? `${fmtNum(refInfo.current, 1)} A`
    : `${fmtInt(refInfo.current)} A`;

  const subtitleEl = document.getElementById('tccModalSubtitle');
  if (subtitleEl) {
    subtitleEl.textContent = en
      ? `${cfg.title}: Section ${seg.id} · ${displayIsGround ? 'Ground Protection (50N/51N)' : 'Phase Protection (50/51)'}`
      : `${cfg.title}: Trecho ${seg.id} · Proteção de ${displayIsGround ? 'Neutro (50N/51N)' : 'Fase (50/51)'}`;
  }

  const badgesEl = document.getElementById('tccModalBadges');
  if (badgesEl) {
    badgesEl.innerHTML = `
      <button type="button" class="geo-tab-btn ${!displayIsGround ? 'active' : ''}" onclick="switchCoordinogramMode('phase')">${en ? 'Phase (50/51)' : 'Fase (50/51)'}</button>
      <button type="button" class="geo-tab-btn ${displayIsGround ? 'active' : ''}" onclick="switchCoordinogramMode('ground')">${en ? 'Ground (50N/51N)' : 'Neutro (50N/51N)'}</button>
      <span class="tcc-badge">${cfg.ref}</span>
      <span class="tcc-badge">${refInfo.label} = ${formattedRef}</span>
    `;
  }

  const svgContainer = document.getElementById('tccExpandedSvgContainer');
  if (svgContainer) {
    const hoverMeta = {};
    const svgHtml = buildFeederCoordinogramSvg(lastCoordRenderParams, { expanded: true, metaOut: hoverMeta });
    svgContainer.innerHTML = svgHtml;
    if (hoverMeta.series && hoverMeta.series.length) {
      initChartHoverInteraction(svgContainer, hoverMeta);
    }
  }

  const legendEl = document.getElementById('tccExpandedLegend');
  if (legendEl) {
    legendEl.innerHTML = `
      <div class="tcc-modal-legend-items">${buildCoordinogramLegendHtml(items)}</div>
      <span class="tcc-modal-hover-tip">${items.length ? (en ? 'Hover any curve to inspect Relay, I & t' : 'Passe o mouse na curva para ver Relé, I e t') : ''}</span>
    `;
  }

  const summaryGridEl = document.getElementById('tccExpandedSummary');
  if (summaryGridEl) {
    if (!items.length) {
      summaryGridEl.innerHTML = `
        <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Operating:' : 'Atuante:'}</span> <span class="tcc-modal-summary-val">${en ? 'None (De-energized)' : 'Nenhum (Sem tensão)'}</span></span>
        <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Backup Margin:' : 'Retaguarda:'}</span> <span class="tcc-modal-summary-val">${en ? 'No closed supply path' : 'Sem caminho energizado'}</span></span>
        <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${refInfo.label}:</span> <span class="tcc-modal-summary-val">0 A</span></span>
      `;
      return;
    }

    const primaryItem = items.find((i) => i.isPrimary) || null;
    const primaryMs = (primaryItem && refInfo.current > primaryItem.elem.pickup)
      ? computeRelayTotalTimeSec(primaryItem.elem, refInfo.current) * 1000
      : null;
    const backupItem = findCoordinogramBackupItem(items, primaryItem, refInfo.current);
    const backupMs = backupItem
      ? computeRelayTotalTimeSec(backupItem.elem, refInfo.current) * 1000
      : null;

    const primaryStr = primaryItem
      ? `${primaryItem.displayName} (${primaryMs !== null ? `${Math.round(primaryMs)} ms` : (en ? 'No pickup' : 'Não sensib.')})`
      : (en ? 'No relay tripped' : 'Sem atuação');
    const coordStr = backupItem && primaryMs !== null
      ? `${backupItem.displayName} (${Math.round(backupMs)} ms · Δt = ${Math.round(backupMs - primaryMs)} ms)`
      : (en ? 'No upstream backup tripped' : 'Sem retaguarda sensibilizada');

    summaryGridEl.innerHTML = `
      <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Operating:' : 'Atuante:'}</span> <span class="tcc-modal-summary-val">${primaryStr}</span></span>
      <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${en ? 'Backup Margin:' : 'Retaguarda:'}</span> <span class="tcc-modal-summary-val">${coordStr}</span></span>
      <span class="tcc-modal-summary-inline"><span class="tcc-modal-summary-label">${refInfo.label}:</span> <span class="tcc-modal-summary-val">${formattedRef}</span></span>
    `;
  }
}

function openCoordinogramExpandedModal() {
  const modal = document.getElementById('tccExpandedModal');
  if (!modal || !lastCoordRenderParams) return;
  expandedChartModalMode = 'coordinogram';
  const titleEl = document.getElementById('tccModalTitle');
  if (titleEl) {
    titleEl.textContent = isEn()
      ? 'Feeder Coordinogram (Time × Current)'
      : 'Coordenograma do Alimentador (Tempo × Corrente)';
  }
  renderCoordExpandedModalContent();
  modal.classList.add('open');
  const closeBtn = document.getElementById('btnCloseTccModal');
  if (closeBtn) closeBtn.focus();
}


