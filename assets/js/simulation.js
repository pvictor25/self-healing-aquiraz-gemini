function clearSimulationTimers() {
  activeSimulationTimers.forEach((t) => clearTimeout(t));
  activeSimulationTimers = [];
  if (activeIntervalTimer) {
    clearInterval(activeIntervalTimer);
    activeIntervalTimer = null;
  }
  simVisualPauseUntil = 0;
  simPauseRemainingMs = 0;
}

function setStepCardState(stepNum, state, tagText, descText) {
  const card = document.getElementById(`stepCard${stepNum}`);
  const tag = document.getElementById(`stepTag${stepNum}`);
  const desc = document.getElementById(`stepDesc${stepNum}`);
  if (card) {
    card.className = 'didactic-step-card';
    if (state === 'active') card.classList.add('step-active');
    if (state === 'done') card.classList.add('step-done');
  }
  if (tag) tag.textContent = tagText;
  if (desc) {
    if (descText) {
      desc.innerHTML = descText;
      desc.style.display = 'block';
    } else {
      desc.innerHTML = '';
      desc.style.display = 'none';
    }
  }
}

/* ==========================================================================
   6. SEQUENCIA EM TEMPO REAL PARAMETRIZADO (ANSI 79 + FLISR) & REPRODUCAO
   ========================================================================== */
function getEffectiveRelayIdForSegment(segKey, eqSnapshot = null) {
  if (activeSimRibbonMode === 'manual' && typeof traceEnergizedPathToSegment === 'function') {
    const path = traceEnergizedPathToSegment(segKey, eqSnapshot || simPrePlayEquipmentSnapshot || equipmentState);
    if (path.energized && path.relayIds.length > 0) {
      return path.relayIds[0];
    }
  }
  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  return (seg && seg.upstreamRelay) ? seg.upstreamRelay : '21I7';
}

function resolveTemporaryClearancePlan(segKey, actingRelayId) {
  const is50BF = typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled();
  const relay = RELAYS_DATA[actingRelayId] || RELAYS_DATA['21I7'];
  const shotsModes = relay.shots || ['I', 'I', 'T', 'T'];
  const numShots = shotsModes.length;
  const numRecloses = Math.max(0, numShots - 1);
  const reqClear = typeof getRequestedTempClearAfterShots === 'function'
    ? getRequestedTempClearAfterShots()
    : null;
  const clearsAtRecloseNum = (!is50BF && reqClear !== null && numRecloses >= reqClear)
    ? reqClear
    : null;
  const exceededCycle = !is50BF && reqClear !== null && numRecloses < reqClear;
  return {
    is50BF,
    reqClear,
    numShots,
    numRecloses,
    clearsAtRecloseNum,
    exceededCycle
  };
}

function updateDidacticCardsLayout(segKey, actingRelayId = null) {
  const en = typeof isEn === 'function' && isEn();
  const card1Title = document.getElementById('stepTitle1');
  const card2Title = document.getElementById('stepTitle2');
  const card3Title = document.getElementById('stepTitle3');
  const card4Title = document.getElementById('stepTitle4');
  const card2 = document.getElementById('stepCard2');

  const is50BF = typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled();
  if (is50BF) {
    if (card2) card2.style.display = '';
    if (card1Title) card1Title.textContent = en ? '1. Detection & TRIP (50/51)' : '1. Detecção e TRIP (50/51)';
    if (card2Title) card2Title.textContent = en ? '2. Breaker Failure (50BF)' : '2. Falha de Disjuntor (50BF)';
    if (card3Title) card3Title.textContent = en ? '3. Fault Isolation' : '3. Isolamento da Falta';
    if (card4Title) card4Title.textContent = en ? '4. Restoration (FLISR)' : '4. Recomposição (SRA)';
    return;
  }

  const relayId = actingRelayId || getEffectiveRelayIdForSegment(segKey);
  const relay = RELAYS_DATA[relayId] || RELAYS_DATA['21I7'];
  const numShots = relay.shots ? relay.shots.length : 4;
  const hasReclose = numShots > 1;

  if (!hasReclose) {
    // Disparo único 1I sem religamento automático (ex: RS3 nos trechos T3/T4, RS7 nos trechos T15/T16)
    if (card2) card2.style.display = 'none';
    if (card1Title) card1Title.textContent = en ? '1. Detection & Trip (50/51)' : '1. Detecção e Abertura (50/51)';
    if (card3Title) card3Title.textContent = en ? '2. Fault Isolation' : '2. Isolamento da Falta';
    if (card4Title) card4Title.textContent = en ? '3. Restoration (FLISR)' : '3. Recomposição (SRA)';
  } else {
    // Ciclos com religamento automático (1I+2T, 3I ou 2I)
    if (card2) card2.style.display = '';
    if (card1Title) card1Title.textContent = en ? '1. Fault Detection (50/51)' : '1. Detecção da Falta (50/51)';
    if (card2Title) card2Title.textContent = en ? '2. Reclosing Cycle (79)' : '2. Ciclo de Religamento (79)';
    if (card3Title) card3Title.textContent = en ? '3. Fault Isolation' : '3. Isolamento da Falta';
    if (card4Title) card4Title.textContent = en ? '4. Restoration (FLISR)' : '4. Recomposição (SRA)';
  }
}

function setTimelineConnectorState(state) {
  const conn = document.getElementById('timelineConn1to2');
  if (!conn) return;
  if (state === 'deadtime') {
    conn.setAttribute('class', 'timeline-connector-track conn-deadtime');
  } else if (state === 'done') {
    conn.setAttribute('class', 'timeline-connector-track conn-done');
  } else if (state === 'active') {
    conn.setAttribute('class', 'timeline-connector-track conn-active');
  } else {
    conn.setAttribute('class', 'timeline-connector-track');
  }
}

function createTimelinePointElement(pDef) {
  const pill = document.createElement('div');
  pill.id = `timelinePoint${pDef.num}`;
  let cls = 'reclose-pill';
  if (pDef.disabled) cls += ' pill-disabled';
  else if (pDef.unreached) cls += ' pill-unreached';
  pill.className = cls;

  const trackHtml = `
    <div class="timeline-track-wrap">
      <div class="timeline-line timeline-line-left" style="visibility:${pDef.leftVis};"></div>
      <div class="timeline-node">${pDef.num}</div>
      <div class="timeline-line timeline-line-right" style="visibility:${pDef.rightVis};"></div>
    </div>
  `;
  const textHtml = `
    <div class="timeline-step-badge" title="${pDef.title}">
      <div class="timeline-step-title" title="${pDef.title}">${pDef.title}</div>
      <div id="pointSub${pDef.num}" class="timeline-step-time" title="${pDef.sub}">${pDef.sub}</div>
    </div>
  `;

  pill.innerHTML = pDef.textPos === 'top'
    ? textHtml + trackHtml
    : trackHtml + textHtml;

  return pill;
}

function build50BFTimelinePills(container, actingRelayId, backup, shot1Ms) {
  const en = typeof isEn === 'function' && isEn();
  const backupLbl = backup ? backup.displayName : (en ? 'Backup' : 'Retag.');
  const pointsDef = [
    {
      num: 1,
      title: `TRIP ${actingRelayId}`,
      sub: `${Math.round(shot1Ms || 100)} ms (52A=1)`,
      disabled: false,
      leftVis: 'hidden',
      rightVis: 'visible',
      textPos: 'top'
    },
    {
      num: 2,
      title: en ? '50BF Timer' : 'Temporiz. 50BF',
      sub: 'BFD = 200 ms',
      disabled: false,
      leftVis: 'visible',
      rightVis: 'visible',
      textPos: 'top'
    },
    {
      num: 3,
      title: 'GOOSE BFT',
      sub: 'REMTRIP (VB002)',
      disabled: false,
      leftVis: 'visible',
      rightVis: 'visible',
      textPos: 'top'
    },
    {
      num: 4,
      title: en ? `Open ${backupLbl}` : `Abre ${backupLbl}`,
      sub: 'Lockout 50BF',
      disabled: false,
      leftVis: 'visible',
      rightVis: 'hidden',
      textPos: 'top'
    }
  ];
  const row = document.createElement('div');
  row.className = 'timeline-row';
  row.style.padding = '4px 0';
  pointsDef.forEach((p) => row.appendChild(createTimelinePointElement(p)));
  container.appendChild(row);
}

function applyTemporaryMaskToPoints(pointsDef, clearsAtRecloseNum) {
  if (!clearsAtRecloseNum) return;
  const en = typeof isEn === 'function' && isEn();
  const clearPointIdx = clearsAtRecloseNum * 2 + 1;
  const totalPts = pointsDef.length;
  const ordEn = (n) => (n === 1 ? '1st' : (n === 2 ? '2nd' : (n === 3 ? '3rd' : `${n}th`)));
  pointsDef.forEach((p) => {
    if (p.num === clearPointIdx) {
      p.title = en ? `${ordEn(clearsAtRecloseNum)} Reclose` : `${clearsAtRecloseNum}º Religamento`;
      p.sub = en ? 'Fault cleared' : 'Falta extinta';
    } else if (p.num > clearPointIdx) {
      p.unreached = true;
      if (p.num === totalPts) {
        p.title = en ? 'Lockout (if pers.)' : 'Bloqueio (se cont.)';
        p.sub = en ? 'Not reached' : 'Não atingido';
      } else {
        p.sub = en ? 'If persisted' : 'Se persistisse';
      }
    }
  });
}

function buildReclosePills(segKey, shotsDetails, actingRelayId = null) {
  const container = document.getElementById('recloseGridContainer');
  if (!container) return;
  container.innerHTML = '';

  const en = typeof isEn === 'function' && isEn();
  const tripWord = en ? 'Trip' : 'Abertura';
  const deadWord = en ? 'Dead Time' : 'Tempo Morto';
  const curveWord = en ? 'Curve' : 'Curva';
  const lockWord = en ? 'Lockout' : 'Bloqueio';
  const ord = (n) => (en ? (n === 1 ? '1st' : (n === 2 ? '2nd' : (n === 3 ? '3rd' : `${n}th`))) : `${n}ª`);
  const ordM = (n) => (en ? (n === 1 ? '1st' : (n === 2 ? '2nd' : (n === 3 ? '3rd' : `${n}th`))) : `${n}º`);

  const relayId = actingRelayId || getEffectiveRelayIdForSegment(segKey);
  if (typeof isEffective50BFEnabled === 'function' && isEffective50BFEnabled()) {
    const backup = typeof get50BFBackupTarget === 'function' ? get50BFBackupTarget(segKey, relayId) : null;
    const shot1Ms = shotsDetails?.[0]?.totalTimeMs || 100;
    build50BFTimelinePills(container, relayId, backup, shot1Ms);
    return;
  }

  const relay = RELAYS_DATA[relayId] || RELAYS_DATA['21I7'];
  const deadSec = relay.deadTime || 10.0;
  const numShots = shotsDetails ? shotsDetails.length : 4;
  const plan = resolveTemporaryClearancePlan(segKey, relayId);
  const clearsAt = plan.clearsAtRecloseNum;

  if (numShots <= 1) {
    // Disparo único sem ciclo de religamento (RS3, RS7)
    return;
  }

  if (numShots === 2) {
    // Ciclo 2I (ex: RS6 no trecho T14): 4 pontos em 1 linha contínua única
    const pointsDef = [
      {
        num: 1,
        title: `${ord(1)} ${tripWord}`,
        sub: `${curveWord} (${shotsDetails?.[0]?.shortCode || 'I'})`,
        disabled: false,
        leftVis: 'hidden',
        rightVis: 'visible',
        textPos: 'top'
      },
      {
        num: 2,
        title: `${ordM(1)} ${deadWord}`,
        sub: `${deadSec} s (79OI)`,
        disabled: false,
        leftVis: 'visible',
        rightVis: 'visible',
        textPos: 'top'
      },
      {
        num: 3,
        title: `${ord(2)} ${tripWord}`,
        sub: `${curveWord} (${shotsDetails?.[1]?.shortCode || 'I'})`,
        disabled: false,
        leftVis: 'visible',
        rightVis: 'visible',
        textPos: 'top'
      },
      {
        num: 4,
        title: lockWord,
        sub: 'Lockout (79)',
        disabled: false,
        leftVis: 'visible',
        rightVis: 'hidden',
        textPos: 'top'
      }
    ];

    applyTemporaryMaskToPoints(pointsDef, clearsAt);

    const row = document.createElement('div');
    row.className = 'timeline-row';
    row.style.padding = '4px 0';
    pointsDef.forEach((p) => row.appendChild(createTimelinePointElement(p)));
    container.appendChild(row);
    return;
  }

  if (numShots === 3) {
    // Ciclo 3I (ex: RS1, RS2, RS4, RS5): 6 pontos em 2 linhas de 3 pontos
    const pointsDef = [
      // Linha 1: Pontos 1 a 3 (texto acima do número)
      {
        num: 1,
        title: `${ord(1)} ${tripWord}`,
        sub: `${curveWord} (${shotsDetails?.[0]?.shortCode || 'I'})`,
        disabled: false,
        leftVis: 'hidden',
        rightVis: 'visible',
        textPos: 'top'
      },
      {
        num: 2,
        title: `${ordM(1)} ${deadWord}`,
        sub: `${deadSec} s (79OI)`,
        disabled: false,
        leftVis: 'visible',
        rightVis: 'visible',
        textPos: 'top'
      },
      {
        num: 3,
        title: `${ord(2)} ${tripWord}`,
        sub: `${curveWord} (${shotsDetails?.[1]?.shortCode || 'I'})`,
        disabled: false,
        leftVis: 'visible',
        rightVis: 'hidden',
        textPos: 'top'
      },
      // Linha 2: Pontos 4 a 6 (texto abaixo do número)
      {
        num: 4,
        title: `${ordM(2)} ${deadWord}`,
        sub: `${deadSec} s (79OI)`,
        disabled: false,
        leftVis: 'hidden',
        rightVis: 'visible',
        textPos: 'bottom'
      },
      {
        num: 5,
        title: `${ord(3)} ${tripWord}`,
        sub: `${curveWord} (${shotsDetails?.[2]?.shortCode || 'I'})`,
        disabled: false,
        leftVis: 'visible',
        rightVis: 'visible',
        textPos: 'bottom'
      },
      {
        num: 6,
        title: lockWord,
        sub: 'Lockout (79)',
        disabled: false,
        leftVis: 'visible',
        rightVis: 'hidden',
        textPos: 'bottom'
      }
    ];

    applyTemporaryMaskToPoints(pointsDef, clearsAt);

    // Linha 1 (Pontos 1 a 3)
    const row1 = document.createElement('div');
    row1.className = 'timeline-row';
    for (let i = 0; i < 3; i++) {
      row1.appendChild(createTimelinePointElement(pointsDef[i]));
    }
    container.appendChild(row1);

    // Conector ligando o Ponto 3 (coluna 3 de 3, x=83.33%) ao Ponto 4 (coluna 1 de 3, x=16.67%)
    const connWrap = document.createElement('div');
    connWrap.className = 'timeline-connector-wrap';
    connWrap.innerHTML = `
      <svg class="timeline-connector-svg" viewBox="0 0 100 14" preserveAspectRatio="none">
        <path id="timelineConn1to2" class="timeline-connector-track" d="M 83.33 0 V 3 Q 83.33 7 78.33 7 H 21.67 Q 16.67 7 16.67 11 V 14" vector-effect="non-scaling-stroke"></path>
      </svg>
    `;
    container.appendChild(connWrap);
    setTimelineConnectorState('idle');

    // Linha 2 (Pontos 4 a 6)
    const row2 = document.createElement('div');
    row2.className = 'timeline-row';
    for (let i = 3; i < 6; i++) {
      row2.appendChild(createTimelinePointElement(pointsDef[i]));
    }
    container.appendChild(row2);
    return;
  }

  // Ciclo 1I+2T (padrão 4 disparos, ex: relés da SE 21I7, 21I6, 21I5, 21I4): 8 pontos em 2 linhas de 4
  const pointsDef = [
    // Linha 1: Pontos 1 a 4 (texto acima do número)
    {
      num: 1,
      title: `${ord(1)} ${tripWord}`,
      sub: `${curveWord} (${shotsDetails?.[0]?.shortCode || 'I'})`,
      disabled: false,
      leftVis: 'hidden',
      rightVis: 'visible',
      textPos: 'top'
    },
    {
      num: 2,
      title: `${ordM(1)} ${deadWord}`,
      sub: `${deadSec} s (79OI)`,
      disabled: false,
      leftVis: 'visible',
      rightVis: 'visible',
      textPos: 'top'
    },
    {
      num: 3,
      title: `${ord(2)} ${tripWord}`,
      sub: `${curveWord} (${shotsDetails?.[1]?.shortCode || 'I'})`,
      disabled: false,
      leftVis: 'visible',
      rightVis: 'visible',
      textPos: 'top'
    },
    {
      num: 4,
      title: `${ordM(2)} ${deadWord}`,
      sub: `${deadSec} s (79OI)`,
      disabled: false,
      leftVis: 'visible',
      rightVis: 'hidden',
      textPos: 'top'
    },
    // Linha 2: Pontos 5 a 8 (texto abaixo do número)
    {
      num: 5,
      title: `${ord(3)} ${tripWord}`,
      sub: `${curveWord} (${shotsDetails?.[2]?.shortCode || 'T'})`,
      disabled: false,
      leftVis: 'hidden',
      rightVis: 'visible',
      textPos: 'bottom'
    },
    {
      num: 6,
      title: `${ordM(3)} ${deadWord}`,
      sub: `${deadSec} s (79OI)`,
      disabled: false,
      leftVis: 'visible',
      rightVis: 'visible',
      textPos: 'bottom'
    },
    {
      num: 7,
      title: `${ord(4)} ${tripWord}`,
      sub: `${curveWord} (${shotsDetails?.[3]?.shortCode || 'T'})`,
      disabled: false,
      leftVis: 'visible',
      rightVis: 'visible',
      textPos: 'bottom'
    },
    {
      num: 8,
      title: lockWord,
      sub: 'Lockout (79)',
      disabled: false,
      leftVis: 'visible',
      rightVis: 'hidden',
      textPos: 'bottom'
    }
  ];

  applyTemporaryMaskToPoints(pointsDef, clearsAt);

  // Linha 1 (Pontos 1 a 4)
  const row1 = document.createElement('div');
  row1.className = 'timeline-row';
  for (let i = 0; i < 4; i++) {
    row1.appendChild(createTimelinePointElement(pointsDef[i]));
  }
  container.appendChild(row1);

  // Conector ligando o Ponto 4 (x=87.5%) ao Ponto 5 (x=12.5%)
  const connWrap = document.createElement('div');
  connWrap.className = 'timeline-connector-wrap';
  connWrap.innerHTML = `
    <svg class="timeline-connector-svg" viewBox="0 0 100 14" preserveAspectRatio="none">
      <path id="timelineConn1to2" class="timeline-connector-track" d="M 87.5 0 V 3 Q 87.5 7 82.5 7 H 17.5 Q 12.5 7 12.5 11 V 14" vector-effect="non-scaling-stroke"></path>
    </svg>
  `;
  container.appendChild(connWrap);
  setTimelineConnectorState('idle');

  // Linha 2 (Pontos 5 a 8)
  const row2 = document.createElement('div');
  row2.className = 'timeline-row';
  for (let i = 4; i < 8; i++) {
    row2.appendChild(createTimelinePointElement(pointsDef[i]));
  }
  container.appendChild(row2);
}

function triggerGooseSlChain(segKey, ttlMs = 1800) {
  if (!isEffectiveLogicalSelectivityEnabled()) return;
  const chain = getUpstreamRelayChain(segKey);
  for (let i = 0; i < chain.length - 1; i++) {
    const fromId = mapRelayIdToSwitchId(chain[i]);
    const rawTo = chain[i + 1];
    if (rawTo === 'TR1' || rawTo === 'TR2') {
      ['01Z1', '01Z2'].forEach((busSw) => {
        emitGooseSignal(fromId, busSw, 'SL', 'SL · 3ms', ttlMs);
        activeRelayBadges[busSw] = { text: 'SL', kind: 'sl' };
      });
    } else {
      const toSw = mapRelayIdToSwitchId(rawTo);
      emitGooseSignal(fromId, toSw, 'SL', 'SL · 3ms', ttlMs);
      if (equipmentState.some((e) => e.id === toSw)) {
        activeRelayBadges[toSw] = { text: 'SL', kind: 'sl' };
      }
    }
  }
}

function formatRelayDisplayName(relayId, coord = null) {
  if (coord && coord.isBusPrimary && coord.badgeKeys && coord.badgeKeys.length > 1) {
    return coord.badgeKeys.join('/');
  }
  if (relayId === '01Z_ESB') return isEn() ? 'SE ESB (Bus)' : 'SE ESB (Barra)';
  if (relayId === '01Z_AGF') return isEn() ? 'SE AGF (Bus)' : 'SE AGF (Barra)';
  return relayId;
}

function applyTripActionFromCoord(coord, actingSwitchId, isLastShot) {
  const switchesToTrip = (coord && coord.switchesToOpen && coord.switchesToOpen.length)
    ? coord.switchesToOpen
    : [actingSwitchId];
  const badgeKeys = (coord && coord.badgeKeys && coord.badgeKeys.length)
    ? coord.badgeKeys
    : [actingSwitchId];
  switchesToTrip.forEach((sw) => {
    if (sw) setSwitchState(sw, 'open');
  });
  const badgeObj = { text: isLastShot ? (isEn() ? 'LCK' : 'BLQ') : 'TRIP', kind: isLastShot ? 'blq' : 'trip' };
  badgeKeys.forEach((bk) => {
    if (bk) activeRelayBadges[bk] = badgeObj;
  });
  if (coord && coord.busOutageSource && typeof busOutages !== 'undefined' && busOutages) {
    busOutages[coord.busOutageSource] = true;
  }
}

function buildStep1ResultDesc(seg, coord, shot, hasReclose) {
  const primaryId = (coord && coord.primaryId) ? coord.primaryId : seg.upstreamRelay;
  const primaryDisp = formatRelayDisplayName(primaryId, coord);
  if (isEffectiveLogicalSelectivityEnabled()) {
    const upstreamChain = coord && coord.chain
      ? coord.chain.slice(1).map((id) => (id === 'TR1' || id === 'TR2' ? '01Z1/01Z2' : id))
      : [];
    const slNote = upstreamChain.length
      ? (isEn()
        ? ` GOOSE SL block → <b>${upstreamChain.join(' → ')}</b>.`
        : ` Bloqueio GOOSE SL → <b>${upstreamChain.join(' → ')}</b>.`)
      : '';
    return hasReclose
      ? (isEn()
        ? `Relay <b>${primaryDisp}</b> tripped in ${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode}).${slNote}`
        : `Relé <b>${primaryDisp}</b> abriu em ${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode}).${slNote}`)
      : (isEn()
        ? `Breaker/recloser <b>${primaryDisp}</b> tripped in ${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode}). No reclosing.${slNote}`
        : `Disjuntor/religador <b>${primaryDisp}</b> abriu em ${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode}). Sem religamento.${slNote}`);
  }
  if (coord && coord.backupId && coord.backupShot) {
    if (coord.simultaneousBackups && coord.simultaneousBackups.length) {
      const backupNames = coord.simultaneousBackups.map((b) => b.relayId).join(', ');
      return isEn()
        ? `Curve Mode (no SL): <b>${primaryDisp}</b> (${shot.totalTimeMs.toFixed(0)} ms) and backup <b>${backupNames}</b> tripped together (Δt = ${Math.round(coord.marginMs)} ms).`
        : `Modo Curva (sem SL): <b>${primaryDisp}</b> (${shot.totalTimeMs.toFixed(0)} ms) e retaguarda <b>${backupNames}</b> atuaram juntos (Δt = ${Math.round(coord.marginMs)} ms).`;
    }
    if (coord.marginMs < 300) {
      return isEn()
        ? `Curve Mode (no SL): <b>${primaryDisp}</b> (${shot.totalTimeMs.toFixed(0)} ms) vs. <b>${coord.backupId}</b> (${coord.backupShot.totalTimeMs.toFixed(0)} ms) · reduced margin Δt = ${Math.round(coord.marginMs)} ms.`
        : `Modo Curva (sem SL): <b>${primaryDisp}</b> (${shot.totalTimeMs.toFixed(0)} ms) vs. <b>${coord.backupId}</b> (${coord.backupShot.totalTimeMs.toFixed(0)} ms) · margem reduzida Δt = ${Math.round(coord.marginMs)} ms.`;
    }
    return isEn()
      ? `Curve Mode (no SL): <b>${primaryDisp}</b> (${shot.totalTimeMs.toFixed(0)} ms) coordinated with <b>${coord.backupId}</b> (${coord.backupShot.totalTimeMs.toFixed(0)} ms, Δt = ${Math.round(coord.marginMs)} ms).`
      : `Modo Curva (sem SL): <b>${primaryDisp}</b> (${shot.totalTimeMs.toFixed(0)} ms) coordenado com <b>${coord.backupId}</b> (${coord.backupShot.totalTimeMs.toFixed(0)} ms, Δt = ${Math.round(coord.marginMs)} ms).`;
  }
  return isEn()
    ? `Curve Mode (no SL): <b>${primaryDisp}</b> tripped by curve in ${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode}).`
    : `Modo Curva (sem SL): <b>${primaryDisp}</b> atuou pela curva em ${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode}).`;
}

function setupReadyDidacticPanel(segKey) {
  const snapshot = activeSimRibbonMode === 'manual' ? (simPrePlayEquipmentSnapshot || equipmentState) : null;
  const info = getActiveFaultCurrentInfo(segKey, snapshot);
  if (!info) return;
  const { sc, activeCurrent, isGround } = info;
  const seg = sc.seg;
  const coord = evaluateProtectionCoordination(segKey, activeCurrent, isGround, null, snapshot);

  if (!sc.energized || !coord.primaryId) {
    updateDidacticCardsLayout(segKey, seg.upstreamRelay);
    buildReclosePills(segKey, [], seg.upstreamRelay);
    const deenergizedMsg = seg.isBus
      ? (isEn() ? 'De-energized busbar: no protection picked up.' : 'Barramento desenergizado: nenhuma proteção sensibilizada.')
      : (isEn() ? 'De-energized section: no protection picked up.' : 'Trecho desenergizado: nenhuma proteção sensibilizada.');
    setStepCardState(1, 'idle', isEn() ? 'NO SUPPLY' : 'SEM ALIMENTAÇÃO', deenergizedMsg);
    setStepCardState(2, 'idle', isEn() ? 'INACTIVE' : 'INATIVO');
    setStepCardState(3, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? 'Manual Mode: no automatic isolation.' : 'Modo Inserção Manual: sem isolamento automático.');
    setStepCardState(4, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? 'Manual Mode: no automatic restoration (FLISR).' : 'Modo Inserção Manual: sem recomposição automática (SRA).');
    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = seg.isBus
        ? (isEn() ? 'De-energized busbar: close a transformer/supply breaker to simulate.' : 'Barramento desenergizado: feche um disjuntor de suprimento para simular.')
        : (isEn() ? 'De-energized section: close a feeder switch to simulate.' : 'Trecho desenergizado: feche uma chave alimentadora para simular.');
    }
    setStatusIndicator('normal', seg.isBus
      ? (isEn() ? 'De-energized busbar: no protection picked up' : 'Barramento sem tensão: nenhuma proteção sensibilizada')
      : (isEn() ? 'De-energized section: no protection picked up' : 'Trecho sem tensão: nenhuma proteção sensibilizada'));
    const skipBtn = document.getElementById('btnSkipToEnd');
    if (skipBtn) skipBtn.disabled = true;
    return;
  }

  const actingRelayId = coord.primaryId;
  const relay = RELAYS_DATA[actingRelayId] || RELAYS_DATA['21I7'];
  const shotsModes = relay.shots || ['I', 'I', 'T', 'T'];
  const numShots = shotsModes.length;
  const hasReclose = numShots > 1;
  const plan = resolveTemporaryClearancePlan(segKey, actingRelayId);

  updateDidacticCardsLayout(segKey, actingRelayId);

  const shotsDetails = shotsModes.map((mode) =>
    calculateRelayShotTime(actingRelayId, activeCurrent, isGround, mode)
  );

  buildReclosePills(segKey, shotsDetails, actingRelayId);

  const firstShot = shotsDetails[0];
  const slActive = isEffectiveLogicalSelectivityEnabled();
  const shActive = isEffectiveSelfHealingEnabled();
  const backup50BF = plan.is50BF && typeof get50BFBackupTarget === 'function'
    ? get50BFBackupTarget(segKey, actingRelayId, snapshot)
    : null;
  const noShDesc = activeSimRibbonMode === 'manual'
    ? (isEn() ? 'Manual Mode: curve-based tripping only (no Self-Healing).' : 'Modo Inserção Manual: atuação apenas pelas curvas (sem Self-Healing).')
    : (isEn() ? 'Self-Healing disabled: no automatic isolation.' : 'Self-Healing desativado: sem isolamento automático.');
  const noShRestoreDesc = activeSimRibbonMode === 'manual'
    ? (isEn() ? 'Manual Mode: no automatic restoration (FLISR).' : 'Modo Inserção Manual: sem recomposição automática (SRA).')
    : (isEn() ? 'Self-Healing disabled: no automatic restoration.' : 'Self-Healing desativado: sem recomposição automática.');

  let step1ReadyDesc = '';
  if (coord.unpickup) {
    step1ReadyDesc = isEn()
      ? `Current (${fmtInt(activeCurrent)} A) below pickup of <b>${actingRelayId}</b>: protection did not pick up.`
      : `Corrente (${Math.round(activeCurrent)} A) abaixo do pickup de <b>${actingRelayId}</b>: proteção não sensibilizada.`;
  } else if (plan.is50BF) {
    const bkpTxt = backup50BF ? `<b>${backup50BF.displayName}</b>` : (isEn() ? 'backup' : 'retaguarda');
    step1ReadyDesc = isEn()
      ? `<b>50BF active (BFD = 200 ms):</b> IED <b>${actingRelayId}</b> will send TRIP in ${Math.round(firstShot.totalTimeMs)} ms, simulating mechanical failure (<code>52A = 1</code>) to remotely trip ${bkpTxt}.`
      : `<b>50BF ativo (BFD = 200 ms):</b> IED <b>${actingRelayId}</b> enviará TRIP em ${Math.round(firstShot.totalTimeMs)} ms, simulando falha mecânica (<code>52A = 1</code>) para disparo remoto em ${bkpTxt}.`;
  } else if (slActive) {
    const readyChainLbl = coord.chain.length > 1
      ? coord.chain.slice(1).map((id) => (id === 'TR1' || id === 'TR2' ? '01Z1/01Z2' : id)).join(' → ')
      : '';
    step1ReadyDesc = readyChainLbl
      ? (isEn()
        ? `Relay <b>${actingRelayId}</b> ready. Logical Selectivity (GOOSE SL) will send blocking to <b>${readyChainLbl}</b>.`
        : `Relé <b>${actingRelayId}</b> pronto. Seletividade Lógica (GOOSE SL) enviará bloqueio para <b>${readyChainLbl}</b>.`)
      : (isEn()
        ? `Relay <b>${actingRelayId}</b> ready with Logical Selectivity (GOOSE) active.`
        : `Relé <b>${actingRelayId}</b> pronto com Seletividade Lógica (GOOSE) ativa.`);
  } else {
    step1ReadyDesc = (coord.backupId && coord.backupShot)
      ? (isEn()
        ? `Curve Mode (no GOOSE SL): <b>${actingRelayId}</b> (${Math.round(firstShot.totalTimeMs)} ms) vs. <b>${coord.backupId}</b> (${Math.round(coord.backupShot.totalTimeMs)} ms · Δt = ${Math.round(coord.marginMs)} ms).`
        : `Modo Curva (sem GOOSE SL): <b>${actingRelayId}</b> (${Math.round(firstShot.totalTimeMs)} ms) vs. <b>${coord.backupId}</b> (${Math.round(coord.backupShot.totalTimeMs)} ms · Δt = ${Math.round(coord.marginMs)} ms).`)
      : (isEn()
        ? `Curve Mode (no GOOSE SL): tripping strictly by the parameterized curve of <b>${actingRelayId}</b> (${Math.round(firstShot.totalTimeMs)} ms).`
        : `Modo Curva (sem GOOSE SL): atuação estritamente pela curva parametrizada de <b>${actingRelayId}</b> (${Math.round(firstShot.totalTimeMs)} ms).`);
  }

  setStepCardState(
    1,
    'idle',
    coord.unpickup
      ? (isEn() ? 'NO PICKUP' : 'NÃO SENSIB.')
      : (plan.is50BF
        ? `${isEn() ? '52 FAIL' : 'FALHA 52'} (${Math.round(firstShot.totalTimeMs)} ms)`
        : `${isEn() ? 'READY' : 'PRONTO'} (${Math.round(firstShot.totalTimeMs)} ms)`),
    step1ReadyDesc
  );

  if (plan.is50BF) {
    const bkpLbl = backup50BF ? backup50BF.displayName : (isEn() ? 'Backup' : 'Retaguarda');
    setStepCardState(
      2,
      'idle',
      'BFD 200 ms',
      isEn()
        ? `Sending GOOSE <code>BFT</code> → <code>REMTRIP (VB002)</code> to <b>${bkpLbl}</b>.`
        : `Envio de GOOSE <code>BFT</code> → <code>REMTRIP (VB002)</code> para <b>${bkpLbl}</b>.`
    );
    if (shActive) {
      const actSw = coord.primarySwitchId || mapRelayIdToSwitchId(actingRelayId);
      const sraPlan = typeof getExpanded50BFSraPlan === 'function'
        ? getExpanded50BFSraPlan(segKey, actSw, backup50BF, snapshot)
        : { isolateSwitches: [], closeTieSwitches: [], restoredSources: [] };
      const isolLbl = sraPlan.isolateSwitches.length ? sraPlan.isolateSwitches.join(', ') : bkpLbl;
      setStepCardState(
        3,
        'idle',
        isEn() ? 'WAITING' : 'AGUARDANDO',
        isEn()
          ? `Expanded isolation: <b>${isolLbl}</b> (switch <b>${actSw}</b> stuck).`
          : `Isolamento expandido: <b>${isolLbl}</b> (chave <b>${actSw}</b> travada).`
      );
      setStepCardState(
        4,
        'idle',
        isEn() ? 'WAITING' : 'AGUARDANDO',
        sraPlan.closeTieSwitches.length
          ? (isEn()
            ? `FLISR support: <b>${sraPlan.closeTieSwitches.join(', ')}</b> (${sraPlan.restoredSources.join(' / ')})`
            : `Socorro SRA: <b>${sraPlan.closeTieSwitches.join(', ')}</b> (${sraPlan.restoredSources.join(' / ')})`)
          : (isEn()
            ? 'Healthy sections kept energized after expanded isolation.'
            : 'Trechos sãos mantidos energizados após isolamento expandido.')
      );
    } else {
      setStepCardState(3, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? 'Self-Healing disabled: no expanded isolation after 50BF.' : 'Self-Healing desativado: sem isolamento expandido após 50BF.');
      setStepCardState(4, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? `Backup (${bkpLbl}) stays open in Lockout.` : `Retaguarda (${bkpLbl}) permanece aberta em Lockout.`);
    }
  } else {
    if (hasReclose) {
      if (plan.clearsAtRecloseNum) {
        const ordEn = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(plan.clearsAtRecloseNum) : `${plan.clearsAtRecloseNum}th`;
        setStepCardState(
          2,
          'idle',
          isEn() ? `TEMP. (${ordEn.toUpperCase()} RECL.)` : `TEMP. (${plan.clearsAtRecloseNum}º RELIG.)`,
          isEn()
            ? `Fault will clear after the ${ordEn} opening (${fmtNum(relay.deadTime, 1)} s dead time).`
            : `Falta será extinta após a ${plan.clearsAtRecloseNum}ª abertura (${fmtNum(relay.deadTime, 1)} s de tempo morto).`
        );
      } else if (plan.exceededCycle) {
        const reqOrd = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(plan.reqClear) : `${plan.reqClear}th`;
        setStepCardState(
          2,
          'idle',
          isEn() ? `CYCLE ${relay.cycle}` : `CICLO ${relay.cycle}`,
          isEn()
            ? `Cycle ${relay.cycle} has ${plan.numRecloses} reclose(s): will reach Lockout before the ${reqOrd}.`
            : `Ciclo ${relay.cycle} possui ${plan.numRecloses} religamento(s): atingirá Lockout antes do ${plan.reqClear}º.`
        );
      } else {
        setStepCardState(2, 'idle', isEn() ? `CYCLE ${relay.cycle}` : `CICLO ${relay.cycle}`);
      }
    }

    if (plan.clearsAtRecloseNum) {
      const ordEn = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(plan.clearsAtRecloseNum) : `${plan.clearsAtRecloseNum}th`;
      setStepCardState(
        3,
        'idle',
        isEn() ? 'NOT NEEDED' : 'DISPENSÁVEL',
        isEn()
          ? `If cleared on the ${ordEn} reclose, the section will not be isolated.`
          : `Se extinta no ${plan.clearsAtRecloseNum}º religamento, o trecho não será isolado.`
      );
      setStepCardState(
        4,
        'idle',
        isEn() ? 'NORMALIZED' : 'NORMALIZAÇÃO',
        isEn()
          ? 'Recloser restores the circuit without requiring FLISR.'
          : 'Religador restabelece o circuito sem necessidade de SRA.'
      );
    } else if (shActive) {
      setStepCardState(
        3,
        'idle',
        isEn() ? 'WAITING' : 'AGUARDANDO',
        isEn() ? `Switches: <b>${seg.isolateSwitches.join(', ')}</b>` : `Chaves: <b>${seg.isolateSwitches.join(', ')}</b>`
      );
      setStepCardState(
        4,
        'idle',
        isEn() ? 'WAITING' : 'AGUARDANDO',
        seg.tieSwitch
          ? (isEn() ? `Support: <b>${seg.tieSwitch}</b> (${seg.supportSource})` : `Socorro: <b>${seg.tieSwitch}</b> (SE ${seg.supportSource})`)
          : (isEn() ? 'Feeder restored' : 'Alimentador recomposto')
      );
    } else {
      setStepCardState(3, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', noShDesc);
      setStepCardState(4, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', noShRestoreDesc);
    }
  }

  const statusEl = document.getElementById('txtRealtimeStatus');
  if (statusEl) {
    if (coord.unpickup) {
      statusEl.textContent = isEn()
        ? `Current below pickup of ${actingRelayId} (${RELAYS_DATA[actingRelayId]?.phase?.pickup || ''} A).`
        : `Corrente abaixo do pickup de ${actingRelayId} (${RELAYS_DATA[actingRelayId]?.phase?.pickup || ''} A).`;
    } else if (plan.is50BF) {
      statusEl.textContent = isEn()
        ? `50BF active (BFD = 200 ms): press Play to simulate mechanical failure on ${actingRelayId}.`
        : `50BF ativo (BFD = 200 ms): pressione Play para simular falha mecânica em ${actingRelayId}.`;
    } else if (plan.clearsAtRecloseNum) {
      const ordEn = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(plan.clearsAtRecloseNum) : `${plan.clearsAtRecloseNum}th`;
      statusEl.textContent = isEn()
        ? `Temporary fault configured: clearance expected after ${ordEn} opening.`
        : `Falta temporária configurada: extinção prevista após ${plan.clearsAtRecloseNum}ª abertura.`;
    } else if (plan.exceededCycle) {
      const reqOrd = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(plan.reqClear) : `${plan.reqClear}th`;
      statusEl.textContent = isEn()
        ? `${actingRelayId} (${relay.cycle}) has ${plan.numRecloses} reclose(s): will enter Lockout before the ${reqOrd}.`
        : `${actingRelayId} (${relay.cycle}) possui ${plan.numRecloses} religamento(s): entrará em Lockout antes do ${plan.reqClear}º.`;
    } else {
      statusEl.textContent = isEn()
        ? 'Fault placed. Press Play to start simulation.'
        : 'Falta posicionada. Pressione Play para iniciar a simulação.';
    }
  }
  setStatusIndicator('fault', isEn() ? 'Fault Detected: Ready to simulate (Press Play)' : 'Falta Detectada: Pronto para simular (Pressione Play)');
  const skipBtn = document.getElementById('btnSkipToEnd');
  if (skipBtn) skipBtn.disabled = true;
}

function getEventVisualDurationMs(kind, realMs, shotIdx = 0) {
  if (simTimingMode === 'realtime') {
    return realMs;
  }
  if (kind === 'reclose') {
    return 4200;
  }
  if (kind === 'bf50') {
    return 2400;
  }
  if (kind === 'bf50_open') {
    return 1400;
  }
  if (kind === 'isolate') {
    return 3200;
  }
  if (kind === 'restore') {
    return 3400;
  }
  if (kind === 'trip') {
    if (shotIdx === 0) {
      if (realMs <= 200) return 3000;
      if (realMs <= 1000) return Math.round(3000 + ((realMs - 200) / 800) * 800);
      return Math.min(4500, Math.round(3800 + ((realMs - 1000) / 2000) * 700));
    }
    if (realMs <= 200) return 2400;
    if (realMs <= 1000) return Math.round(2400 + ((realMs - 200) / 800) * 700);
    return Math.min(3800, Math.round(3100 + ((realMs - 1000) / 2000) * 700));
  }
  return realMs;
}

function apply50BFPreSraStep(segKey, seg, coord, actingRelayId, actingSwitchId, backup, firstShot, backupRace, backupTripsBefore50BF, shActive, opts = {}) {
  const silent = Boolean(opts && opts.silent);
  const bkpLbl = backup ? backup.displayName : (isEn() ? 'Backup' : 'Retaguarda');
  const bkpSwitches = backup ? backup.switchesToOpen : [];
  const bkpBadges = backup ? backup.badgeKeys : [];

  bkpSwitches.forEach((sw) => setSwitchState(sw, 'open'));
  activeRelayBadges = {};
  activeRelayBadges[actingSwitchId] = { text: isEn() ? '52 FAIL' : 'FALHA 52', kind: 'trip' };

  if (backupTripsBefore50BF) {
    bkpBadges.forEach((k) => { activeRelayBadges[k] = { text: backupRace.shortCode, kind: 'trip' }; });
    for (let k = 1; k <= 3; k++) {
      const p = document.getElementById(`timelinePoint${k}`);
      if (p) p.className = 'reclose-pill pill-disabled';
    }
    const p1 = document.getElementById('timelinePoint1');
    if (p1) p1.className = 'reclose-pill done';
    const p4 = document.getElementById('timelinePoint4');
    if (p4) p4.className = 'reclose-pill lockout';

    setStepCardState(
      1,
      'done',
      `${isEn() ? '52A FAIL' : 'FALHA 52A'} (${Math.round(firstShot.totalTimeMs)} ms)`,
      isEn()
        ? `TRIP on <b>${actingRelayId}</b> without opening; no GOOSE SL to hold backup.`
        : `TRIP em <b>${actingRelayId}</b> sem abertura; sem GOOSE SL para conter a retaguarda.`
    );
    setStepCardState(
      2,
      'done',
      isEn() ? 'CURVE BEFORE BFD' : 'CURVA ANTES BFD',
      isEn()
        ? `Backup <b>${bkpLbl}</b> tripped via <b>${backupRace.shortCode}</b> (${Math.round(backupRace.totalTimeMs)} ms) before BFD = 200 ms elapsed (Thesis Sec. 5.7.3).`
        : `Retaguarda <b>${bkpLbl}</b> atuou por <b>${backupRace.shortCode}</b> (${Math.round(backupRace.totalTimeMs)} ms) antes de concluir BFD = 200 ms (TCC Seção 5.7.3).`
    );
  } else {
    bkpBadges.forEach((k) => { activeRelayBadges[k] = { text: '50BF', kind: 'blq' }; });
    if (!silent && backup) {
      const targets = (backup.arcTargets && backup.arcTargets.length)
        ? backup.arcTargets
        : (backup.arcTargetId ? [backup.arcTargetId] : []);
      const bkpTtl = simTimingMode === 'didactic' ? 2600 : 1600;
      targets.forEach((tgt) => emitGooseSignal(actingSwitchId, tgt, 'TRIP', '50BF · BFT (VB002)', bkpTtl));
    }
    for (let k = 1; k <= 3; k++) {
      const p = document.getElementById(`timelinePoint${k}`);
      if (p) p.className = 'reclose-pill done';
    }
    const p4 = document.getElementById('timelinePoint4');
    if (p4) p4.className = 'reclose-pill lockout';

    const slNote = isEffectiveLogicalSelectivityEnabled()
      ? (isEn()
        ? ' GOOSE SL blocked backup 50/51 until BFD = 200 ms expired.'
        : ' GOOSE SL bloqueou 50/51 da retaguarda até o vencimento de BFD = 200 ms.')
      : '';
    setStepCardState(
      1,
      'done',
      `${isEn() ? '52A FAIL' : 'FALHA 52A'} (${Math.round(firstShot.totalTimeMs)} ms)`,
      isEn()
        ? `IED <b>${actingRelayId}</b> issued TRIP (${firstShot.shortCode}), but <code>52A = 1</code> and <code>I &gt; 50BFP</code> persisted.${slNote}`
        : `IED <b>${actingRelayId}</b> emitiu TRIP (${firstShot.shortCode}), mas <code>52A = 1</code> e <code>I &gt; 50BFP</code> persistiram.${slNote}`
    );
    setStepCardState(
      2,
      'done',
      isEn() ? '50BF TRIPPED' : '50BF ATUADO',
      isEn()
        ? `After <b>BFD = 200 ms</b>, <b>${actingRelayId}</b> sent GOOSE <code>BFT</code> → <code>REMTRIP (VB002)</code> opening <b>${bkpLbl}</b>.`
        : `Após <b>BFD = 200 ms</b>, <b>${actingRelayId}</b> enviou GOOSE <code>BFT</code> → <code>REMTRIP (VB002)</code> abrindo <b>${bkpLbl}</b>.`
    );
  }

  if (shActive) {
    const sraPlan = typeof getExpanded50BFSraPlan === 'function'
      ? getExpanded50BFSraPlan(segKey, actingSwitchId, backup)
      : { isolateSwitches: [], closeTieSwitches: [], restoredSources: [] };
    const isolTxt = sraPlan.isolateSwitches.length
      ? `${isEn() ? 'Switches' : 'Chaves'}: <b>${sraPlan.isolateSwitches.join(', ')}</b>`
      : `${isEn() ? 'Zone held by' : 'Zona retida por'} <b>${bkpLbl}</b>`;
    setStepCardState(
      3,
      'active',
      isEn() ? 'ISOLATING (FLISR)' : 'ISOLANDO (SRA)',
      isEn()
        ? `${isolTxt} (expanded due to failure on <b>${actingSwitchId}</b>).`
        : `${isolTxt} (expandido por falha em <b>${actingSwitchId}</b>).`
    );
    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = isEn()
        ? `50BF tripped on ${bkpLbl}. Executing expanded isolation (FLISR)...`
        : `50BF atuado em ${bkpLbl}. Executando isolamento expandido (SRA)...`;
    }
    setStatusIndicator(
      'lockout',
      isEn()
        ? `50BF tripped on ${bkpLbl}: starting Self-Healing with expanded isolation`
        : `50BF atuado em ${bkpLbl}: iniciando Self-Healing com isolamento expandido`
    );
  } else {
    setStepCardState(3, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? 'Self-Healing disabled: no expanded isolation after 50BF.' : 'Self-Healing desativado: sem isolamento expandido após 50BF.');
    setStepCardState(4, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? `Backup (${bkpLbl}) open in Lockout due to 50BF.` : `Retaguarda (${bkpLbl}) aberta em Lockout por 50BF.`);
    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = backupTripsBefore50BF
        ? (isEn()
          ? `No SL: ${bkpLbl} tripped in ${Math.round(backupRace.totalTimeMs)} ms before 50BF (200 ms).`
          : `Sem SL: ${bkpLbl} atuou em ${Math.round(backupRace.totalTimeMs)} ms antes do 50BF (200 ms).`)
        : (isEn()
          ? `50BF tripped (BFD = 200 ms): GOOSE BFT → REMTRIP opened ${bkpLbl} into Lockout.`
          : `50BF atuado (BFD = 200 ms): GOOSE BFT → REMTRIP abriu ${bkpLbl} em Lockout.`);
    }
    setStatusIndicator('lockout', backupTripsBefore50BF
      ? (isEn() ? `50BF: Without SL, backup ${bkpLbl} opened before BFD = 200 ms` : `50BF: Sem SL, retaguarda ${bkpLbl} abriu antes de BFD = 200 ms`)
      : (isEn() ? `50BF (Breaker Failure): ${bkpLbl} opened via GOOSE REMTRIP (VB002)` : `50BF (Falha de Disjuntor): ${bkpLbl} aberto via GOOSE REMTRIP (VB002)`));
  }
}

function apply50BFSraIsolate(segKey, actingSwitchId, backup, opts = {}) {
  const silent = Boolean(opts && opts.silent);
  const sraPlan = typeof getExpanded50BFSraPlan === 'function'
    ? getExpanded50BFSraPlan(segKey, actingSwitchId, backup)
    : { isolateSwitches: [], closeTieSwitches: [], restoredSources: [] };
  const senderId = actingSwitchId || ((backup && backup.arcTargetId) ? backup.arcTargetId : '21I7');
  const isolVisualTtl = simTimingMode === 'didactic' ? 3000 : 1600;

  sraPlan.isolateSwitches.forEach((sw) => {
    setSwitchState(sw, 'open');
    if (!silent && sw !== senderId) {
      emitGooseSignal(senderId, sw, 'ISOL', isEn() ? 'FLISR: OPEN' : 'SRA: ABRIR', isolVisualTtl);
    }
  });

  const isolList = sraPlan.isolateSwitches.length
    ? sraPlan.isolateSwitches.join(', ')
    : (backup ? backup.displayName : actingSwitchId);
  setStepCardState(
    3,
    'done',
    isEn() ? 'ISOLATED' : 'ISOLADO',
    isEn()
      ? `Expanded isolation (${actingSwitchId} stuck): <b>${isolList}</b>.`
      : `Isolamento expandido (${actingSwitchId} travada): <b>${isolList}</b>.`
  );
  setStepCardState(
    4,
    'active',
    isEn() ? 'RESTORING' : 'RECOMPONDO',
    sraPlan.closeTieSwitches.length
      ? (isEn()
        ? `FLISR support: <b>${sraPlan.closeTieSwitches.join(', ')}</b> (${sraPlan.restoredSources.join(' / ')})`
        : `Socorro SRA: <b>${sraPlan.closeTieSwitches.join(', ')}</b> (${sraPlan.restoredSources.join(' / ')})`)
      : (isEn() ? 'Checking adjacent healthy sections...' : 'Verificando trechos sãos adjacentes...')
  );
  const statusEl = document.getElementById('txtRealtimeStatus');
  if (statusEl) {
    statusEl.textContent = isEn()
      ? 'Expanded zone isolated. Restoring healthy sections (FLISR)...'
      : 'Zona expandida isolada. Recompondo trechos sãos (SRA)...';
  }
  setStatusIndicator(
    'flisr',
    isEn()
      ? 'FLISR (50BF): Expanded isolation completed; restoring healthy sections'
      : 'SRA (50BF): Isolamento expandido concluído; recompondo trechos sãos'
  );
  return sraPlan;
}

function apply50BFSraRestore(segKey, actingSwitchId, backup, opts = {}) {
  const silent = Boolean(opts && opts.silent);
  const sraPlan = typeof getExpanded50BFSraPlan === 'function'
    ? getExpanded50BFSraPlan(segKey, actingSwitchId, backup)
    : { isolateSwitches: [], closeTieSwitches: [], restoredSources: [] };
  const senderId = actingSwitchId || ((backup && backup.arcTargetId) ? backup.arcTargetId : '21I7');
  const restoreVisualTtl = simTimingMode === 'didactic' ? 3400 : 1800;

  sraPlan.closeTieSwitches.forEach((tieId) => {
    setSwitchState(tieId, 'closed');
    if (!silent) {
      emitGooseSignal(senderId, tieId, 'RESTORE', isEn() ? 'FLISR: CLOSE' : 'SRA: FECHAR', restoreVisualTtl);
    }
  });

  flisrCompleted = true;

  if (sraPlan.closeTieSwitches.length) {
    setStepCardState(
      4,
      'done',
      isEn() ? 'RESTORED' : 'RESTAURADO',
      isEn()
        ? `Expanded support: <b>${sraPlan.closeTieSwitches.join(', ')}</b> (${sraPlan.restoredSources.join(' / ')})`
        : `Socorro expandido: <b>${sraPlan.closeTieSwitches.join(', ')}</b> (SE ${sraPlan.restoredSources.join(' / ')})`
    );
    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = isEn()
        ? `50BF + Self-Healing completed via ${sraPlan.closeTieSwitches.join(', ')}.`
        : `50BF + Self-Healing concluído via ${sraPlan.closeTieSwitches.join(', ')}.`;
    }
    setStatusIndicator(
      'flisr',
      isEn()
        ? `Network Restored (50BF + FLISR): Healthy sections supplied via ${sraPlan.closeTieSwitches.join(', ')}`
        : `Rede Recomposta (50BF + SRA): Trechos sãos restabelecidos via ${sraPlan.closeTieSwitches.join(', ')}`
    );
  } else {
    setStepCardState(
      4,
      'done',
      isEn() ? 'COMPLETED' : 'CONCLUÍDO',
      isEn()
        ? `Adjacent healthy sections remain energized; failed zone on <b>${actingSwitchId}</b> isolated.`
        : `Trechos adjacentes sãos já alimentados; zona com falha em <b>${actingSwitchId}</b> isolada.`
    );
    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = isEn()
        ? '50BF + Self-Healing completed: expanded zone isolated.'
        : '50BF + Self-Healing concluído: zona expandida isolada.';
    }
    setStatusIndicator(
      'flisr',
      isEn()
        ? '50BF + FLISR Completed: Expanded zone isolated and healthy sections preserved'
        : '50BF + SRA Concluído: Zona expandida isolada e trechos sãos preservados'
    );
  }
}

function applyTemporaryClearanceOutcome(actingRelayId, actingSwitchId, relay, clearsAt, firstShot, coord, seg) {
  setSwitchState(actingSwitchId, 'closed');
  delete activeRelayBadges[actingSwitchId];
  faultClearedByReclose = true;
  flisrCompleted = false;

  const clearPointIdx = clearsAt * 2 + 1;
  for (let p = 1; p < clearPointIdx; p++) {
    const pill = document.getElementById(`timelinePoint${p}`);
    if (pill) pill.className = 'reclose-pill done';
  }
  const stopPill = document.getElementById(`timelinePoint${clearPointIdx}`);
  if (stopPill) stopPill.className = 'reclose-pill done cycle-stop';

  const deadSub = document.getElementById(`pointSub${clearsAt * 2}`);
  if (deadSub) deadSub.textContent = `${fmtNum(relay.deadTime, 1)} s`;
  if (clearsAt >= 2 && (relay.shots?.length || 0) >= 3) {
    setTimelineConnectorState('done');
  }

  const ordEn = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(clearsAt) : `${clearsAt}th`;
  setStepCardState(
    1,
    'done',
    `${isEn() ? 'TRIPPED' : 'ATUOU'} (${firstShot.totalTimeMs.toFixed(0)} ms)`,
    buildStep1ResultDesc(seg, coord, firstShot, true)
  );
  setStepCardState(
    2,
    'done',
    isEn() ? `${ordEn.toUpperCase()} RECL. OK` : `${clearsAt}º RELIG. OK`,
    isEn()
      ? `Temporary fault cleared during ${ordEn} dead time (${fmtNum(relay.deadTime, 1)} s). Recloser <b>${actingRelayId}</b> reclosed; remaining steps not reached.`
      : `Falta temporária extinta durante o ${clearsAt}º tempo morto (${fmtNum(relay.deadTime, 1)} s). Religador <b>${actingRelayId}</b> religado; etapas seguintes não atingidas.`
  );
  setStepCardState(
    3,
    'done',
    isEn() ? 'NOT NEEDED' : 'DESNECESSÁRIO',
    isEn()
      ? 'Automatic isolation skipped: fault cleared on reclose.'
      : 'Isolamento automático dispensado: defeito eliminado no religamento.'
  );
  setStepCardState(
    4,
    'done',
    isEn() ? 'NORMALIZED' : 'NORMALIZADO',
    isEn()
      ? 'Supply restored under normal operation without FLISR action.'
      : 'Alimentação restabelecida em regime normal sem acionamento de SRA.'
  );

  const statusEl = document.getElementById('txtRealtimeStatus');
  if (statusEl) {
    statusEl.textContent = isEn()
      ? `Temporary fault cleared on ${ordEn} reclose: network normalized.`
      : `Falta temporária extinta no ${clearsAt}º religamento: rede normalizada.`;
  }
  setStatusIndicator(
    'normal',
    isEn()
      ? `Temporary Fault Cleared: ${actingRelayId} reclosed on ${ordEn} cycle successfully`
      : `Falta Temporária Extinta: ${actingRelayId} religado no ${clearsAt}º ciclo com sucesso`
  );
}

function prepareSimulationTimeline(segKey) {
  const snapshot = activeSimRibbonMode === 'manual' ? simPrePlayEquipmentSnapshot : null;
  const info = getActiveFaultCurrentInfo(segKey, snapshot);
  if (!info || !info.sc.energized) return [];

  const { sc, activeCurrent, isGround } = info;
  const seg = sc.seg;
  const coord = evaluateProtectionCoordination(segKey, activeCurrent, isGround, null, snapshot);
  if (!coord.primaryId || coord.unpickup) return [];

  const actingRelayId = coord.primaryId;
  const actingSwitchId = coord.primarySwitchId || actingRelayId;
  const relay = RELAYS_DATA[actingRelayId] || RELAYS_DATA['21I7'];
  const shotsModes = relay.shots || ['I', 'I', 'T', 'T'];
  const numShots = shotsModes.length;
  const hasReclose = numShots > 1;
  const lockoutPointIdx = numShots * 2;
  const deadTimeMs = (relay.deadTime || 10.0) * 1000;
  const plan = resolveTemporaryClearancePlan(segKey, actingRelayId);

  const shotsDetails = shotsModes.map((mode) =>
    calculateRelayShotTime(actingRelayId, activeCurrent, isGround, mode)
  );

  const events = [];
  let visualT = 0;

  if (plan.is50BF) {
    const firstShot = shotsDetails[0];
    const backup = typeof get50BFBackupTarget === 'function' ? get50BFBackupTarget(segKey, actingRelayId, snapshot) : null;
    const slActive = isEffectiveLogicalSelectivityEnabled();
    const shActive = isEffectiveSelfHealingEnabled();
    const backupRace = (!slActive && backup && backup.relayId && RELAYS_DATA[backup.relayId])
      ? calculateRelayShotTime(backup.relayId, activeCurrent, isGround, 'I')
      : null;
    const backupTripsBefore50BF = Boolean(backupRace && backupRace.totalTimeMs < firstShot.totalTimeMs + 200);

    const tripStart = visualT;
    const visualTripDur = getEventVisualDurationMs('trip', firstShot.totalTimeMs, 0);
    visualT += visualTripDur;
    events.push({
      timeMs: visualT,
      visualStartMs: tripStart,
      visualDurationMs: visualTripDur,
      realDurationMs: firstShot.totalTimeMs,
      type: 'trip',
      shotNum: 1,
      run: () => {
        activeRelayBadges[actingSwitchId] = { text: isEn() ? '52 FAIL' : 'FALHA 52', kind: 'trip' };
        const p1 = document.getElementById('timelinePoint1');
        if (p1) p1.className = 'reclose-pill done';
        const p2 = document.getElementById('timelinePoint2');
        if (p2) p2.className = 'reclose-pill deadtime';

        setStepCardState(
          1,
          'done',
          `${isEn() ? '52A FAIL' : 'FALHA 52A'} (${firstShot.totalTimeMs.toFixed(0)} ms)`,
          isEn()
            ? `IED <b>${actingRelayId}</b> issued TRIP (${firstShot.shortCode}), but breaker stayed closed (<code>52A = 1</code>).`
            : `IED <b>${actingRelayId}</b> emitiu TRIP (${firstShot.shortCode}), mas o disjuntor permaneceu fechado (<code>52A = 1</code>).`
        );
        setStepCardState(
          2,
          'active',
          'BFD 200 ms',
          isEn()
            ? 'Current <code>I &gt; 50BFP</code> sustained: running 50BF failure timer.'
            : 'Corrente <code>I &gt; 50BFP</code> mantida: contando temporizador de falha 50BF.'
        );
        const statusEl = document.getElementById('txtRealtimeStatus');
        if (statusEl) {
          statusEl.textContent = isEn()
            ? `Opening failure (52A=1) on ${actingRelayId}: starting 50BF (BFD = 200 ms)...`
            : `Falha de abertura (52A=1) em ${actingRelayId}: iniciando 50BF (BFD = 200 ms)...`;
        }
        setStatusIndicator(
          'fault',
          isEn()
            ? `50BF: TRIP on ${actingRelayId} without opening (52A=1); counting BFD (200 ms)`
            : `50BF: TRIP em ${actingRelayId} sem abertura (52A=1); contando BFD (200 ms)`
        );
        renderAll();
      }
    });

    const bfdStart = visualT;
    const bfdRealMs = backupTripsBefore50BF
      ? Math.max(20, backupRace.totalTimeMs - firstShot.totalTimeMs)
      : 200;
    const bfdVisualDur = getEventVisualDurationMs('bf50', bfdRealMs, 0);
    visualT += bfdVisualDur;

    if (backupTripsBefore50BF) {
      events.push({
        timeMs: visualT,
        visualStartMs: bfdStart,
        visualDurationMs: bfdVisualDur,
        realDurationMs: bfdRealMs,
        type: 'bf50_race_curve',
        pauseAfter: shActive && simTimingMode === 'realtime',
        run: () => {
          apply50BFPreSraStep(segKey, seg, coord, actingRelayId, actingSwitchId, backup, firstShot, backupRace, true, shActive, { silent: true });
          if (!shActive) {
            simState = 'completed';
            updateSimulationButtonsUI();
          }
          renderAll();
        }
      });
    } else {
      const openVisualDur = getEventVisualDurationMs('bf50_open', 50, 0);
      events.push({
        timeMs: visualT,
        visualStartMs: bfdStart,
        visualDurationMs: bfdVisualDur,
        realDurationMs: bfdRealMs,
        type: 'bf50',
        run: () => {
          const p2 = document.getElementById('timelinePoint2');
          if (p2) p2.className = 'reclose-pill done';
          const p3 = document.getElementById('timelinePoint3');
          if (p3) p3.className = 'reclose-pill active';

          const targets = (backup && backup.arcTargets && backup.arcTargets.length)
            ? backup.arcTargets
            : (backup && backup.arcTargetId ? [backup.arcTargetId] : []);
          const bkpTtl = simTimingMode === 'didactic' ? (openVisualDur + 350) : 900;
          targets.forEach((tgt) => emitGooseSignal(actingSwitchId, tgt, 'TRIP', '50BF · BFT (VB002)', bkpTtl));

          const bkpLbl = backup ? backup.displayName : (isEn() ? 'Backup' : 'Retaguarda');
          setStepCardState(
            2,
            'active',
            'GOOSE BFT',
            isEn()
              ? `BFD = 200 ms expired: sending GOOSE <code>BFT</code> → <code>REMTRIP (VB002)</code> to <b>${bkpLbl}</b>.`
              : `BFD = 200 ms vencido: enviando GOOSE <code>BFT</code> → <code>REMTRIP (VB002)</code> para <b>${bkpLbl}</b>.`
          );
          const statusEl = document.getElementById('txtRealtimeStatus');
          if (statusEl) {
            statusEl.textContent = isEn()
              ? `BFD = 200 ms elapsed: sending remote 50BF TRIP to ${bkpLbl}...`
              : `BFD = 200 ms concluído: enviando TRIP remoto 50BF para ${bkpLbl}...`;
          }
          setStatusIndicator(
            'fault',
            isEn()
              ? `50BF: Sending GOOSE BFT → REMTRIP (VB002) to ${bkpLbl}`
              : `50BF: Enviando GOOSE BFT → REMTRIP (VB002) para ${bkpLbl}`
          );
          renderAll();
        }
      });

      const openStart = visualT;
      visualT += openVisualDur;
      events.push({
        timeMs: visualT,
        visualStartMs: openStart,
        visualDurationMs: openVisualDur,
        realDurationMs: 50,
        type: 'bf50_open',
        backupLabel: backup ? backup.displayName : (isEn() ? 'Backup' : 'Retaguarda'),
        pauseAfter: shActive && simTimingMode === 'realtime',
        run: () => {
          apply50BFPreSraStep(segKey, seg, coord, actingRelayId, actingSwitchId, backup, firstShot, backupRace, false, shActive, { silent: true });
          if (!shActive) {
            simState = 'completed';
            updateSimulationButtonsUI();
          }
          renderAll();
        }
      });
    }

    if (shActive) {
      const isoStart = visualT;
      const isoVisualDur = getEventVisualDurationMs('isolate', 500, 0);
      visualT += isoVisualDur;
      events.push({
        timeMs: visualT,
        visualStartMs: isoStart,
        visualDurationMs: isoVisualDur,
        realDurationMs: 500,
        type: 'isolate',
        pauseAfter: simTimingMode === 'realtime',
        run: () => {
          apply50BFSraIsolate(segKey, actingSwitchId, backup);
          renderAll();
        }
      });

      const resStart = visualT;
      const resVisualDur = getEventVisualDurationMs('restore', 500, 0);
      visualT += resVisualDur;
      events.push({
        timeMs: visualT,
        visualStartMs: resStart,
        visualDurationMs: resVisualDur,
        realDurationMs: 500,
        type: 'restore',
        run: () => {
          apply50BFSraRestore(segKey, actingSwitchId, backup);
          simState = 'completed';
          updateSimulationButtonsUI();
          renderAll();
        }
      });
    }
    return events;
  }

  let pendingDeadStart = 0;
  let pendingDeadVisualDur = 0;
  const activeShotsCount = plan.clearsAtRecloseNum ? plan.clearsAtRecloseNum : shotsDetails.length;

  for (let idx = 0; idx < activeShotsCount; idx++) {
    const shot = shotsDetails[idx];
    const shotNum = idx + 1;
    const isLastShot = !plan.clearsAtRecloseNum && (idx === shotsDetails.length - 1);

    if (idx > 0) {
      const recloseTime = visualT;
      const visualTripDur = getEventVisualDurationMs('trip', shot.totalTimeMs, idx);
      const gooseTtl = simTimingMode === 'didactic'
        ? Math.max(2200, visualTripDur + 400)
        : Math.max(900, Math.min(1800, shot.totalTimeMs + 400));

      events.push({
        timeMs: recloseTime,
        visualStartMs: pendingDeadStart,
        visualDurationMs: pendingDeadVisualDur,
        realDurationMs: deadTimeMs,
        type: 'reclose',
        shotNum,
        run: () => {
          setSwitchState(actingSwitchId, 'closed');
          delete activeRelayBadges[actingSwitchId];
          if (isEffectiveLogicalSelectivityEnabled()) {
            triggerGooseSlChain(segKey, gooseTtl);
          }
          const deadPointIdx = (shotNum - 1) * 2;
          const nextTripPointIdx = (shotNum - 1) * 2 + 1;

          for (let p = 1; p <= deadPointIdx; p++) {
            const prev = document.getElementById(`timelinePoint${p}`);
            if (prev) prev.className = 'reclose-pill done';
          }
          const deadSub = document.getElementById(`pointSub${deadPointIdx}`);
          if (deadSub) {
            deadSub.textContent = `${fmtNum(relay.deadTime, 1)} s`;
          }
          if (shotNum >= 3 && numShots >= 3) {
            setTimelineConnectorState('done');
          }

          const pill = document.getElementById(`timelinePoint${nextTripPointIdx}`);
          if (pill) pill.className = 'reclose-pill active';

          const ordOpen = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(shotNum) : `${shotNum}th`;
          setStepCardState(2, 'active', isEn() ? `${ordOpen.toUpperCase()} OPENING` : `${shotNum}ª ABERTURA`);
          const statusEl = document.getElementById('txtRealtimeStatus');
          if (statusEl) {
            statusEl.textContent = isEn()
              ? `${ordOpen} Opening in ${shot.totalTimeMs.toFixed(0)} ms...`
              : `${shotNum}ª Abertura em ${shot.totalTimeMs.toFixed(0)} ms...`;
          }
          setStatusIndicator(
            'fault',
            isEn()
              ? `${ordOpen} Opening (${shot.shortCode}): Recloser counting down to clear fault`
              : `${shotNum}ª Abertura (${shot.shortCode}): Religador em contagem para extinção de defeito`
          );
          renderAll();
        }
      });
    }

    const tripStart = visualT;
    const visualTripDur = getEventVisualDurationMs('trip', shot.totalTimeMs, idx);
    visualT += visualTripDur;
    const tripTime = visualT;

    events.push({
      timeMs: tripTime,
      visualStartMs: tripStart,
      visualDurationMs: visualTripDur,
      realDurationMs: shot.totalTimeMs,
      type: 'trip',
      shotNum,
      isLastShot,
      deadTimeMs,
      upstreamRelay: actingRelayId,
      relayDeadTime: relay.deadTime,
      pauseAfter: isLastShot && isEffectiveSelfHealingEnabled() && simTimingMode === 'realtime',
      run: () => {
        applyTripActionFromCoord(coord, actingSwitchId, isLastShot);

        if (!isEffectiveLogicalSelectivityEnabled() && coord.simultaneousBackups && coord.simultaneousBackups.length) {
          const tripVisualTtl = simTimingMode === 'didactic' ? 3200 : 1600;
          coord.simultaneousBackups.forEach((bk) => {
            setSwitchState(bk.switchId, 'open');
            activeRelayBadges[bk.switchId] = { text: 'TRIP', kind: 'trip' };
            emitGooseSignal(actingSwitchId, bk.switchId, 'TRIP', isEn() ? 'SIMULT. TRIP' : 'TRIP SIMULT.', tripVisualTtl);
          });
        }

        if (idx === 0) {
          setStepCardState(
            1,
            'done',
            hasReclose
              ? `${isEn() ? 'TRIPPED' : 'ATUOU'} (${shot.totalTimeMs.toFixed(0)} ms)`
              : `${isEn() ? 'OPEN' : 'ABERTO'} (${shot.totalTimeMs.toFixed(0)} ms)`,
            buildStep1ResultDesc(seg, coord, shot, hasReclose)
          );
        }

        if (hasReclose) {
          const tripPointIdx = (shotNum - 1) * 2 + 1;
          const deadPointIdx = (shotNum - 1) * 2 + 2;

          const tripPill = document.getElementById(`timelinePoint${tripPointIdx}`);
          if (tripPill) tripPill.className = 'reclose-pill done';

          const tripSub = document.getElementById(`pointSub${tripPointIdx}`);
          if (tripSub) {
            tripSub.textContent = `${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode})`;
          }

          if (!isLastShot) {
            const deadPill = document.getElementById(`timelinePoint${deadPointIdx}`);
            if (deadPill) deadPill.className = 'reclose-pill deadtime';

            if (deadPointIdx === 4 && numShots >= 3) {
              setTimelineConnectorState('deadtime');
            }

            const ordRecl = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(shotNum) : `${shotNum}th`;
            setStepCardState(2, 'active', `${fmtNum(relay.deadTime, 1)} s`);
            setStatusIndicator(
              'reclose',
              isEn()
                ? `79OI: Dead time (${fmtNum(relay.deadTime, 1)} s) waiting for ${ordRecl} reclose`
                : `79OI: Tempo morto (${relay.deadTime}s) aguardando o ${shotNum}º religamento`
            );
          } else {
            const lockPill = document.getElementById(`timelinePoint${lockoutPointIdx}`);
            if (lockPill) lockPill.className = 'reclose-pill lockout';

            for (let k = 1; k <= tripPointIdx; k++) {
              const p = document.getElementById(`timelinePoint${k}`);
              if (p && !p.className.includes('done')) p.className = 'reclose-pill done';
            }
            if (numShots >= 3) {
              setTimelineConnectorState('done');
            }

            setStepCardState(2, 'done', 'LOCKOUT');
            if (isEffectiveSelfHealingEnabled()) {
              setStepCardState(3, 'active', isEn() ? 'ISOLATING' : 'ISOLANDO', `${isEn() ? 'Switches' : 'Chaves'}: <b>${seg.isolateSwitches.join(', ')}</b>`);
              const statusEl = document.getElementById('txtRealtimeStatus');
              if (statusEl) statusEl.textContent = isEn() ? 'Lockout reached. Isolating section...' : 'Bloqueio (Lockout). Isolando trecho...';
              setStatusIndicator('lockout', isEn() ? 'Lockout: Permanent fault confirmed after reclose attempts' : 'Bloqueio (Lockout): Falta permanente confirmada após tentativas de religamento');
            } else {
              finalizeSelfHealingState(segKey);
            }
          }
        } else {
          if (isEffectiveSelfHealingEnabled()) {
            setStepCardState(3, 'active', isEn() ? 'ISOLATING' : 'ISOLANDO', `${isEn() ? 'Switches' : 'Chaves'}: <b>${seg.isolateSwitches.join(', ')}</b>`);
            const statusEl = document.getElementById('txtRealtimeStatus');
            if (statusEl) statusEl.textContent = isEn() ? 'Trip confirmed. Isolating section...' : 'Abertura confirmada. Isolando trecho...';
            setStatusIndicator('lockout', isEn() ? '50/51 Protection: Direct trip without reclosing. Isolating faulted section' : 'Proteção 50/51: Abertura direta sem religamento. Isolando trecho em falta');
          } else {
            finalizeSelfHealingState(segKey);
          }
        }
        renderAll();
      }
    });

    if (!isLastShot) {
      pendingDeadStart = visualT;
      pendingDeadVisualDur = getEventVisualDurationMs('reclose', deadTimeMs, idx);
      visualT += pendingDeadVisualDur;
    }
  }

  if (plan.clearsAtRecloseNum) {
    const clearsAt = plan.clearsAtRecloseNum;
    const firstShot = shotsDetails[0];
    events.push({
      timeMs: visualT,
      visualStartMs: pendingDeadStart,
      visualDurationMs: pendingDeadVisualDur,
      realDurationMs: deadTimeMs,
      type: 'temp_restore',
      shotNum: clearsAt + 1,
      run: () => {
        applyTemporaryClearanceOutcome(actingRelayId, actingSwitchId, relay, clearsAt, firstShot, coord, seg);
        simState = 'completed';
        updateSimulationButtonsUI();
        renderAll();
      }
    });
    return events;
  }

  if (isEffectiveSelfHealingEnabled()) {
    const isoStart = visualT;
    const isoVisualDur = getEventVisualDurationMs('isolate', 500, 0);
    visualT += isoVisualDur;
    events.push({
      timeMs: visualT,
      visualStartMs: isoStart,
      visualDurationMs: isoVisualDur,
      realDurationMs: 500,
      type: 'isolate',
      pauseAfter: simTimingMode === 'realtime',
      run: () => {
        const isolVisualTtl = simTimingMode === 'didactic' ? 3200 : 1600;
        seg.isolateSwitches.forEach((sw) => {
          setSwitchState(sw, 'open');
          if (sw !== seg.upstreamRelay) {
            emitGooseSignal(seg.upstreamRelay, sw, 'ISOL', isEn() ? 'FLISR: OPEN' : 'SRA: ABRIR', isolVisualTtl);
          }
        });
        setStepCardState(
          3,
          'done',
          isEn() ? 'ISOLATED' : 'ISOLADO',
          `${isEn() ? 'Switches' : 'Chaves'}: <b>${seg.isolateSwitches.join(', ')}</b>`
        );
        setStepCardState(
          4,
          'active',
          isEn() ? 'RESTORING' : 'RECOMPONDO',
          seg.tieSwitch
            ? (isEn() ? `Support: <b>${seg.tieSwitch}</b> (${seg.supportSource})` : `Socorro: <b>${seg.tieSwitch}</b> (SE ${seg.supportSource})`)
            : (isEn() ? 'Feeder restored' : 'Alimentador recomposto')
        );
        const statusEl = document.getElementById('txtRealtimeStatus');
        if (statusEl) statusEl.textContent = isEn() ? 'Section isolated. Executing Self-Healing (FLISR)...' : 'Trecho isolado. Executando Self-Healing (SRA)...';
        setStatusIndicator('flisr', isEn() ? 'FLISR: Commanding isolation of faulted section' : 'SRA: Comandando isolamento do trecho em falta');
        renderAll();
      }
    });

    const resStart = visualT;
    const resVisualDur = getEventVisualDurationMs('restore', 500, 0);
    visualT += resVisualDur;
    events.push({
      timeMs: visualT,
      visualStartMs: resStart,
      visualDurationMs: resVisualDur,
      realDurationMs: 500,
      type: 'restore',
      run: () => {
        finalizeSelfHealingState(segKey);
        simState = 'completed';
        updateSimulationButtonsUI();
      }
    });
  }

  return events;
}

function updateLiveSimCountdown(currentTimeMs) {
  if (simNextEventIndex >= simTimelineEvents.length) return;

  const nextEv = simTimelineEvents[simNextEventIndex];
  if (!nextEv) return;

  const statusEl = document.getElementById('txtRealtimeStatus');
  const vStart = typeof nextEv.visualStartMs === 'number' ? nextEv.visualStartMs : 0;
  const vDur = typeof nextEv.visualDurationMs === 'number' ? nextEv.visualDurationMs : Math.max(1, nextEv.timeMs - vStart);
  const realDur = typeof nextEv.realDurationMs === 'number' ? nextEv.realDurationMs : vDur;
  const progress = vDur > 0 ? Math.max(0, Math.min(1, (currentTimeMs - vStart) / vDur)) : 1;
  const realRemainMs = Math.max(0, realDur * (1 - progress));
  const modeTag = simTimingMode === 'didactic' ? (isEn() ? ' (Didactic Mode)' : ' (Modo Didático)') : '';

  if (nextEv.type === 'reclose' || nextEv.type === 'temp_restore') {
    const remainSec = fmtNum(realRemainMs / 1000, 1);
    const totalSec = fmtNum(realDur / 1000, 1);
    if (statusEl) {
      const reclNum = nextEv.shotNum - 1;
      const ordRecl = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(reclNum) : `${reclNum}th`;
      statusEl.textContent = isEn()
        ? `${ordRecl} Reclose: ${remainSec} s left (of ${totalSec} s)${modeTag}`
        : `${reclNum}º Religamento: resta ${remainSec} s (de ${totalSec} s)${modeTag}`;
    }

    const deadPointIdx = (nextEv.shotNum - 1) * 2;
    const deadSub = document.getElementById(`pointSub${deadPointIdx}`);
    if (deadSub) {
      deadSub.textContent = isEn() ? `${remainSec} s left` : `${remainSec} s rest.`;
    }

    const tag2 = document.getElementById('stepTag2');
    if (tag2) {
      tag2.textContent = `${remainSec} s`;
    }
  } else if (nextEv.type === 'bf50' || nextEv.type === 'bf50_race_curve') {
    if (statusEl) {
      statusEl.textContent = isEn()
        ? `50BF Timer (BFD): ${realRemainMs.toFixed(0)} ms left${modeTag}...`
        : `Temporizador 50BF (BFD): resta ${realRemainMs.toFixed(0)} ms${modeTag}...`;
    }
    const tag2 = document.getElementById('stepTag2');
    if (tag2) {
      tag2.textContent = `${realRemainMs.toFixed(0)} ms`;
    }
  } else if (nextEv.type === 'bf50_open') {
    if (statusEl) {
      const bkpTxt = nextEv.backupLabel || (isEn() ? 'backup' : 'retaguarda');
      statusEl.textContent = isEn()
        ? `GOOSE 50BF · BFT → REMTRIP (VB002) opening ${bkpTxt} (${realRemainMs.toFixed(0)} ms)${modeTag}...`
        : `GOOSE 50BF · BFT → REMTRIP (VB002) abrindo ${bkpTxt} (${realRemainMs.toFixed(0)} ms)${modeTag}...`;
    }
  } else if (nextEv.type === 'trip') {
    const isMultiShot = simTimelineEvents.some((e) => e.type === 'reclose' || e.type === 'temp_restore');
    if (statusEl) {
      const ordOpen = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(nextEv.shotNum) : `${nextEv.shotNum}th`;
      statusEl.textContent = isMultiShot
        ? (isEn()
          ? `${ordOpen} Opening operating: ${realRemainMs.toFixed(0)} ms left${modeTag}...`
          : `Atuação ${nextEv.shotNum}ª Abertura: resta ${realRemainMs.toFixed(0)} ms${modeTag}...`)
        : (isEn()
          ? `Trip operating: ${realRemainMs.toFixed(0)} ms left${modeTag}...`
          : `Atuação Abertura: resta ${realRemainMs.toFixed(0)} ms${modeTag}...`);
    }
  }
}

function simTick() {
  if (simState !== 'running') return;
  const now = performance.now();

  if (simVisualPauseUntil > 0) {
    if (now < simVisualPauseUntil) {
      simLastTickTime = now;
      simAnimationId = requestAnimationFrame(simTick);
      return;
    }
    simVisualPauseUntil = 0;
    simLastTickTime = now;
  }

  const delta = now - simLastTickTime;
  simLastTickTime = now;
  simCurrentTimeMs += delta * currentSimSpeed;

  while (simNextEventIndex < simTimelineEvents.length && simTimelineEvents[simNextEventIndex].timeMs <= simCurrentTimeMs) {
    const ev = simTimelineEvents[simNextEventIndex];
    ev.run();
    simNextEventIndex++;

    if (simTimingMode === 'realtime' && simStepDelayEnabled && simStepDelaySeconds > 0 && ev.pauseAfter) {
      simVisualPauseUntil = performance.now() + (simStepDelaySeconds * 1000);
      break;
    }
  }

  updateLiveSimCountdown(simCurrentTimeMs);

  if (simNextEventIndex < simTimelineEvents.length && simState === 'running') {
    simAnimationId = requestAnimationFrame(simTick);
  } else if (simNextEventIndex >= simTimelineEvents.length && !simVisualPauseUntil) {
    simState = 'completed';
    updateSimulationButtonsUI();
  }
}

let currentRibbonTab = 'tcc';
let simAutoPausedBrowserTab = false;
let simAutoPausedRibbonTab = null;

function clearSimAutoPauseFlags() {
  simAutoPausedBrowserTab = false;
  simAutoPausedRibbonTab = null;
}

function captureSimUiProgress() {
  const track = document.getElementById('recloseTimelineTrack');
  const statusEl = document.getElementById('txtRealtimeStatus');
  const badgeEl = document.getElementById('statusBadge');
  const dotEl = document.getElementById('statusDot');
  const badgeTxtEl = document.getElementById('statusText');
  const steps = [1, 2, 3, 4].map((num) => {
    const card = document.getElementById(`stepCard${num}`);
    const tag = document.getElementById(`stepTag${num}`);
    const desc = document.getElementById(`stepDesc${num}`);
    return {
      cardClass: card ? card.className : 'didactic-step-card',
      display: card ? card.style.display : '',
      tagText: tag ? tag.textContent : '',
      descHtml: desc ? desc.innerHTML : '',
      descDisplay: desc ? desc.style.display : ''
    };
  });
  return {
    timelineHtml: track ? track.innerHTML : '',
    timelineDisplay: track ? track.style.display : '',
    steps,
    statusText: statusEl ? statusEl.textContent : '',
    badgeClass: badgeEl ? badgeEl.className : '',
    dotClass: dotEl ? dotEl.className : '',
    badgeText: badgeTxtEl ? badgeTxtEl.textContent : ''
  };
}

function restoreSimUiProgress(snapshot) {
  if (!snapshot) return;
  const track = document.getElementById('recloseTimelineTrack');
  if (track && snapshot.timelineHtml) {
    track.innerHTML = snapshot.timelineHtml;
    if (snapshot.timelineDisplay) track.style.display = snapshot.timelineDisplay;
  }
  if (Array.isArray(snapshot.steps)) {
    snapshot.steps.forEach((s, idx) => {
      const num = idx + 1;
      const card = document.getElementById(`stepCard${num}`);
      const tag = document.getElementById(`stepTag${num}`);
      const desc = document.getElementById(`stepDesc${num}`);
      if (card) {
        card.className = s.cardClass || 'didactic-step-card';
        card.style.display = s.display || '';
      }
      if (tag) tag.textContent = s.tagText || '';
      if (desc) {
        desc.innerHTML = s.descHtml || '';
        desc.style.display = s.descDisplay || '';
      }
    });
  }
  const statusEl = document.getElementById('txtRealtimeStatus');
  if (statusEl && snapshot.statusText) {
    statusEl.textContent = snapshot.statusText;
  }
  const badgeEl = document.getElementById('statusBadge');
  const dotEl = document.getElementById('statusDot');
  const badgeTxtEl = document.getElementById('statusText');
  if (badgeEl && snapshot.badgeClass) badgeEl.className = snapshot.badgeClass;
  if (dotEl && snapshot.dotClass) dotEl.className = snapshot.dotClass;
  if (badgeTxtEl && snapshot.badgeText) badgeTxtEl.textContent = snapshot.badgeText;
}

function startSimulation() {
  if (!currentFaultSegment) return;
  if (simState === 'running') return;

  clearSimAutoPauseFlags();

  if (simState === 'paused') {
    simState = 'running';
    simLastTickTime = performance.now();
    if (simPauseRemainingMs > 0) {
      simVisualPauseUntil = performance.now() + simPauseRemainingMs;
      simPauseRemainingMs = 0;
    }
    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = statusEl.textContent.replace(/\s*\((Pausado|Paused)\)\s*$/, '');
    }
    if (typeof resumeGooseVisuals === 'function') resumeGooseVisuals();
    updateSimulationButtonsUI();
    const skipBtn = document.getElementById('btnSkipToEnd');
    if (skipBtn) skipBtn.disabled = false;
    simAnimationId = requestAnimationFrame(simTick);
    return;
  }

  if (simAnimationId) {
    cancelAnimationFrame(simAnimationId);
    simAnimationId = null;
  }
  clearSimulationTimers();
  clearGooseVisuals();
  simVisualPauseUntil = 0;
  simPauseRemainingMs = 0;
  if (activeSimRibbonMode === 'manual') {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(equipmentState));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformerState));
  } else {
    simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(initialEquipmentData));
    equipmentState = JSON.parse(JSON.stringify(initialEquipmentData));
    simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformersData));
    transformerState = JSON.parse(JSON.stringify(transformersData));
  }
  flisrCompleted = false;
  faultClearedByReclose = false;
  if (typeof busOutages !== 'undefined') busOutages = { AQZ: false, ESB: false, AGF: false };

  const snapshot = activeSimRibbonMode === 'manual' ? simPrePlayEquipmentSnapshot : null;
  const info = getActiveFaultCurrentInfo(currentFaultSegment, snapshot);
  if (!info || !info.sc.energized) {
    setupReadyDidacticPanel(currentFaultSegment);
    return;
  }
  const { sc, activeCurrent, isGround } = info;
  const seg = sc.seg;
  const coord = evaluateProtectionCoordination(currentFaultSegment, activeCurrent, isGround, null, snapshot);
  if (!coord.primaryId || coord.unpickup) {
    setupReadyDidacticPanel(currentFaultSegment);
    return;
  }

  const actingRelayId = coord.primaryId;
  const relay = RELAYS_DATA[actingRelayId] || RELAYS_DATA['21I7'];
  const shotsModes = relay.shots || ['I', 'I', 'T', 'T'];
  const numShots = shotsModes.length;
  const hasReclose = numShots > 1;
  const plan = resolveTemporaryClearancePlan(currentFaultSegment, actingRelayId);
  const shotsDetails = shotsModes.map((mode) =>
    calculateRelayShotTime(actingRelayId, activeCurrent, isGround, mode)
  );

  updateDidacticCardsLayout(currentFaultSegment, actingRelayId);
  buildReclosePills(currentFaultSegment, shotsDetails, actingRelayId);

  const firstShot = shotsDetails[0];
  const slActive = isEffectiveLogicalSelectivityEnabled();
  const shActive = isEffectiveSelfHealingEnabled();
  if (slActive) {
    const firstVisualTripMs = getEventVisualDurationMs('trip', firstShot.totalTimeMs, 0);
    const extra50bfMs = plan.is50BF ? getEventVisualDurationMs('bf50', 200, 0) : 450;
    const gooseTtl = simTimingMode === 'didactic'
      ? Math.max(2600, firstVisualTripMs + extra50bfMs)
      : Math.max(900, Math.min(1800, firstShot.totalTimeMs + (plan.is50BF ? 200 : 400)));
    triggerGooseSlChain(currentFaultSegment, gooseTtl);
  }

  const step1ChainLbl = coord.chain.length > 1
    ? coord.chain.slice(1).map((id) => (id === 'TR1' || id === 'TR2' ? '01Z1/01Z2' : id)).join(' → ')
    : '';
  const step1ActiveDesc = slActive
    ? (step1ChainLbl
        ? (isEn()
          ? `Element 50/51 of <b>${actingRelayId}</b> picked up. Sending GOOSE SL block to <b>${step1ChainLbl}</b>.`
          : `Elemento 50/51 de <b>${actingRelayId}</b> sensibilizado. Enviando bloqueio GOOSE SL para <b>${step1ChainLbl}</b>.`)
        : (isEn()
          ? `Short-circuit current detected by relay <b>${actingRelayId}</b> with Logical Selectivity active.`
          : `Detectada corrente de curto pelo relé <b>${actingRelayId}</b> com Seletividade Lógica ativa.`))
    : (isEn()
      ? `Curve Mode (no SL): evaluating parameterized curves of <b>${actingRelayId}</b>${coord.backupId ? ` and backup <b>${coord.backupId}</b>` : ''}.`
      : `Modo Curva (sem SL): avaliando curvas parametrizadas de <b>${actingRelayId}</b>${coord.backupId ? ` e retaguarda <b>${coord.backupId}</b>` : ''}.`);

  if (plan.is50BF) {
    const pill1 = document.getElementById('timelinePoint1');
    if (pill1) pill1.className = 'reclose-pill active';
    setStepCardState(
      1,
      'active',
      `TRIP (${Math.round(firstShot.totalTimeMs)} ms)`,
      `${step1ActiveDesc} ${isEn() ? '(Simulating mechanical failure 52A=1 for 50BF).' : '(Simulando falha mecânica 52A=1 para 50BF).'}`
    );
    setStepCardState(2, 'idle', isEn() ? 'WAIT. TRIP' : 'AGUARD. TRIP', isEn() ? '50BF timer (BFD = 200 ms) starts after TRIP.' : 'Temporizador 50BF (BFD = 200 ms) inicia após o TRIP.');
    if (shActive) {
      setStepCardState(3, 'idle', isEn() ? 'WAITING' : 'AGUARDANDO', isEn() ? 'Expanded isolation will run after 50BF.' : 'Isolamento expandido será executado após 50BF.');
      setStepCardState(4, 'idle', isEn() ? 'WAITING' : 'AGUARDANDO', isEn() ? 'FLISR restoration of healthy sections via NO switches.' : 'Recomposição SRA dos trechos sãos via chaves NA.');
    } else {
      setStepCardState(3, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? 'Self-Healing disabled: no expanded isolation after 50BF.' : 'Self-Healing desativado: sem isolamento expandido após 50BF.');
      setStepCardState(4, 'idle', isEn() ? 'DISABLED' : 'DESATIVADO', isEn() ? 'Backup will remain open in Lockout.' : 'Retaguarda permanecerá aberta em Lockout.');
    }
  } else {
    if (!hasReclose) {
      setStepCardState(
        1,
        'active',
        `${isEn() ? 'OPERATING' : 'ATUANDO'} (${Math.round(firstShot.totalTimeMs)} ms)`,
        step1ActiveDesc
      );
    } else {
      const pill1 = document.getElementById('timelinePoint1');
      if (pill1) pill1.className = 'reclose-pill active';

      setStepCardState(
        1,
        'active',
        `PICKUP (${Math.round(firstShot.totalTimeMs)} ms)`,
        step1ActiveDesc
      );
      setStepCardState(
        2,
        'active',
        isEn() ? '1ST OPENING' : '1ª ABERTURA'
      );
    }

    if (plan.clearsAtRecloseNum) {
      const ordEn = typeof formatOrdinalEn === 'function' ? formatOrdinalEn(plan.clearsAtRecloseNum) : `${plan.clearsAtRecloseNum}th`;
      setStepCardState(
        3,
        'idle',
        isEn() ? 'NOT NEEDED' : 'DISPENSÁVEL',
        isEn()
          ? `Waiting for fault clearance after ${ordEn} opening.`
          : `Aguardando extinção da falta após a ${plan.clearsAtRecloseNum}ª abertura.`
      );
      setStepCardState(
        4,
        'idle',
        isEn() ? 'NORMALIZED' : 'NORMALIZAÇÃO',
        isEn()
          ? 'Recloser will restore the circuit without FLISR.'
          : 'Religador restabelecerá o circuito sem SRA.'
      );
    } else if (shActive) {
      setStepCardState(
        3,
        'idle',
        isEn() ? 'WAITING' : 'AGUARDANDO',
        `${isEn() ? 'Switches' : 'Chaves'}: <b>${seg.isolateSwitches.join(', ')}</b>`
      );
      setStepCardState(
        4,
        'idle',
        isEn() ? 'WAITING' : 'AGUARDANDO',
        seg.tieSwitch
          ? (isEn() ? `Support: <b>${seg.tieSwitch}</b> (${seg.supportSource})` : `Socorro: <b>${seg.tieSwitch}</b> (SE ${seg.supportSource})`)
          : (isEn() ? 'Feeder restored' : 'Alimentador recomposto')
      );
    } else {
      setStepCardState(
        3,
        'idle',
        isEn() ? 'DISABLED' : 'DESATIVADO',
        activeSimRibbonMode === 'manual'
          ? (isEn() ? 'Manual Mode: curve-based tripping only (no Self-Healing).' : 'Modo Inserção Manual: atuação apenas pelas curvas (sem Self-Healing).')
          : (isEn() ? 'Self-Healing disabled: no automatic isolation.' : 'Self-Healing desativado: sem isolamento automático.')
      );
      setStepCardState(
        4,
        'idle',
        isEn() ? 'DISABLED' : 'DESATIVADO',
        activeSimRibbonMode === 'manual'
          ? (isEn() ? 'Manual Mode: no automatic restoration (FLISR).' : 'Modo Inserção Manual: sem recomposição automática (SRA).')
          : (isEn() ? 'Self-Healing disabled: no automatic restoration.' : 'Self-Healing desativado: sem recomposição automática.')
      );
    }
  }

  const skipBtn = document.getElementById('btnSkipToEnd');
  if (skipBtn) skipBtn.disabled = false;
  setStatusIndicator('fault', isEn() ? 'Fault Detected: Short-circuit under protection analysis' : 'Falta Detectada: Curto-circuito em análise pela proteção');

  simTimelineEvents = prepareSimulationTimeline(currentFaultSegment);
  simCurrentTimeMs = 0;
  simNextEventIndex = 0;
  simState = 'running';
  simLastTickTime = performance.now();
  updateSimulationButtonsUI();
  renderAll();

  simAnimationId = requestAnimationFrame(simTick);
}

function pauseSimulation() {
  if (simState !== 'running') return;
  simState = 'paused';
  if (simVisualPauseUntil > 0) {
    simPauseRemainingMs = Math.max(0, simVisualPauseUntil - performance.now());
  } else {
    simPauseRemainingMs = 0;
  }
  simVisualPauseUntil = 0;
  if (simAnimationId) {
    cancelAnimationFrame(simAnimationId);
    simAnimationId = null;
  }
  if (typeof pauseGooseVisuals === 'function') pauseGooseVisuals();
  const statusEl = document.getElementById('txtRealtimeStatus');
  if (statusEl && !statusEl.textContent.includes('(Pausado)') && !statusEl.textContent.includes('(Paused)')) {
    statusEl.textContent += isEn() ? ' (Paused)' : ' (Pausado)';
  }
  updateSimulationButtonsUI();
}

function togglePlayPauseSimulation() {
  if (simState === 'running') {
    clearSimAutoPauseFlags();
    pauseSimulation();
  } else {
    startSimulation();
  }
}

function stopSimulation() {
  clearSimAutoPauseFlags();
  if (simAnimationId) {
    cancelAnimationFrame(simAnimationId);
    simAnimationId = null;
  }
  clearSimulationTimers();
  clearGooseVisuals();
  simState = 'idle';
  simCurrentTimeMs = 0;
  simNextEventIndex = 0;
  simVisualPauseUntil = 0;
  simPauseRemainingMs = 0;
  setTimelineConnectorState('idle');
  flisrCompleted = false;
  faultClearedByReclose = false;
  if (typeof busOutages !== 'undefined') busOutages = { AQZ: false, ESB: false, AGF: false };

  if (simPrePlayEquipmentSnapshot) {
    equipmentState = JSON.parse(JSON.stringify(simPrePlayEquipmentSnapshot));
  } else {
    equipmentState = JSON.parse(JSON.stringify(initialEquipmentData));
  }
  if (simPrePlayTransformerSnapshot) {
    transformerState = JSON.parse(JSON.stringify(simPrePlayTransformerSnapshot));
  } else {
    transformerState = JSON.parse(JSON.stringify(transformersData));
  }

  if (currentFaultSegment) {
    if (typeof updateDidacticPanel === 'function') {
      updateDidacticPanel();
    }
    setupReadyDidacticPanel(currentFaultSegment);
  }

  const skipBtn = document.getElementById('btnSkipToEnd');
  if (skipBtn) skipBtn.disabled = true;

  const statusEl = document.getElementById('txtRealtimeStatus');
  if (statusEl && currentFaultSegment) {
    statusEl.textContent = isEn()
      ? 'Simulation reset. Press Play to start again.'
      : 'Simulação reiniciada. Pressione Play para iniciar novamente.';
  }

  updateSimulationButtonsUI();
  renderAll();
}

function updateSimulationButtonsUI() {
  const playBtns = [document.getElementById('btnPlayTcc'), document.getElementById('btnPlayManual')];
  const stopBtns = [document.getElementById('btnStopTcc'), document.getElementById('btnStopManual')];

  const playSvg = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
  const pauseSvg = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>';
  const stopSvg = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"></rect></svg>';

  playBtns.forEach((btn) => {
    if (!btn) return;
    if (!currentFaultSegment) {
      btn.disabled = true;
      btn.className = 'tool-btn icon-btn btn-sim-play';
      btn.innerHTML = playSvg;
      btn.title = isEn() ? 'Select or insert a fault to enable Play' : 'Selecione ou insira uma falta para habilitar o Play';
    } else if (simState === 'running') {
      btn.disabled = false;
      btn.className = 'tool-btn icon-btn btn-sim-pause';
      btn.innerHTML = pauseSvg;
      btn.title = isEn() ? 'Pause simulation (Pause)' : 'Pausar simulação (Pause)';
    } else if (simState === 'paused') {
      btn.disabled = false;
      btn.className = 'tool-btn icon-btn btn-sim-play';
      btn.innerHTML = playSvg;
      btn.title = isEn() ? 'Resume simulation (Play)' : 'Continuar simulação (Play)';
    } else {
      btn.disabled = false;
      btn.className = 'tool-btn icon-btn btn-sim-play';
      btn.innerHTML = playSvg;
      btn.title = simState === 'completed'
        ? (isEn() ? 'Restart simulation (Play)' : 'Reiniciar simulação (Play)')
        : (isEn() ? 'Start simulation (Play)' : 'Iniciar simulação (Play)');
    }
  });

  stopBtns.forEach((btn) => {
    if (!btn) return;
    btn.innerHTML = stopSvg;
    btn.className = 'tool-btn icon-btn btn-sim-stop';
    if (simState === 'running' || simState === 'paused' || simState === 'completed') {
      btn.disabled = false;
      btn.title = isEn() ? 'Stop simulation and return to initial state (Stop)' : 'Parar simulação e voltar ao estado inicial (Stop)';
    } else {
      btn.disabled = true;
      btn.title = isEn() ? 'Stop simulation and return to initial state (Stop)' : 'Parar simulação e voltar ao estado inicial (Stop)';
    }
  });

  const resetBtns = [document.getElementById('btnReset'), document.getElementById('btnResetManual')];
  const resetSvg = '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><polyline points="21 3 21 8 16 8"/></svg>';
  resetBtns.forEach((btn) => {
    if (!btn) return;
    btn.innerHTML = resetSvg;
    btn.className = 'tool-btn icon-btn btn-sim-reset';
    btn.title = isEn() ? 'Restore network to normal operating state (Reset)' : 'Restaurar rede ao estado normal de operação (Reset)';
  });
}

function resetSimulationNetwork() {
  closeFaultTypeMenu();
  if (typeof closeFaultPermMenu === 'function') closeFaultPermMenu();
  if (typeof closeProtectionMenu === 'function') closeProtectionMenu();
  closeSpeedMenu();
  stopSimulation();
  recordHistory();
  equipmentState = JSON.parse(JSON.stringify(initialEquipmentData));
  transformerState = JSON.parse(JSON.stringify(transformersData));
  faultsState = [];
  currentFaultSegment = null;
  currentFaultPositionFraction = 1.0;
  flisrCompleted = false;
  faultClearedByReclose = false;
  if (typeof busOutages !== 'undefined') busOutages = { AQZ: false, ESB: false, AGF: false };
  faultPermanenceMode = 'permanent';
  simPrePlayEquipmentSnapshot = null;
  simPrePlayTransformerSnapshot = null;
  activeRelayBadges = {};
  if (typeof simModeStates !== 'undefined') {
    simModeStates[activeSimRibbonMode] = createFreshSimModeState();
  }
  setInteractionMode('none');
  renderAll();
  updateToolbarState();
  updateDidacticPanel();
  updateSimulationButtonsUI();
}

function runSimulationSequence(segKey) {
  if (segKey) currentFaultSegment = segKey;
  startSimulation();
}

function finalizeSelfHealingState(segKey, opts = {}) {
  const silent = Boolean(opts && opts.silent);
  if (simAnimationId) {
    cancelAnimationFrame(simAnimationId);
    simAnimationId = null;
  }
  clearSimulationTimers();
  const snapshot = activeSimRibbonMode === 'manual' ? (simPrePlayEquipmentSnapshot || equipmentState) : null;
  const info = getActiveFaultCurrentInfo(segKey, snapshot);
  if (!info) return;

  const { sc, activeCurrent, isGround } = info;
  const seg = sc.seg;
  const coord = evaluateProtectionCoordination(segKey, activeCurrent, isGround, null, snapshot);
  const actingRelayId = coord.primaryId || seg.upstreamRelay;
  const actingSwitchId = coord.primarySwitchId || mapRelayIdToSwitchId(actingRelayId);
  const relay = RELAYS_DATA[actingRelayId] || RELAYS_DATA['21I7'];
  const shotsModes = relay.shots || ['I', 'I', 'T', 'T'];
  const numShots = shotsModes.length;
  const hasReclose = numShots > 1;
  const lockoutPointIdx = numShots * 2;
  const plan = resolveTemporaryClearancePlan(segKey, actingRelayId);

  updateDidacticCardsLayout(segKey, actingRelayId);

  const shotsDetails = shotsModes.map((mode) =>
    calculateRelayShotTime(actingRelayId, activeCurrent, isGround, mode)
  );

  buildReclosePills(segKey, shotsDetails, actingRelayId);

  equipmentState = (activeSimRibbonMode === 'manual' && simPrePlayEquipmentSnapshot)
    ? JSON.parse(JSON.stringify(simPrePlayEquipmentSnapshot))
    : JSON.parse(JSON.stringify(initialEquipmentData));
  transformerState = (activeSimRibbonMode === 'manual' && simPrePlayTransformerSnapshot)
    ? JSON.parse(JSON.stringify(simPrePlayTransformerSnapshot))
    : JSON.parse(JSON.stringify(transformersData));
  if (typeof busOutages !== 'undefined') busOutages = { AQZ: false, ESB: false, AGF: false };

  const firstShot = shotsDetails[0];

  if (plan.is50BF) {
    const backup = typeof get50BFBackupTarget === 'function' ? get50BFBackupTarget(segKey, actingRelayId, snapshot) : null;
    const slActive = isEffectiveLogicalSelectivityEnabled();
    const shActive = isEffectiveSelfHealingEnabled();
    const backupRace = (!slActive && backup && backup.relayId && RELAYS_DATA[backup.relayId])
      ? calculateRelayShotTime(backup.relayId, activeCurrent, isGround, 'I')
      : null;
    const backupTripsBefore50BF = Boolean(backupRace && backupRace.totalTimeMs < firstShot.totalTimeMs + 200);
    faultClearedByReclose = false;
    flisrCompleted = false;
    apply50BFPreSraStep(segKey, seg, coord, actingRelayId, actingSwitchId, backup, firstShot, backupRace, backupTripsBefore50BF, shActive, { silent });
    if (shActive) {
      apply50BFSraIsolate(segKey, actingSwitchId, backup, { silent });
      apply50BFSraRestore(segKey, actingSwitchId, backup, { silent });
    }
    const skipBtn50 = document.getElementById('btnSkipToEnd');
    if (skipBtn50) skipBtn50.disabled = true;
    renderAll();
    return;
  }

  if (plan.clearsAtRecloseNum) {
    applyTemporaryClearanceOutcome(actingRelayId, actingSwitchId, relay, plan.clearsAtRecloseNum, firstShot, coord, seg);
    const skipBtnTmp = document.getElementById('btnSkipToEnd');
    if (skipBtnTmp) skipBtnTmp.disabled = true;
    renderAll();
    return;
  }

  faultClearedByReclose = false;

  if (hasReclose) {
    const totalCyclePoints = (shotsDetails.length - 1) * 2 + 1;
    for (let k = 1; k <= totalCyclePoints; k++) {
      const p = document.getElementById(`timelinePoint${k}`);
      if (p) p.className = 'reclose-pill done';
    }
    shotsDetails.forEach((shot, sIdx) => {
      const tripIdx = sIdx * 2 + 1;
      const sub = document.getElementById(`pointSub${tripIdx}`);
      if (sub) sub.textContent = `${shot.totalTimeMs.toFixed(0)} ms (${shot.shortCode})`;
    });
    for (let d = 1; d < shotsDetails.length; d++) {
      const deadIdx = d * 2;
      const deadSub = document.getElementById(`pointSub${deadIdx}`);
      if (deadSub) deadSub.textContent = `${fmtNum(relay.deadTime, 1)} s`;
    }
    if (numShots >= 3) {
      setTimelineConnectorState('done');
    }
    const lockPill = document.getElementById(`timelinePoint${lockoutPointIdx}`);
    if (lockPill) lockPill.className = 'reclose-pill lockout';
  }

  const step1Desc = buildStep1ResultDesc(seg, coord, firstShot, hasReclose);

  if (isEffectiveSelfHealingEnabled()) {
    // Aplica estado final das chaves após isolamento e recomposição
    seg.isolateSwitches.forEach((sw) => setSwitchState(sw, 'open'));
    if (!seg.isolateSwitches.includes(seg.feederBreaker)) {
      setSwitchState(seg.feederBreaker, 'closed');
    }
    if (!seg.isolateSwitches.includes(seg.upstreamRelay)) {
      setSwitchState(seg.upstreamRelay, 'closed');
    }
    if (seg.tieSwitch) {
      setSwitchState(seg.tieSwitch, 'closed');
      if (!silent) {
        const restoreVisualTtl = simTimingMode === 'didactic' ? 3800 : 1800;
        emitGooseSignal(seg.upstreamRelay, seg.tieSwitch, 'RESTORE', isEn() ? 'FLISR: CLOSE' : 'SRA: FECHAR', restoreVisualTtl);
      }
    }

    flisrCompleted = true;

    const isolHtml = `${isEn() ? 'Switches' : 'Chaves'}: <b>${seg.isolateSwitches.join(', ')}</b>`;
    const restHtml = seg.tieSwitch
      ? (isEn() ? `Support: <b>${seg.tieSwitch}</b> (${seg.supportSource})` : `Socorro: <b>${seg.tieSwitch}</b> (SE ${seg.supportSource})`)
      : (isEn() ? 'Feeder restored' : 'Alimentador recomposto');

    if (!hasReclose) {
      setStepCardState(1, 'done', `${isEn() ? 'OPEN' : 'ABERTO'} (${firstShot.totalTimeMs.toFixed(0)} ms)`, step1Desc);
      setStepCardState(3, 'done', isEn() ? 'ISOLATED' : 'ISOLADO', isolHtml);
      setStepCardState(4, 'done', isEn() ? 'RESTORED' : 'RESTAURADO', restHtml);
    } else {
      setStepCardState(1, 'done', `${isEn() ? 'TRIPPED' : 'ATUOU'} (${firstShot.totalTimeMs.toFixed(0)} ms)`, step1Desc);
      setStepCardState(2, 'done', 'LOCKOUT');
      setStepCardState(3, 'done', isEn() ? 'ISOLATED' : 'ISOLADO', isolHtml);
      setStepCardState(4, 'done', isEn() ? 'RESTORED' : 'RESTAURADO', restHtml);
    }

    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) statusEl.textContent = isEn() ? 'Self-Healing completed successfully.' : 'Self-Healing concluído com sucesso.';
    setStatusIndicator(
      'flisr',
      isEn()
        ? 'Network Restored: Self-Healing completed successfully (100% of healthy sections supplied)'
        : 'Rede Recomposta: Self-Healing concluído com sucesso (100% dos trechos sãos restabelecidos)'
    );
  } else {
    // Sem Self-Healing: para em Lockout no dispositivo atuante sem isolar nem fechar tie switch
    if (sc.energized && coord.primaryId && !coord.unpickup) {
      applyTripActionFromCoord(coord, actingSwitchId, true);
      if (!isEffectiveLogicalSelectivityEnabled() && coord.simultaneousBackups && coord.simultaneousBackups.length) {
        coord.simultaneousBackups.forEach((bk) => {
          setSwitchState(bk.switchId, 'open');
          activeRelayBadges[bk.switchId] = { text: 'TRIP', kind: 'trip' };
        });
      }
    }

    flisrCompleted = false;

    setStepCardState(
      1,
      'done',
      hasReclose
        ? `${isEn() ? 'TRIPPED' : 'ATUOU'} (${firstShot.totalTimeMs.toFixed(0)} ms)`
        : `${isEn() ? 'OPEN' : 'ABERTO'} (${firstShot.totalTimeMs.toFixed(0)} ms)`,
      step1Desc
    );
    if (hasReclose) {
      setStepCardState(2, 'done', 'LOCKOUT');
    }
    setStepCardState(
      3,
      'idle',
      isEn() ? 'DISABLED' : 'DESATIVADO',
      activeSimRibbonMode === 'manual'
        ? (isEn() ? 'Manual Mode: curve-based tripping only (no Self-Healing).' : 'Modo Inserção Manual: atuação apenas pelas curvas (sem Self-Healing).')
        : (isEn() ? 'Self-Healing disabled: section remains locked out.' : 'Self-Healing desativado: trecho permanece bloqueado.')
    );
    setStepCardState(
      4,
      'idle',
      isEn() ? 'DISABLED' : 'DESATIVADO',
      activeSimRibbonMode === 'manual'
        ? (isEn() ? 'Manual Mode: healthy sections remain de-energized.' : 'Modo Inserção Manual: trechos sãos permanecem sem recomposição.')
        : (isEn() ? 'Self-Healing disabled: downstream healthy sections not restored.' : 'Self-Healing desativado: trechos sãos a jusante sem recomposição.')
    );

    const statusEl = document.getElementById('txtRealtimeStatus');
    if (statusEl) {
      statusEl.textContent = activeSimRibbonMode === 'manual'
        ? (isEn() ? 'Protection curve tripping completed.' : 'Atuação concluída apenas pelas curvas de proteção.')
        : (isEn() ? 'Lockout completed (Self-Healing disabled).' : 'Bloqueio (Lockout) concluído (Self-Healing desativado).');
    }
    setStatusIndicator(
      'lockout',
      activeSimRibbonMode === 'manual'
        ? (isEn() ? 'Lockout: Exclusive protection curve tripping in Manual Mode' : 'Bloqueio (Lockout): Atuação exclusiva pelas curvas no modo Inserção Manual')
        : (isEn() ? 'Lockout: Self-Healing disabled; network remains open after protection trip' : 'Bloqueio (Lockout): Self-Healing desativado; rede permanece aberta após atuação da proteção')
    );
  }

  const skipBtn = document.getElementById('btnSkipToEnd');
  if (skipBtn) skipBtn.disabled = true;

  renderAll();
}

function skipToSimulationEnd() {
  if (!currentFaultSegment) return;
  clearSimAutoPauseFlags();
  if (simAnimationId) {
    cancelAnimationFrame(simAnimationId);
    simAnimationId = null;
  }
  clearSimulationTimers();
  simNextEventIndex = simTimelineEvents.length;
  simCurrentTimeMs = 9999999;
  finalizeSelfHealingState(currentFaultSegment);
  simState = 'completed';
  updateSimulationButtonsUI();
}

function applyPresetFault(segKey, faultType) {
  if (faultType) {
    selectedFaultType = faultType;
  }
  stopSimulation();
  const seg = SEGMENTS_DATA[segKey];
  if (!seg) return;

  const segLines = (typeof BASE_SEGMENT_LINES_GEOMETRY !== 'undefined')
    ? BASE_SEGMENT_LINES_GEOMETRY.filter((s) => s.zone === segKey)
    : [];
  const segCoord = segmentLabels.find((s) => s.code === segKey);
  const baseSegCoord = BASE_SEGMENT_LABELS.find((s) => s.code === segKey);
  let baseX = baseSegCoord ? baseSegCoord.x : 350;
  let y = baseSegCoord ? baseSegCoord.y : (segCoord ? segCoord.y : 150);

  if (segLines.length > 0) {
    const primaryLine = segLines[0];
    if (baseSegCoord && baseSegCoord.isVerticalBranch) {
      baseX = Math.round((primaryLine.x1 + primaryLine.x2) / 2);
      y = primaryLine.y1;
    } else {
      const spanMid = (primaryLine.x1 + primaryLine.x2) / 2;
      const maxRight = primaryLine.x2 - 42;
      baseX = Math.round(Math.min(spanMid + 22, maxRight));
      y = primaryLine.y1;
    }
  }
  const svg = document.getElementById('unifilarSvg');
  const vb = svg && svg.viewBox ? svg.viewBox.baseVal : null;
  const vWidth = (vb && vb.width) ? vb.width : (typeof BASE_DIAGRAM_WIDTH !== 'undefined' ? BASE_DIAGRAM_WIDTH : 1000);
  const x = (typeof mapDiagramX === 'function')
    ? Math.round(mapDiagramX(baseX, vWidth))
    : (segCoord ? segCoord.x : baseX);

  recordHistory();
  currentFaultPositionFraction = 1.0;
  faultsState = [{ id: 'fault_' + Date.now(), x, y, baseX, zone: segKey, fraction: 1.0 }];
  currentFaultSegment = segKey;
  flisrCompleted = false;
  faultClearedByReclose = false;
  simPrePlayEquipmentSnapshot = JSON.parse(JSON.stringify(initialEquipmentData));
  equipmentState = JSON.parse(JSON.stringify(initialEquipmentData));
  simPrePlayTransformerSnapshot = JSON.parse(JSON.stringify(transformersData));
  transformerState = JSON.parse(JSON.stringify(transformersData));

  if (typeof adaptFaultPermanenceForSegment === 'function') {
    adaptFaultPermanenceForSegment(segKey);
  }
  expandSidePanel();
  renderAll();
  updateToolbarState();
  renderTutorialTopic(1);
  updateDidacticPanel();
  setupReadyDidacticPanel(segKey);
  updateSimulationButtonsUI();
  if (typeof syncFaultPermUI === 'function') {
    syncFaultPermUI();
  }
  if (typeof toggleFaultPermMenu === 'function') {
    toggleFaultPermMenu(null, activeSimRibbonMode, true);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (simState === 'running') {
      simAutoPausedBrowserTab = true;
      pauseSimulation();
    }
  } else if (simAutoPausedBrowserTab) {
    const canResume = (currentRibbonTab === 'tcc' || currentRibbonTab === 'manual') && !simAutoPausedRibbonTab;
    simAutoPausedBrowserTab = false;
    if (canResume && simState === 'paused') {
      startSimulation();
    }
  }
});

