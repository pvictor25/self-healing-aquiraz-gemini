/* ==========================================================================
   EXPORTACAO DE DADOS DA FALTA EM CSV E PACOTE ZIP (SEM BIBLIOTECAS EXTERNAS)
   ========================================================================== */

const ZIP_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function zipCrc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = ZIP_CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function getZipDosTimestamp(d) {
  const yr = Math.max(1980, d.getFullYear());
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((yr - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return { time, date };
}

function buildZipBlob(files) {
  const enc = new TextEncoder();
  const now = getZipDosTimestamp(new Date());
  const parts = [];
  const central = [];
  let offset = 0;

  files.forEach((f) => {
    const nameBytes = enc.encode(f.name);
    const dataBytes = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = zipCrc32(dataBytes);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 filename flag
    local.setUint16(8, 0, true);      // Store (sem compressao)
    local.setUint16(10, now.time, true);
    local.setUint16(12, now.date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, dataBytes.length, true);
    local.setUint32(22, dataBytes.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, dataBytes);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint16(10, 0, true);
    cd.setUint16(12, now.time, true);
    cd.setUint16(14, now.date, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, dataBytes.length, true);
    cd.setUint32(24, dataBytes.length, true);
    cd.setUint16(28, nameBytes.length, true);
    cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), nameBytes);

    offset += 30 + nameBytes.length + dataBytes.length;
  });

  const cdSize = central.reduce((acc, chunk) => acc + chunk.length, 0);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, files.length, true);
  eocd.setUint16(10, files.length, true);
  eocd.setUint32(12, cdSize, true);
  eocd.setUint32(16, offset, true);

  return new Blob([...parts, ...central, new Uint8Array(eocd.buffer)], { type: 'application/zip' });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function createCsvKit() {
  const en = typeof isEn === 'function' && isEn();
  const dec = en ? '.' : ',';
  const sep = dec === ',' ? ';' : ',';
  const num = (val, decimals = 1) => {
    if (val === null || val === undefined || !Number.isFinite(Number(val))) return '';
    return Number(val).toFixed(decimals).replace('.', dec);
  };
  const cell = (val) => {
    const s = (val === null || val === undefined) ? '' : String(val);
    return (s.includes(sep) || /["\n\r]/.test(s)) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const row = (arr) => arr.map(cell).join(sep);
  const table = (headers, rows) => '\uFEFF' + [row(headers), ...rows.map(row)].join('\r\n') + '\r\n';
  return { en, dec, sep, num, row, table };
}

function resolveSvgCssVarsAndDims(rawSvg, bgFill) {
  if (!rawSvg) return null;
  const rootStyle = getComputedStyle(document.documentElement);
  let text = String(rawSvg).trim();

  // Substitui variaveis CSS var(--nome) por cores resolvidas para SVG autonomo/PNG
  text = text.replace(/var\((--[a-zA-Z0-9_-]+)(?:,\s*([^)]+))?\)/g, (_, varName, fallback) => {
    const resolved = rootStyle.getPropertyValue(varName).trim();
    return resolved || (fallback ? fallback.trim() : '#0f172a');
  });

  // Remove tags de animacao que nao sao necessarias em exportacoes estaticas
  text = text.replace(/<animate[\s\S]*?\/>/g, '').replace(/<animate[\s\S]*?<\/animate>/g, '');
  text = text.replace(/<animateMotion[\s\S]*?\/>/g, '').replace(/<animateMotion[\s\S]*?<\/animateMotion>/g, '');
  text = text.replace(/<set[\s\S]*?\/>/g, '');

  const vbMatch = text.match(/viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  const wMatch = text.match(/\bwidth\s*=\s*["']([\d.]+)(?:px)?["']/i);
  const hMatch = text.match(/\bheight\s*=\s*["']([\d.]+)(?:px)?["']/i);
  const width = vbMatch ? parseFloat(vbMatch[3]) : (wMatch ? parseFloat(wMatch[1]) : 360);
  const height = vbMatch ? parseFloat(vbMatch[4]) : (hMatch ? parseFloat(hMatch[1]) : 220);

  // Garante namespace, dimensoes explicitas e fonte consistente no SVG raiz
  text = text.replace(/<svg\b([^>]*)>/i, (full, attrs) => {
    let nextAttrs = attrs;
    if (!/xmlns\s*=/.test(nextAttrs)) nextAttrs += ' xmlns="http://www.w3.org/2000/svg"';
    nextAttrs = nextAttrs.replace(/\swidth\s*=\s*["'][^"']*["']/gi, '');
    nextAttrs = nextAttrs.replace(/\sheight\s*=\s*["'][^"']*["']/gi, '');
    nextAttrs += ` width="${width}" height="${height}"`;
    if (/style\s*=\s*["']([^"']*)["']/i.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(/style\s*=\s*["']([^"']*)["']/i, (_, st) => {
        const cleaned = st.replace(/width\s*:[^;]+;?/gi, '').replace(/height\s*:[^;]+;?/gi, '').trim();
        return `style="${cleaned};font-family:'Segoe UI',Arial,sans-serif;"`;
      });
    } else {
      nextAttrs += ` style="font-family:'Segoe UI',Arial,sans-serif;"`;
    }
    return `<svg${nextAttrs}>`;
  });

  if (bgFill) {
    const bgRect = `<rect x="0" y="0" width="${width}" height="${height}" fill="${bgFill}"/>`;
    text = text.replace(/(<svg\b[^>]*>)/i, `$1${bgRect}`);
  }

  return { text, width, height };
}

function serializeLiveDiagramSvgForExport() {
  const svgElement = document.getElementById('unifilarSvg');
  if (!svgElement) return null;
  const vb = svgElement.viewBox ? svgElement.viewBox.baseVal : null;
  const width = (vb && vb.width) ? vb.width : BASE_DIAGRAM_WIDTH;
  const height = (vb && vb.height) ? vb.height : BASE_DIAGRAM_HEIGHT;
  const clone = svgElement.cloneNode(true);
  clone.querySelectorAll('animate, animateMotion, set').forEach((n) => n.remove());
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const raw = new XMLSerializer().serializeToString(clone);
  return { text: raw, width, height };
}

function svgMarkupToPngBytes(svgSpec, bgFill, scale = 2) {
  if (!svgSpec || !svgSpec.text) return Promise.resolve(null);
  const w = svgSpec.width || 600;
  const h = svgSpec.height || 400;
  const blob = new Blob([svgSpec.text], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);
        if (bgFill) {
          ctx.fillStyle = bgFill;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob(async (pngBlob) => {
          if (!pngBlob) {
            reject(new Error('Canvas PNG vazio'));
            return;
          }
          const buf = await pngBlob.arrayBuffer();
          resolve(new Uint8Array(buf));
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function buildFaultExportFileStem(segKey) {
  const safeLoc = String(segKey || 'rede').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const fType = String(selectedFaultType || '3F').toLowerCase();
  const modeTag = activeSimRibbonMode === 'manual' ? 'manual' : 'tcc';
  return `aquiraz-${modeTag}-${safeLoc}-${fType}`;
}

function collectFaultExportDataset() {
  if (!currentFaultSegment) return null;
  const kit = createCsvKit();
  const { en, num } = kit;
  const snapshot = activeSimRibbonMode === 'manual' ? (simPrePlayEquipmentSnapshot || equipmentState) : null;
  const info = typeof getActiveFaultCurrentInfo === 'function'
    ? getActiveFaultCurrentInfo(currentFaultSegment, snapshot)
    : null;
  if (!info || !info.sc || !info.sc.seg) return null;

  const { sc, activeCurrent, isGround } = info;
  const seg = sc.seg;
  const coord = evaluateProtectionCoordination(currentFaultSegment, activeCurrent, isGround, null, snapshot);
  const effectiveRelayId = coord.primaryId || seg.upstreamRelay || '21I7';
  const relay = RELAYS_DATA[effectiveRelayId] || RELAYS_DATA['21I7'];
  const shot1 = calculateRelayShotTime(effectiveRelayId, activeCurrent, isGround, relay.shots[0] || 'I');
  const elemCurveObj = isGround ? relay.ground : relay.phase;
  const relayDispName = typeof formatRelayDisplayName === 'function'
    ? formatRelayDisplayName(effectiveRelayId, coord)
    : effectiveRelayId;

  const hasReclose = Boolean(relay.shots && relay.shots.length > 1 && !seg.isBus);
  const isSL = typeof isEffectiveLogicalSelectivityEnabled === 'function' && isEffectiveLogicalSelectivityEnabled();
  const isSRA = typeof isEffectiveSelfHealingEnabled === 'function' && isEffectiveSelfHealingEnabled();
  const is50BF = typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled();
  const frac = typeof getEffectiveFaultFraction === 'function' ? getEffectiveFaultFraction(seg.id) : 1.0;

  const faultTypeNames = en
    ? { '3F': 'Three-Phase (3F)', '2F': 'Phase-to-Phase (2F)', 'FT': 'Single-Line-to-Ground (FT)', 'FTm': 'Min. Ground (FTm, Rf=100 ohm)' }
    : { '3F': 'Trifásica (3F)', '2F': 'Bifásica (2F)', 'FT': 'Fase-Terra (FT)', 'FTm': 'Fase-Terra Mínima (FTm, Rf=100 ohm)' };
  const permMap = en
    ? { permanent: 'Permanent', temp_1: 'Temp. (1st reclose)', temp_2: 'Temp. (2nd reclose)', temp_3: 'Temp. (3rd reclose)' }
    : { permanent: 'Permanente', temp_1: 'Temporária (1º religamento)', temp_2: 'Temporária (2º religamento)', temp_3: 'Temporária (3º religamento)' };

  const locationLabel = seg.isBus
    ? `${en ? (seg.labelEn || seg.feederEn) : (seg.labelPt || seg.feeder)} (0 km)`
    : (activeSimRibbonMode === 'manual'
        ? `${seg.id} · ${seg.feeder} (${num(frac * 100, 1)}% · ${num((seg.length * frac) / 1000, 3)} km)`
        : `${seg.id} · ${seg.feeder} (100% · ${num(seg.length / 1000, 3)} km)`);

  const curveCode = elemCurveObj.curve === 'NI'
    ? (en ? 'IEC SI' : 'IEC NI')
    : (en ? 'IEC VI' : 'IEC MI');

  const simStatusLabel = flisrCompleted
    ? (en ? 'Restored (Self-Healing completed)' : 'Recomposto (Self-Healing concluído)')
    : (faultClearedByReclose
        ? (en ? 'Cleared by auto-reclosing' : 'Extinta por religamento automático')
        : (simState === 'completed'
            ? (en ? 'Simulation completed (Lockout)' : 'Simulação concluída (Bloqueio)')
            : (en ? 'Ready / Pre-simulation snapshot' : 'Pronto / Estado pré-simulação')));

  const summary = [
    [en ? 'Simulator' : 'Simulador', 'SE Aquiraz Self-Healing (Gemini)'],
    [en ? 'Generated at' : 'Gerado em', new Date().toLocaleString(en ? 'en-US' : 'pt-BR')],
    [en ? 'Operation Mode' : 'Modo de Operação', activeSimRibbonMode === 'manual' ? (en ? 'Manual Insertion' : 'Inserção Manual') : (en ? 'Thesis Faults (TCC)' : 'Faltas do TCC')],
    [en ? 'Simulation State' : 'Estado da Simulação', simStatusLabel],
    [en ? 'Fault Location' : 'Ponto da Falta', locationLabel],
    [en ? 'Fault Type' : 'Tipo de Falta', faultTypeNames[selectedFaultType] || selectedFaultType],
    [en ? 'Fault Regime' : 'Regime da Falta', permMap[faultPermanenceMode] || faultPermanenceMode],
    [en ? 'Logical Selectivity (GOOSE)' : 'Seletividade Lógica (GOOSE)', isSL ? (en ? 'Enabled' : 'Ativada') : (en ? 'Disabled' : 'Desativada')],
    [en ? 'Self-Healing (FLISR)' : 'Self-Healing (SRA)', isSRA ? (en ? 'Enabled' : 'Ativado') : (en ? 'Disabled' : 'Desativado')],
    [en ? 'Breaker Failure (50BF)' : 'Falha de Disjuntor (50BF)', is50BF ? (en ? 'Enabled (BFD = 200 ms)' : 'Ativada (BFD = 200 ms)') : (en ? 'Disabled' : 'Desativada')],
    [en ? 'Active Supply Source' : 'Fonte Supridora', sc.energized ? `SE ${sc.source || seg.normalSource || 'AQZ'}` : (en ? 'De-energized' : 'Sem alimentação')],
    ['Thevenin Z1 (pu)', sc.energized ? `${num(sc.r1, 4)} + j${num(sc.x1, 4)}` : '—'],
    ['Thevenin Z0 (pu)', sc.energized ? `${num(sc.r0, 4)} + j${num(sc.x0, 4)}` : '—'],
    [en ? 'Active Fault Current (A)' : 'Corrente de Falta Ativa (A)', sc.energized ? num(activeCurrent, 1) : '0'],
    [en ? 'Primary IED' : 'IED Primário', sc.energized ? `SEL 751 (${relayDispName})` : '—'],
    [en ? 'Curve / Time Dial' : 'Curva / Dial (TD)', `${curveCode} (TD = ${num(elemCurveObj.dial, 2)})`],
    [en ? 'Pickup Ip (A)' : 'Pickup Ip (A)', num(shot1.pickup, 1)],
    [en ? 'Multiple M (I / Ip)' : 'Múltiplo M (I / Ip)', sc.energized ? num(shot1.multiple, 2) : '—'],
    [en ? 'Reclosing Cycle (79)' : 'Ciclo de Religamento (79)', hasReclose ? `${relay.cycle} (td = ${num(relay.deadTime, 1)} s)` : (en ? '1I (No reclose)' : '1I (Sem religamento)')],
    [en ? '1st Trip Element' : 'Elemento 1ª Abertura', (!sc.energized || coord.unpickup) ? (en ? 'No trip' : 'Sem atuação') : shot1.shortCode],
    [en ? '1st Trip Curve/Def. (ms)' : 'Tempo Curva/Def. 1ª Abertura (ms)', (!sc.energized || coord.unpickup) ? '—' : num(shot1.curveTimeMs, 1)],
    [en ? '1st Trip Total (+13+50 ms)' : 'Tempo Total 1ª Abertura (+13+50 ms)', (!sc.energized || coord.unpickup) ? '—' : num(shot1.totalTimeMs, 1)]
  ];

  // Referencia Tab. 4.7 (inclui Barra AQZ para exportacao)
  const busAqzBench = { i3f: 9419.4, i2f: 8157.4, ift: 10175.6, iftm: 79.7 };
  const benchRef = seg.bench || (seg.id === 'BUS_AQZ' ? busAqzBench : null);
  const scTypes = [
    { code: '3F', calc: sc.i3f, ref: benchRef ? benchRef.i3f : null, dec: 1 },
    { code: '2F', calc: sc.i2f, ref: benchRef ? benchRef.i2f : null, dec: 1 },
    { code: 'FT', calc: sc.ift, ref: benchRef ? benchRef.ift : null, dec: 1 },
    { code: 'FTm', calc: sc.iftm, ref: benchRef ? benchRef.iftm : null, dec: 1 }
  ];

  const shortCircuits = scTypes.map((item) => {
    const cVal = sc.energized ? item.calc : 0;
    const devPct = (sc.energized && item.ref) ? ((cVal - item.ref) / item.ref) * 100 : null;
    return [
      item.code,
      num(cVal, item.dec),
      item.ref !== null ? num(item.ref, item.dec) : '—',
      devPct !== null ? `${devPct >= 0 ? '+' : ''}${num(devPct, 3)}%` : '—',
      item.code === selectedFaultType ? (en ? 'Yes' : 'Sim') : (en ? 'No' : 'Não')
    ];
  });

  // Reles na cadeia a montante
  const rawChain = typeof getUpstreamRelayChain === 'function'
    ? getUpstreamRelayChain(seg.id, snapshot)
    : [effectiveRelayId];
  const seenRelays = new Set();
  const chainMapped = [];
  rawChain.forEach((rawId) => {
    const rid = (rawId === 'TR1') ? '01Z1' : ((rawId === 'TR2') ? '01Z2' : rawId);
    if (!seenRelays.has(rid)) {
      seenRelays.add(rid);
      chainMapped.push(rid);
    }
  });
  if (!seenRelays.has(effectiveRelayId)) {
    chainMapped.unshift(effectiveRelayId);
  }

  const relays = chainMapped.map((rid) => {
    const r = RELAYS_DATA[rid];
    if (!r) return null;
    const el = isGround ? r.ground : r.phase;
    const sh = calculateRelayShotTime(rid, activeCurrent, isGround, (r.shots && r.shots[0]) || 'I');
    const cName = el.curve === 'NI' ? (en ? 'IEC SI' : 'IEC NI') : (en ? 'IEC VI' : 'IEC MI');
    const role = rid === effectiveRelayId
      ? (en ? 'Primary' : 'Primário')
      : (en ? 'Backup' : 'Retaguarda');
    return [
      r.label || rid,
      role,
      r.cycle || '1I',
      num(r.deadTime || 0, 1),
      cName,
      num(r.phase.pickup, 1),
      num(r.phase.dial, 2),
      num(r.phase.inst, 1),
      num((r.phase.instDelay || 0.05) * 1000, 0),
      num(r.ground.pickup, 1),
      num(r.ground.dial, 2),
      num(r.ground.inst, 1),
      sc.energized ? num(activeCurrent / el.pickup, 2) : '—',
      (!sc.energized || sh.unpickup) ? '—' : sh.shortCode,
      (!sc.energized || sh.unpickup) ? '—' : num(sh.curveTimeMs, 1),
      (!sc.energized || sh.unpickup) ? '—' : num(sh.totalTimeMs, 1)
    ];
  }).filter(Boolean);

  // Sequencia completa de disparos do rele primario
  const shotsModes = relay.shots || ['I'];
  const shots = shotsModes.map((mode, idx) => {
    const sh = calculateRelayShotTime(effectiveRelayId, activeCurrent, isGround, mode);
    const isLast = idx === shotsModes.length - 1;
    const deadAfter = (!hasReclose || isLast) ? 'Lockout' : `${num(relay.deadTime, 1)} s`;
    return [
      String(idx + 1),
      mode === 'I' ? (en ? 'Instantaneous (I)' : 'Instantâneo (I)') : (en ? 'Timed (T)' : 'Temporizado (T)'),
      (!sc.energized || sh.unpickup) ? (en ? 'No trip' : 'Sem atuação') : sh.shortCode,
      (!sc.energized || sh.unpickup) ? '—' : num(sh.curveTimeMs, 1),
      (!sc.energized || sh.unpickup) ? '—' : num(sh.totalTimeMs, 1),
      deadAfter
    ];
  });

  // Estado eletrico atual de todos os 16 trechos
  const zoneStates = typeof computeZoneElectricalStates === 'function' ? computeZoneElectricalStates() : {};
  const flowData = typeof computeSegmentCurrentFlows === 'function' ? computeSegmentCurrentFlows() : { byZone: {} };
  const stateLabels = en
    ? { energized: 'Energized', recomposed: 'Restored (FLISR)', faulted: 'Faulted', deenergized: 'De-energized' }
    : { energized: 'Energizado', recomposed: 'Recomposto (SRA)', faulted: 'Em Curto', deenergized: 'Sem Tensão' };

  const segments = Object.keys(SEGMENTS_DATA).map((sid) => {
    const s = SEGMENTS_DATA[sid];
    const st = zoneStates[sid] || 'energized';
    const fInfo = (flowData.byZone && flowData.byZone[sid]) || { current: s.load, fedBy: s.normalSource, isFaultFlow: false };
    const curVal = st === 'deenergized' ? 0 : (fInfo.current || 0);
    const occPct = (s.amp > 0) ? (curVal / s.amp) * 100 : 0;
    return [
      sid,
      s.feeder,
      num(s.length, 0),
      s.cable,
      stateLabels[st] || st,
      fInfo.fedBy ? `SE ${fInfo.fedBy}` : '—',
      num(s.load, 1),
      num(curVal, 1),
      num(s.amp, 0),
      num(occPct, 1)
    ];
  });

  // Estado atual das chaves e disjuntores
  const switches = [];
  if (Array.isArray(transformerState)) {
    transformerState.forEach((tr) => {
      switches.push([`${tr.id}_L (${tr.hvBreaker})`, tr.leftSwitchState === 'closed' ? (en ? 'Closed (NC)' : 'Fechada (NF)') : (en ? 'Open (NO)' : 'Aberta (NA)'), '—']);
      const badgeR = (typeof activeRelayBadges !== 'undefined' && (activeRelayBadges[tr.mvBreaker] || activeRelayBadges[`${tr.id}_R`])) || null;
      switches.push([`${tr.id}_R (${tr.mvBreaker})`, tr.rightSwitchState === 'closed' ? (en ? 'Closed (NC)' : 'Fechada (NF)') : (en ? 'Open (NO)' : 'Aberta (NA)'), badgeR ? badgeR.text : '—']);
    });
  }
  if (Array.isArray(equipmentState)) {
    equipmentState.forEach((eq) => {
      const badgeEq = (typeof activeRelayBadges !== 'undefined' && activeRelayBadges[eq.id]) || null;
      switches.push([eq.id, eq.state === 'closed' ? (en ? 'Closed (NC)' : 'Fechada (NF)') : (en ? 'Open (NO)' : 'Aberta (NA)'), badgeEq ? badgeEq.text : '—']);
    });
  }

  const rawJson = {
    simulator: 'SE Aquiraz Self-Healing (Gemini)',
    generatedAt: new Date().toISOString(),
    mode: activeSimRibbonMode,
    simState,
    flisrCompleted: Boolean(flisrCompleted),
    faultClearedByReclose: Boolean(faultClearedByReclose),
    fault: {
      targetId: seg.id,
      isBus: Boolean(seg.isBus),
      type: selectedFaultType,
      permanence: faultPermanenceMode,
      fraction: frac,
      distanceMeters: seg.isBus ? 0 : Math.round(seg.length * frac),
      energized: Boolean(sc.energized),
      supplySource: sc.energized ? sc.source : null,
      z1Pu: sc.energized ? [Number(sc.r1.toFixed(6)), Number(sc.x1.toFixed(6))] : null,
      z0Pu: sc.energized ? [Number(sc.r0.toFixed(6)), Number(sc.x0.toFixed(6))] : null,
      activeCurrentA: sc.energized ? Number(activeCurrent.toFixed(2)) : 0,
      shortCircuitsA: sc.energized ? {
        i3f: Number(sc.i3f.toFixed(2)),
        i2f: Number(sc.i2f.toFixed(2)),
        ift: Number(sc.ift.toFixed(2)),
        iftm: Number(sc.iftm.toFixed(2))
      } : null,
      referenceTab47A: benchRef
    },
    protectionOptions: {
      logicalSelectivity: isSL,
      selfHealing: isSRA,
      breakerFailure50BF: is50BF
    },
    primaryRelay: {
      id: effectiveRelayId,
      displayName: relayDispName,
      cycle: relay.cycle,
      deadTimeSec: relay.deadTime,
      firstShot: shot1
    }
  };

  return {
    kit,
    seg,
    activeCurrent,
    isGround,
    summary,
    shortCircuits,
    relays,
    shots,
    segments,
    switches,
    rawJson
  };
}

function setFaultExportBusyState(isBusy) {
  const btnCsv = document.getElementById('btnExportFaultCsv');
  const btnZip = document.getElementById('btnExportFaultZip');
  if (btnCsv) btnCsv.disabled = isBusy;
  if (btnZip) btnZip.disabled = isBusy;
}

function exportFaultResultsCsv() {
  const D = collectFaultExportDataset();
  if (!D) return;
  const { en, row } = D.kit;
  const lines = [
    '\uFEFF' + row([en ? 'FAULT SUMMARY' : 'RESUMO DA FALTA']),
    ...D.summary.map(row),
    '',
    row([en ? 'SHORT-CIRCUIT CURRENTS AT FAULT POINT (A)' : 'CORRENTES DE CURTO-CIRCUITO NO PONTO (A)']),
    row([en ? 'Type' : 'Tipo', en ? 'Calculated (A)' : 'Calculado (A)', en ? 'Thesis Tab 4.7 (A)' : 'TCC Tab 4.7 (A)', en ? 'Deviation (%)' : 'Desvio (%)', en ? 'Active' : 'Ativa']),
    ...D.shortCircuits.map(row),
    '',
    row([en ? 'PROTECTION RELAY CHAIN' : 'CADEIA DE PROTEÇÃO (RELÉS A MONTANTE)']),
    row([en ? 'Relay' : 'Relé', en ? 'Role' : 'Função', en ? 'Cycle' : 'Ciclo', en ? 'Dead (s)' : 'Morto (s)', en ? 'Curve' : 'Curva', 'Ip Fase (A)', 'TD Fase', '50 Fase (A)', '50 Delay (ms)', 'Ip Terra (A)', 'TD Terra', '50N (A)', 'M (I/Ip)', 'Elem.', en ? 'Curve (ms)' : 'Curva (ms)', en ? 'Total (ms)' : 'Total (ms)']),
    ...D.relays.map(row),
    '',
    row([en ? 'PRIMARY RELAY TRIP SEQUENCE' : 'SEQUÊNCIA DE DISPAROS DO RELÉ PRIMÁRIO']),
    row([en ? 'Shot' : 'Abertura', en ? 'Mode' : 'Modo', en ? 'Element' : 'Elemento', en ? 'Curve/Def (ms)' : 'Curva/Def (ms)', en ? 'Total (ms)' : 'Total (ms)', en ? 'Next Dead Time' : 'Tempo Morto Seguinte']),
    ...D.shots.map(row),
    '',
    row([en ? 'NETWORK SECTIONS STATUS' : 'ESTADO DOS TRECHOS DA REDE']),
    row([en ? 'Section' : 'Trecho', en ? 'Feeder' : 'Alimentador', en ? 'Length (m)' : 'Extensão (m)', en ? 'Conductor' : 'Cabo', en ? 'Status' : 'Estado', en ? 'Supply' : 'Suprimento', en ? 'Nominal Load (A)' : 'Carga Nominal (A)', en ? 'Current Flow (A)' : 'Fluxo Atual (A)', en ? 'Ampacity (A)' : 'Ampacidade (A)', en ? 'Usage (%)' : 'Ocupação (%)']),
    ...D.segments.map(row)
  ];

  const stem = buildFaultExportFileStem(D.seg.id);
  triggerBlobDownload(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }), `${stem}.csv`);
}

async function exportFaultResultsZip() {
  const D = collectFaultExportDataset();
  if (!D) return;

  setFaultExportBusyState(true);
  try {
    const { en, table } = D.kit;
    const stem = buildFaultExportFileStem(D.seg.id);
    const files = [];
    const addFile = (name, data) => files.push({ name: `${stem}/${name}`, data });

    addFile(en ? 'summary.csv' : 'resumo.csv', table([en ? 'Item' : 'Item', en ? 'Value' : 'Valor'], D.summary));
    addFile(
      en ? 'short_circuits.csv' : 'curtos_no_ponto.csv',
      table([en ? 'Type' : 'Tipo', en ? 'Calculated (A)' : 'Calculado (A)', en ? 'Thesis Tab 4.7 (A)' : 'TCC Tab 4.7 (A)', en ? 'Deviation (%)' : 'Desvio (%)', en ? 'Active' : 'Ativa'], D.shortCircuits)
    );
    addFile(
      en ? 'protection_relays.csv' : 'reles_protecao.csv',
      table([en ? 'Relay' : 'Relé', en ? 'Role' : 'Função', en ? 'Cycle' : 'Ciclo', en ? 'Dead (s)' : 'Morto (s)', en ? 'Curve' : 'Curva', 'Ip Fase (A)', 'TD Fase', '50 Fase (A)', '50 Delay (ms)', 'Ip Terra (A)', 'TD Terra', '50N (A)', 'M (I/Ip)', 'Elem.', en ? 'Curve (ms)' : 'Curva (ms)', en ? 'Total (ms)' : 'Total (ms)'], D.relays)
    );
    addFile(
      en ? 'relay_shots.csv' : 'disparos_rele.csv',
      table([en ? 'Shot' : 'Abertura', en ? 'Mode' : 'Modo', en ? 'Element' : 'Elemento', en ? 'Curve/Def (ms)' : 'Curva/Def (ms)', en ? 'Total (ms)' : 'Total (ms)', en ? 'Next Dead Time' : 'Tempo Morto Seguinte'], D.shots)
    );
    addFile(
      en ? 'network_sections.csv' : 'trechos_rede.csv',
      table([en ? 'Section' : 'Trecho', en ? 'Feeder' : 'Alimentador', en ? 'Length (m)' : 'Extensão (m)', en ? 'Conductor' : 'Cabo', en ? 'Status' : 'Estado', en ? 'Supply' : 'Suprimento', en ? 'Nominal Load (A)' : 'Carga Nominal (A)', en ? 'Current Flow (A)' : 'Fluxo Atual (A)', en ? 'Ampacity (A)' : 'Ampacidade (A)', en ? 'Usage (%)' : 'Ocupação (%)'], D.segments)
    );
    addFile(
      en ? 'switches_status.csv' : 'chaves_manobra.csv',
      table([en ? 'Switch / Breaker' : 'Chave / Disjuntor', en ? 'State' : 'Estado', en ? 'Relay Flag' : 'Sinalização'], D.switches)
    );

    const chartBg = (typeof THEME_TOKENS !== 'undefined' && THEME_TOKENS[currentTheme])
      ? THEME_TOKENS[currentTheme].viewportBg
      : '#ffffff';

    const svgEntries = [];
    const diagramSpec = serializeLiveDiagramSvgForExport();
    if (diagramSpec) {
      svgEntries.push({ base: en ? 'single_line_diagram' : 'diagrama_unifilar', spec: diagramSpec, bg: chartBg });
    }

    if (typeof buildRelayTccSvg === 'function') {
      const tccRaw = buildRelayTccSvg({
        segKey: D.seg.id,
        activeCurrent: D.activeCurrent,
        isGround: D.isGround,
        faultType: selectedFaultType
      }, { expanded: true });
      const tccSpec = resolveSvgCssVarsAndDims(tccRaw, chartBg);
      if (tccSpec) svgEntries.push({ base: en ? 'relay_tcc_curve' : 'curva_rele_tcc', spec: tccSpec, bg: chartBg });
    }

    if (typeof buildFeederCoordinogramSvg === 'function') {
      ['phase', 'ground'].forEach((dispMode) => {
        const cRaw = buildFeederCoordinogramSvg({
          segKey: D.seg.id,
          activeCurrent: D.activeCurrent,
          isGround: D.isGround,
          faultType: selectedFaultType,
          displayMode: dispMode
        }, { expanded: true });
        const cSpec = resolveSvgCssVarsAndDims(cRaw, chartBg);
        if (cSpec) {
          const fname = dispMode === 'phase'
            ? (en ? 'coordinogram_phase' : 'coordenograma_fase')
            : (en ? 'coordinogram_ground' : 'coordenograma_neutro');
          svgEntries.push({ base: fname, spec: cSpec, bg: chartBg });
        }
      });
    }

    let geoRaw = null;
    if (D.seg.isBus && typeof getBusbarGeometrySvg === 'function') {
      geoRaw = getBusbarGeometrySvg(D.seg);
    } else if (typeof activeGeoStructureType !== 'undefined' && activeGeoStructureType === 'spacer' && typeof getSpacerCableSvg === 'function') {
      geoRaw = getSpacerCableSvg(D.seg);
    } else if (typeof getCruzetaN1Svg === 'function') {
      geoRaw = getCruzetaN1Svg(D.seg);
    }
    const geoSpec = resolveSvgCssVarsAndDims(geoRaw, '#ffffff');
    if (geoSpec) {
      svgEntries.push({ base: en ? 'section_geometry' : 'geometria_trecho', spec: geoSpec, bg: '#ffffff' });
    }

    for (let i = 0; i < svgEntries.length; i++) {
      const item = svgEntries[i];
      addFile(`${item.base}.svg`, item.spec.text);
      try {
        const pngBytes = await svgMarkupToPngBytes(item.spec, item.bg, 2);
        if (pngBytes) addFile(`${item.base}.png`, pngBytes);
      } catch (pngErr) {
        console.warn('Falha ao converter SVG para PNG na exportacao ZIP:', item.base, pngErr);
      }
    }

    addFile(en ? 'summary.json' : 'resumo.json', JSON.stringify(D.rawJson, null, 2));

    const readmeLines = [
      en ? 'SE Aquiraz Self-Healing (Gemini) - Fault Export Package' : 'SE Aquiraz Self-Healing (Gemini) - Pacote de Resultados da Falta',
      '',
      en ? 'Generated files:' : 'Arquivos incluídos neste pacote:',
      ...files.map((f) => `- ${f.name.split('/').slice(1).join('/')}`),
      '',
      en
        ? 'CSV tables use UTF-8 BOM and locale decimal/column separators for direct opening in Excel/Calc.'
        : 'As tabelas CSV utilizam BOM UTF-8 e separador ";" com vírgula decimal para abertura direta no Excel/Calc.',
      en
        ? 'Figures are exported in both vector SVG and high-resolution (2x) raster PNG formats.'
        : 'As figuras estão disponíveis em formato vetorial SVG e imagem PNG em alta resolução (2x).'
    ];
    files.unshift({
      name: `${stem}/${en ? 'readme.txt' : 'leiame.txt'}`,
      data: '\uFEFF' + readmeLines.join('\r\n') + '\r\n'
    });

    const zipBlob = buildZipBlob(files);
    triggerBlobDownload(zipBlob, `${stem}.zip`);
  } finally {
    setFaultExportBusyState(false);
  }
}
