function mapDiagramX(origX, vWidth) {
  if (origX <= 220) return origX;
  const rightBusBase = 930;
  const rightBusNew = vWidth - 70;
  if (origX >= rightBusBase) {
    return rightBusNew + (origX - rightBusBase);
  }
  return 220 + (origX - 220) * ((rightBusNew - 220) / (rightBusBase - 220));
}

function unmapDiagramX(x, vWidth) {
  if (x <= 220) return x;
  const rightBusBase = 930;
  const rightBusNew = vWidth - 70;
  if (x >= rightBusNew) {
    return rightBusBase + (x - rightBusNew);
  }
  return 220 + (x - 220) * ((rightBusBase - 220) / (rightBusNew - 220));
}


/* ==========================================================================
   3. SOLVER TOPOLOGICO DE ESTADO ELETRICO DOS TRECHOS
   ========================================================================== */
function getSwitchState(swId) {
  if (swId === 'TR1_L') return transformerState[0].leftSwitchState;
  if (swId === 'TR1_R') return transformerState[0].rightSwitchState;
  if (swId === 'TR2_L') return transformerState[1].leftSwitchState;
  if (swId === 'TR2_R') return transformerState[1].rightSwitchState;
  const eq = equipmentState.find((e) => e.id === swId);
  return eq ? eq.state : 'open';
}

function setSwitchState(swId, newState) {
  if (swId === 'TR1_L') { transformerState[0].leftSwitchState = newState; return; }
  if (swId === 'TR1_R') { transformerState[0].rightSwitchState = newState; return; }
  if (swId === 'TR2_L') { transformerState[1].leftSwitchState = newState; return; }
  if (swId === 'TR2_R') { transformerState[1].rightSwitchState = newState; return; }
  const eq = equipmentState.find((e) => e.id === swId);
  if (eq) eq.state = newState;
}

function computeZoneElectricalStates() {
  const adj = {};
  const addEdge = (u, v) => {
    if (!adj[u]) adj[u] = [];
    if (!adj[v]) adj[v] = [];
    adj[u].push(v);
    adj[v].push(u);
  };

  addEdge('T7', 'T10');
  addEdge('T10', 'T11');

  SWITCH_GRAPH_EDGES.forEach((edge) => {
    if (getSwitchState(edge.sw) === 'closed') {
      addEdge(edge.a, edge.b);
    }
  });

  const outages = typeof busOutages !== 'undefined' && busOutages ? busOutages : {};
  const aqzEnergized =
    !outages.AQZ &&
    ((getSwitchState('TR1_L') === 'closed' && getSwitchState('TR1_R') === 'closed') ||
      (getSwitchState('TR2_L') === 'closed' && getSwitchState('TR2_R') === 'closed'));
  const esbEnergized = !outages.ESB;
  const agfEnergized = !outages.AGF;

  const fedBy = {};
  const queue = [];

  if (aqzEnergized) {
    fedBy['SRC_AQZ'] = 'AQZ';
    queue.push('SRC_AQZ');
  }
  if (esbEnergized) {
    fedBy['SRC_ESB'] = 'ESB';
    queue.push('SRC_ESB');
  }
  if (agfEnergized) {
    fedBy['SRC_AGF'] = 'AGF';
    queue.push('SRC_AGF');
  }

  while (queue.length > 0) {
    const curr = queue.shift();
    const neighbors = adj[curr] || [];
    neighbors.forEach((nxt) => {
      if (!fedBy[nxt]) {
        fedBy[nxt] = fedBy[curr];
        queue.push(nxt);
      }
    });
  }

  const zoneStates = {};
  const busFaultSrcMap = { BUS_AQZ: 'SRC_AQZ', BUS_ESB: 'SRC_ESB', BUS_AGF: 'SRC_AGF' };
  const activeBusFaultNode = (!faultClearedByReclose && currentFaultSegment) ? busFaultSrcMap[currentFaultSegment] : null;
  ['SRC_AQZ', 'SRC_ESB', 'SRC_AGF'].forEach((s) => {
    if (activeBusFaultNode === s) {
      zoneStates[s] = 'faulted';
    } else {
      zoneStates[s] = fedBy[s] ? 'energized' : 'deenergized';
    }
  });

  Object.keys(SEGMENTS_DATA).forEach((segId) => {
    if (segId === currentFaultSegment && !faultClearedByReclose) {
      zoneStates[segId] = 'faulted';
    } else if (!fedBy[segId]) {
      zoneStates[segId] = 'deenergized';
    } else {
      const normalSrc = SEGMENTS_DATA[segId].normalSource;
      if (fedBy[segId] !== normalSrc || (flisrCompleted && SEGMENTS_DATA[segId].feeder === SEGMENTS_DATA[currentFaultSegment]?.feeder)) {
        zoneStates[segId] = 'recomposed';
      } else {
        zoneStates[segId] = 'energized';
      }
    }
  });

  return zoneStates;
}

const LEFT_NEIGHBOR_BY_SEGMENT = {
  T1: 'SRC_AQZ', T2: 'T1', T3: 'T2', T4: 'T3',
  T5: 'SRC_AQZ', T6: 'T5', T7: 'T6',
  T8: 'SRC_AQZ', T9: 'T8', T10: 'T9', T11: 'T10',
  T12: 'SRC_AQZ', T13: 'T12', T14: 'T13', T15: 'T14', T16: 'T15'
};

function computeSegmentCurrentFlows() {
  const adj = {};
  const addEdge = (u, v) => {
    if (!adj[u]) adj[u] = [];
    if (!adj[v]) adj[v] = [];
    adj[u].push(v);
    adj[v].push(u);
  };

  addEdge('T7', 'T10');
  addEdge('T10', 'T11');

  SWITCH_GRAPH_EDGES.forEach((edge) => {
    if (getSwitchState(edge.sw) === 'closed') {
      addEdge(edge.a, edge.b);
    }
  });

  const outages = typeof busOutages !== 'undefined' && busOutages ? busOutages : {};
  const aqzEnergized =
    !outages.AQZ &&
    ((getSwitchState('TR1_L') === 'closed' && getSwitchState('TR1_R') === 'closed') ||
      (getSwitchState('TR2_L') === 'closed' && getSwitchState('TR2_R') === 'closed'));
  const esbEnergized = !outages.ESB;
  const agfEnergized = !outages.AGF;

  const fedBy = {};
  const parent = {};
  const children = {};
  const bfsOrder = [];
  const queue = [];

  if (aqzEnergized) {
    fedBy['SRC_AQZ'] = 'AQZ';
    parent['SRC_AQZ'] = null;
    queue.push('SRC_AQZ');
  }
  if (esbEnergized) {
    fedBy['SRC_ESB'] = 'ESB';
    parent['SRC_ESB'] = null;
    queue.push('SRC_ESB');
  }
  if (agfEnergized) {
    fedBy['SRC_AGF'] = 'AGF';
    parent['SRC_AGF'] = null;
    queue.push('SRC_AGF');
  }

  while (queue.length > 0) {
    const curr = queue.shift();
    bfsOrder.push(curr);
    const neighbors = adj[curr] || [];
    neighbors.forEach((nxt) => {
      if (!fedBy[nxt]) {
        fedBy[nxt] = fedBy[curr];
        parent[nxt] = curr;
        if (!children[curr]) children[curr] = [];
        children[curr].push(nxt);
        queue.push(nxt);
      }
    });
  }

  const subtreeLoad = {};
  for (let i = bfsOrder.length - 1; i >= 0; i--) {
    const node = bfsOrder[i];
    const seg = SEGMENTS_DATA[node];
    let total = seg ? Number(seg.load || 0) : 0;
    const ch = children[node] || [];
    for (let j = 0; j < ch.length; j++) {
      total += subtreeLoad[ch[j]] || 0;
    }
    subtreeLoad[node] = total;
  }

  const faultTargetNode = (typeof getFaultTargetData === 'function' && getFaultTargetData(currentFaultSegment)?.busNodeId) || currentFaultSegment;
  const faultPathSet = {};
  let faultFlowCurrent = 0;
  if (currentFaultSegment && !faultClearedByReclose && fedBy[faultTargetNode] && typeof getActiveFaultCurrentInfo === 'function') {
    const info = getActiveFaultCurrentInfo(currentFaultSegment);
    if (info && info.activeCurrent > 0) {
      faultFlowCurrent = info.activeCurrent;
      let curr = faultTargetNode;
      while (curr) {
        faultPathSet[curr] = true;
        curr = parent[curr];
      }
    }
  }

  const zoneStates = computeZoneElectricalStates();
  const byZone = {};
  Object.keys(SEGMENTS_DATA).forEach((segId) => {
    const energized = Boolean(fedBy[segId]);
    const isFaultFlow = Boolean(faultPathSet[segId]);
    let current = 0;
    if (energized) {
      current = isFaultFlow ? faultFlowCurrent : (subtreeLoad[segId] || 0);
    }
    let dir = 1;
    if (energized && parent[segId]) {
      dir = parent[segId] === LEFT_NEIGHBOR_BY_SEGMENT[segId] ? 1 : -1;
    }
    byZone[segId] = {
      current,
      isFaultFlow,
      state: zoneStates[segId] || (energized ? 'energized' : 'deenergized'),
      dir,
      fedBy: fedBy[segId] || null
    };
  });

  ['SRC_AQZ', 'SRC_ESB', 'SRC_AGF'].forEach((srcId) => {
    const energized = Boolean(fedBy[srcId]);
    const isFaultFlow = Boolean(faultPathSet[srcId]);
    byZone[srcId] = {
      current: energized ? (isFaultFlow ? faultFlowCurrent : (subtreeLoad[srcId] || 0)) : 0,
      isFaultFlow,
      state: zoneStates[srcId] || (energized ? 'energized' : 'deenergized'),
      dir: 1,
      fedBy: fedBy[srcId] || null
    };
  });

  return { byZone, fedBy, parent, subtreeLoad };
}

/* ==========================================================================
   4. MOTOR DE CALCULO DE CURTO-CIRCUITO & IED SEL 751
   ========================================================================== */
function getSwitchStateFrom(swId, customEq) {
  if (!customEq) return getSwitchState(swId);
  if (swId === 'TR1_L') return transformerState[0].leftSwitchState;
  if (swId === 'TR1_R') return transformerState[0].rightSwitchState;
  if (swId === 'TR2_L') return transformerState[1].leftSwitchState;
  if (swId === 'TR2_R') return transformerState[1].rightSwitchState;
  const eq = customEq.find((e) => e.id === swId);
  return eq ? eq.state : 'open';
}

function mapRelayIdToSwitchId(relayId) {
  if (!relayId) return null;
  if (relayId === 'RL3_G1' || relayId === 'RL3_G2') return 'RL3';
  if (relayId === '01Z1') return 'TR1_R';
  if (relayId === '01Z2') return 'TR2_R';
  return relayId;
}

function traceEnergizedPathToSegment(segKey, customEq = null) {
  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) {
    return { energized: false, source: null, segmentsPath: [], switchIds: [], relayIds: [], entryFromLeft: true };
  }

  const targetNode = seg.busNodeId || segKey;
  const ignoreOutages = customEq !== null;
  const outages = (!ignoreOutages && typeof busOutages !== 'undefined' && busOutages) ? busOutages : {};

  const adj = {};
  const addEdge = (u, v, sw) => {
    if (!adj[u]) adj[u] = [];
    if (!adj[v]) adj[v] = [];
    adj[u].push({ to: v, sw });
    adj[v].push({ to: u, sw });
  };

  addEdge('T7', 'T10', null);
  addEdge('T10', 'T11', null);

  SWITCH_GRAPH_EDGES.forEach((edge) => {
    if (getSwitchStateFrom(edge.sw, customEq) === 'closed') {
      addEdge(edge.a, edge.b, edge.sw);
    }
  });

  const tr1On = getSwitchStateFrom('TR1_L', customEq) === 'closed' && getSwitchStateFrom('TR1_R', customEq) === 'closed';
  const tr2On = getSwitchStateFrom('TR2_L', customEq) === 'closed' && getSwitchStateFrom('TR2_R', customEq) === 'closed';
  const aqzEnergized = !outages.AQZ && (tr1On || tr2On);
  const esbEnergized = !outages.ESB;
  const agfEnergized = !outages.AGF;

  const fedBy = {};
  const parent = {};
  const parentSw = {};
  const queue = [];

  if (aqzEnergized) {
    fedBy['SRC_AQZ'] = 'AQZ';
    parent['SRC_AQZ'] = null;
    parentSw['SRC_AQZ'] = null;
    queue.push('SRC_AQZ');
  }
  if (esbEnergized) {
    fedBy['SRC_ESB'] = 'ESB';
    parent['SRC_ESB'] = null;
    parentSw['SRC_ESB'] = null;
    queue.push('SRC_ESB');
  }
  if (agfEnergized) {
    fedBy['SRC_AGF'] = 'AGF';
    parent['SRC_AGF'] = null;
    parentSw['SRC_AGF'] = null;
    queue.push('SRC_AGF');
  }

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr === targetNode) break;
    const neighbors = adj[curr] || [];
    for (let i = 0; i < neighbors.length; i++) {
      const edge = neighbors[i];
      if (!fedBy[edge.to]) {
        fedBy[edge.to] = fedBy[curr];
        parent[edge.to] = curr;
        parentSw[edge.to] = edge.sw;
        queue.push(edge.to);
      }
    }
  }

  if (!fedBy[targetNode]) {
    return { energized: false, source: null, segmentsPath: [], switchIds: [], relayIds: [], entryFromLeft: true };
  }

  if (seg.isBus && targetNode === 'SRC_AQZ' && fedBy['SRC_AQZ'] === 'AQZ') {
    const switchesToOpen = [];
    const badgeKeys = [];
    if (tr1On) { switchesToOpen.push('TR1_R'); badgeKeys.push('01Z1'); }
    if (tr2On) { switchesToOpen.push('TR2_R'); badgeKeys.push('01Z2'); }
    const relayId = tr2On ? '01Z2' : '01Z1';
    return {
      energized: true,
      isBus: true,
      busKey: 'BUS_AQZ',
      source: 'AQZ',
      segmentsPath: [],
      switchIds: switchesToOpen.slice(),
      switchesToOpen,
      badgeKeys,
      relayIds: [relayId],
      entryFromLeft: true
    };
  }

  if (seg.isBus && targetNode === 'SRC_ESB' && fedBy['SRC_ESB'] === 'ESB') {
    const esbSw = [];
    if (getSwitchStateFrom('21S7', customEq) === 'closed') esbSw.push('21S7');
    if (getSwitchStateFrom('21S1', customEq) === 'closed') esbSw.push('21S1');
    return {
      energized: true,
      isBus: true,
      busKey: 'BUS_ESB',
      source: 'ESB',
      segmentsPath: [],
      switchIds: esbSw.slice(),
      switchesToOpen: esbSw,
      badgeKeys: esbSw.slice(),
      busOutageSource: 'ESB',
      relayIds: ['01Z_ESB'],
      entryFromLeft: true
    };
  }

  if (seg.isBus && targetNode === 'SRC_AGF' && fedBy['SRC_AGF'] === 'AGF') {
    const agfSw = [];
    if (getSwitchStateFrom('21I2', customEq) === 'closed') agfSw.push('21I2');
    return {
      energized: true,
      isBus: true,
      busKey: 'BUS_AGF',
      source: 'AGF',
      segmentsPath: [],
      switchIds: agfSw.slice(),
      switchesToOpen: agfSw,
      badgeKeys: agfSw.slice(),
      busOutageSource: 'AGF',
      relayIds: ['01Z_AGF'],
      entryFromLeft: true
    };
  }

  const segmentsPathRev = [];
  const switchIds = []; // Do mais próximo da falta até a subestação alimentadora
  const relayIds = [];

  let curr = targetNode;
  while (curr && (!curr.startsWith('SRC_') || curr === targetNode)) {
    if (SEGMENTS_DATA[curr]) {
      segmentsPathRev.push(curr);
    }
    const pNode = parent[curr];
    const swId = parentSw[curr];
    if (swId) {
      switchIds.push(swId);
      let relayId = swId;
      if (swId === 'RL3') {
        relayId = (pNode === 'T9') ? 'RL3_G2' : 'RL3_G1';
      }
      if (RELAYS_DATA[relayId]) {
        relayIds.push(relayId);
      }
    }
    if (!pNode) break;
    curr = pNode;
  }

  return {
    energized: true,
    isBus: Boolean(seg.isBus),
    busKey: seg.isBus ? segKey : null,
    source: fedBy[targetNode],
    segmentsPath: segmentsPathRev.reverse(),
    switchIds,
    relayIds,
    entryFromLeft: seg.isBus ? true : (parent[targetNode] === LEFT_NEIGHBOR_BY_SEGMENT[targetNode])
  };
}

function calculateShortCircuitForSegment(segKey, fractionOverride, eqSnapshot = null) {
  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) return null;

  const frac = (typeof fractionOverride === 'number' && !isNaN(fractionOverride))
    ? Math.max(0, Math.min(1, fractionOverride))
    : getEffectiveFaultFraction(segKey);

  if (activeSimRibbonMode === 'manual') {
    const path = traceEnergizedPathToSegment(segKey, eqSnapshot);
    if (!path.energized) {
      return {
        seg,
        energized: false,
        source: null,
        fraction: frac,
        r1: 0, x1: 0, r0: 0, x0: 0, z1Mag: Infinity,
        i3f: 0, i2f: 0, ift: 0, iftm: 0
      };
    }

    const src = SOURCES[path.source] || SOURCES.AQZ;
    let r1 = src.z1[0], x1 = src.z1[1];
    let r0 = src.z0[0], x0 = src.z0[1];
    const effFrac = path.entryFromLeft ? frac : (1.0 - frac);

    path.segmentsPath.forEach((sid, idx) => {
      const s = SEGMENTS_DATA[sid];
      if (s) {
        const segFrac = (idx === path.segmentsPath.length - 1) ? effFrac : 1.0;
        r1 += s.z1[0] * segFrac;
        x1 += s.z1[1] * segFrac;
        r0 += s.z0[0] * segFrac;
        x0 += s.z0[1] * segFrac;
      }
    });

    const z1Mag = Math.sqrt(r1 * r1 + x1 * x1);
    const i3f = I_BASE / z1Mag;
    const i2f = (Math.sqrt(3) / 2) * i3f;

    const rFt = 2 * r1 + r0;
    const xFt = 2 * x1 + x0;
    const zFtMag = Math.sqrt(rFt * rFt + xFt * xFt);
    const ift = (3 * I_BASE) / zFtMag;

    const rFtm = rFt + 3 * RC_PU;
    const zFtmMag = Math.sqrt(rFtm * rFtm + xFt * xFt);
    const iftm = (3 * I_BASE) / zFtmMag;

    return { seg, energized: true, source: path.source, fraction: frac, r1, x1, r0, x0, z1Mag, i3f, i2f, ift, iftm };
  }

  const src = SOURCES.AQZ;
  let r1 = src.z1[0], x1 = src.z1[1];
  let r0 = src.z0[0], x0 = src.z0[1];

  seg.pathFromAQZ.forEach((sid, idx) => {
    const s = SEGMENTS_DATA[sid];
    if (s) {
      const segFrac = (idx === seg.pathFromAQZ.length - 1) ? frac : 1.0;
      r1 += s.z1[0] * segFrac;
      x1 += s.z1[1] * segFrac;
      r0 += s.z0[0] * segFrac;
      x0 += s.z0[1] * segFrac;
    }
  });

  const z1Mag = Math.sqrt(r1 * r1 + x1 * x1);
  const i3f = I_BASE / z1Mag;
  const i2f = (Math.sqrt(3) / 2) * i3f;

  const rFt = 2 * r1 + r0;
  const xFt = 2 * x1 + x0;
  const zFtMag = Math.sqrt(rFt * rFt + xFt * xFt);
  const ift = (3 * I_BASE) / zFtMag;

  const rFtm = rFt + 3 * RC_PU;
  const zFtmMag = Math.sqrt(rFtm * rFtm + xFt * xFt);
  const iftm = (3 * I_BASE) / zFtmMag;

  return { seg, energized: true, source: 'AQZ', fraction: frac, r1, x1, r0, x0, z1Mag, i3f, i2f, ift, iftm };
}

// Calcula o tempo real de atuação (ms) de uma abertura específica ('I' ou 'T') do IED SEL 751
function calculateRelayShotTime(relayId, faultCurrent, isGround, shotMode) {
  const rdata = RELAYS_DATA[relayId] || RELAYS_DATA['21I7'];
  const elem = isGround ? rdata.ground : rdata.phase;
  const ip = elem.pickup;
  const td = elem.dial;
  const inst = elem.inst;

  // Se a operação permite função 50 ('I') e a corrente supera o pickup instantâneo
  if (shotMode === 'I' && inst && faultCurrent >= inst) {
    const tInstMs = (elem.instDelay || 0.05) * 1000;
    return {
      shortCode: isGround ? '50N' : '50',
      element: isGround ? '50N (Instantâneo Neutro)' : '50 (Instantâneo Fase)',
      curveType: 'Tempo Definido',
      pickup: ip,
      multiple: faultCurrent / ip,
      curveTimeMs: tInstMs,
      totalTimeMs: tInstMs + 13 + 50
    };
  }

  // Caso contrário, atua pela curva temporizada 51/51N (IEC NI ou MI)
  let mult = faultCurrent / ip;
  if (mult <= 1.0) mult = 1.01;
  if (mult > 30.0) mult = 30.0;

  const isNI = elem.curve === 'NI';
  const tSec = isNI
    ? td * (0.14 / (Math.pow(mult, 0.02) - 1))
    : td * (13.5 / (mult - 1));
  const curveMs = tSec * 1000;

  return {
    shortCode: isGround ? '51N' : '51',
    element: isGround ? '51N (Neutro Temporizado)' : '51 (Fase Temporizada)',
    curveType: isNI ? 'IEC Normalmente Inversa (NI)' : 'IEC Muito Inversa (MI)',
    pickup: ip,
    multiple: mult,
    curveTimeMs: curveMs,
    totalTimeMs: curveMs + 13 + 50
  };
}

function getUpstreamRelayChain(segKey, eqSnapshot = null) {
  if (activeSimRibbonMode === 'manual') {
    const path = traceEnergizedPathToSegment(segKey, eqSnapshot);
    if (!path.energized) return [];
    const chain = path.relayIds.slice();
    if (!path.isBus && path.source === 'AQZ') {
      const trId = ['T8', 'T9', 'T12', 'T13', 'T14'].includes(segKey) ? 'TR2' : 'TR1';
      chain.push(trId);
    }
    return chain;
  }

  const chains = {
    T1:  ['21I7', 'TR1'],
    T2:  ['RS1', '21I7', 'TR1'],
    T3:  ['RS3', '21S7'],
    T4:  ['RS3', '21S7'],
    T5:  ['21I6', 'TR1'],
    T6:  ['RS2', '21I6', 'TR1'],
    T7:  ['RS4', '21S1'],
    T8:  ['21I5', 'TR2'],
    T9:  ['RS4', '21I5', 'TR2'],
    T10: ['RS4', '21S1'],
    T11: ['RS4', '21S1'],
    T12: ['21I4', 'TR2'],
    T13: ['RS5', '21I4', 'TR2'],
    T14: ['RS6', 'RS5', '21I4', 'TR2'],
    T15: ['RS7', '21I2'],
    T16: ['RS7', '21I2']
  };
  if (chains[segKey]) return chains[segKey].slice();
  const seg = typeof getFaultTargetData === 'function' ? getFaultTargetData(segKey) : SEGMENTS_DATA[segKey];
  if (!seg) return ['21I7'];
  const list = [seg.upstreamRelay];
  if (!seg.isBus && seg.feederBreaker && seg.feederBreaker !== seg.upstreamRelay) {
    list.push(seg.feederBreaker);
  }
  return list;
}

function evaluateProtectionCoordination(segKey, activeCurrent, isGround, shotMode, eqSnapshot = null) {
  if (activeSimRibbonMode === 'manual') {
    const path = traceEnergizedPathToSegment(segKey, eqSnapshot);
    if (!path.energized || activeCurrent <= 0.05 || !path.relayIds.length) {
      return {
        energized: path.energized,
        chain: [],
        primaryId: null,
        primarySwitchId: null,
        primaryShot: null,
        backupId: null,
        backupShot: null,
        marginMs: null,
        simultaneousTrip: false,
        simultaneousBackups: []
      };
    }

    const candidates = path.relayIds.map((id, idx) => {
      const rdata = RELAYS_DATA[id];
      const elem = isGround ? rdata.ground : rdata.phase;
      const sensitized = activeCurrent > elem.pickup;
      const mode = (rdata.shots && rdata.shots[0]) || 'I';
      const shot = sensitized ? calculateRelayShotTime(id, activeCurrent, isGround, mode) : null;
      return { id, switchId: mapRelayIdToSwitchId(id), idx, sensitized, shot };
    });

    const sensitizedList = candidates.filter((c) => c.sensitized);
    if (!sensitizedList.length) {
      // Nenhum pickup atingido (ex.: falta muito fraca), mas mantém referência topológica do primeiro relé a montante
      const fallbackId = path.relayIds[0];
      const fallbackRelay = RELAYS_DATA[fallbackId];
      const fallbackMode = (fallbackRelay.shots && fallbackRelay.shots[0]) || 'I';
      return {
        energized: true,
        unpickup: true,
        chain: getUpstreamRelayChain(segKey, eqSnapshot),
        primaryId: fallbackId,
        primarySwitchId: mapRelayIdToSwitchId(fallbackId),
        primaryShot: calculateRelayShotTime(fallbackId, activeCurrent, isGround, fallbackMode),
        backupId: path.relayIds[1] || null,
        backupShot: null,
        marginMs: null,
        simultaneousTrip: false,
        simultaneousBackups: []
      };
    }

    // Seleciona o relé sensibilizado de menor tempo de atuação (critério puro das curvas; desempate pelo mais próximo da falta)
    let winner = sensitizedList[0];
    for (let i = 1; i < sensitizedList.length; i++) {
      const c = sensitizedList[i];
      if (c.shot.totalTimeMs < winner.shot.totalTimeMs - 1e-6) {
        winner = c;
      } else if (Math.abs(c.shot.totalTimeMs - winner.shot.totalTimeMs) <= 1e-6 && c.idx < winner.idx) {
        winner = c;
      }
    }

    const others = sensitizedList.filter((c) => c.id !== winner.id);
    others.sort((a, b) => a.shot.totalTimeMs - b.shot.totalTimeMs);
    const nearestBackup = others[0] || null;
    const simultaneousBackups = others
      .filter((c) => c.shot.totalTimeMs <= winner.shot.totalTimeMs + 65)
      .map((c) => ({
        relayId: c.id,
        switchId: c.switchId,
        shot: c.shot,
        marginMs: c.shot.totalTimeMs - winner.shot.totalTimeMs
      }));

    const isDirectBusWinner = Boolean(path.isBus && winner.idx === 0 && path.switchesToOpen);
    return {
      energized: true,
      isBusPrimary: isDirectBusWinner,
      switchesToOpen: isDirectBusWinner ? path.switchesToOpen.slice() : null,
      badgeKeys: isDirectBusWinner && path.badgeKeys ? path.badgeKeys.slice() : null,
      busOutageSource: isDirectBusWinner ? (path.busOutageSource || null) : null,
      chain: getUpstreamRelayChain(segKey, eqSnapshot),
      primaryId: winner.id,
      primarySwitchId: winner.switchId,
      primaryShot: winner.shot,
      backupId: nearestBackup ? nearestBackup.id : null,
      backupShot: nearestBackup ? nearestBackup.shot : null,
      marginMs: nearestBackup ? (nearestBackup.shot.totalTimeMs - winner.shot.totalTimeMs) : null,
      simultaneousTrip: simultaneousBackups.length > 0,
      simultaneousBackups
    };
  }

  const chain = getUpstreamRelayChain(segKey);
  const primaryId = chain[0];
  const primaryRelay = RELAYS_DATA[primaryId] || RELAYS_DATA['21I7'];
  const primaryShot = calculateRelayShotTime(
    primaryId,
    activeCurrent,
    isGround,
    shotMode || (primaryRelay.shots && primaryRelay.shots[0]) || 'I'
  );

  const backupId = chain.slice(1).find((id) => Boolean(RELAYS_DATA[id])) || null;
  if (!backupId) {
    return {
      energized: true,
      chain,
      primaryId,
      primarySwitchId: mapRelayIdToSwitchId(primaryId),
      primaryShot,
      backupId: null,
      backupShot: null,
      marginMs: null,
      simultaneousTrip: false,
      simultaneousBackups: []
    };
  }

  const backupRelay = RELAYS_DATA[backupId];
  const backupMode = (backupRelay.shots && backupRelay.shots[0]) || 'I';
  const backupShot = calculateRelayShotTime(backupId, activeCurrent, isGround, backupMode);
  const marginMs = backupShot.totalTimeMs - primaryShot.totalTimeMs;
  const simultaneousTrip = !isEffectiveLogicalSelectivityEnabled() && marginMs <= 65;

  return {
    energized: true,
    chain,
    primaryId,
    primarySwitchId: mapRelayIdToSwitchId(primaryId),
    primaryShot,
    backupId,
    backupShot,
    marginMs,
    simultaneousTrip,
    simultaneousBackups: simultaneousTrip ? [{
      relayId: backupId,
      switchId: mapRelayIdToSwitchId(backupId),
      shot: backupShot,
      marginMs
    }] : []
  };
}

function get50BFBackupTarget(segKey, primaryId, eqSnapshot = null) {
  const chain = getUpstreamRelayChain(segKey, eqSnapshot);
  if (!chain || !chain.length) return null;
  const pIdx = chain.indexOf(primaryId);
  const nextIdx = pIdx >= 0 ? pIdx + 1 : 1;
  const nextRaw = chain[nextIdx];
  if (!nextRaw) return null;

  if (nextRaw === 'TR1' || nextRaw === 'TR2') {
    return {
      isBusBackup: true,
      relayId: '01Z2',
      displayName: '01Z1 / 01Z2',
      arcTargetId: nextRaw === 'TR1' ? '01Z1' : '01Z2',
      arcTargets: ['01Z1', '01Z2'],
      switchesToOpen: ['TR1_R', 'TR2_R'],
      badgeKeys: ['01Z1', '01Z2']
    };
  }

  const swId = mapRelayIdToSwitchId(nextRaw);
  return {
    isBusBackup: false,
    relayId: RELAYS_DATA[nextRaw] ? nextRaw : null,
    displayName: nextRaw,
    arcTargetId: swId,
    arcTargets: [swId],
    switchesToOpen: [swId],
    badgeKeys: [swId]
  };
}

function getExpanded50BFSraPlan(segKey, actingSwitchId, backup, customEq = null) {
  const seg = SEGMENTS_DATA[segKey];
  if (!seg) return { isolateSwitches: [], closeTieSwitches: [], restoredSources: [] };

  const eqMap = {};
  (customEq || equipmentState).forEach((e) => { eqMap[e.id] = e.state; });
  transformerState.forEach((tr) => {
    eqMap[`${tr.id}_L`] = tr.leftSwitchState;
    eqMap[`${tr.id}_R`] = tr.rightSwitchState;
  });

  if (backup && Array.isArray(backup.switchesToOpen)) {
    backup.switchesToOpen.forEach((sw) => { eqMap[sw] = 'open'; });
  }
  // A chave com falha mecânica permanece fechada
  if (actingSwitchId) {
    eqMap[actingSwitchId] = 'closed';
  }

  const isolateSwitches = [];
  const pushIsol = (sw) => {
    if (!sw || sw === actingSwitchId) return;
    if (backup && Array.isArray(backup.switchesToOpen) && backup.switchesToOpen.includes(sw)) return;
    if (eqMap[sw] !== 'open') {
      eqMap[sw] = 'open';
      if (!isolateSwitches.includes(sw)) isolateSwitches.push(sw);
    }
  };

  (seg.isolateSwitches || []).forEach(pushIsol);
  if (backup && backup.isBusBackup) {
    ['21I7', '21I6', '21I5', '21I4'].forEach(pushIsol);
  }

  const aqzEnergized =
    (eqMap['TR1_L'] === 'closed' && eqMap['TR1_R'] === 'closed') ||
    (eqMap['TR2_L'] === 'closed' && eqMap['TR2_R'] === 'closed');

  const buildComponents = () => {
    const adj = {};
    const addEdge = (u, v) => {
      if (!adj[u]) adj[u] = [];
      if (!adj[v]) adj[v] = [];
      adj[u].push(v);
      adj[v].push(u);
    };
    addEdge('T7', 'T10');
    addEdge('T10', 'T11');
    SWITCH_GRAPH_EDGES.forEach((edge) => {
      if (eqMap[edge.sw] === 'closed') {
        addEdge(edge.a, edge.b);
      }
    });

    const fedBy = {};
    const q = [];
    if (aqzEnergized) { fedBy['SRC_AQZ'] = 'AQZ'; q.push('SRC_AQZ'); }
    fedBy['SRC_ESB'] = 'ESB'; q.push('SRC_ESB');
    fedBy['SRC_AGF'] = 'AGF'; q.push('SRC_AGF');
    while (q.length > 0) {
      const curr = q.shift();
      (adj[curr] || []).forEach((nxt) => {
        if (!fedBy[nxt]) {
          fedBy[nxt] = fedBy[curr];
          q.push(nxt);
        }
      });
    }

    const comp = {};
    let cid = 0;
    const allNodes = ['SRC_AQZ', 'SRC_ESB', 'SRC_AGF', ...Object.keys(SEGMENTS_DATA)];
    allNodes.forEach((start) => {
      if (comp[start]) return;
      cid++;
      const cq = [start];
      comp[start] = cid;
      while (cq.length > 0) {
        const u = cq.shift();
        (adj[u] || []).forEach((v) => {
          if (!comp[v]) {
            comp[v] = cid;
            cq.push(v);
          }
        });
      }
    });
    return { fedBy, comp };
  };

  const closeTieSwitches = [];
  const restoredSources = [];
  ['RL1', 'RL2', 'RL3', 'RL4'].forEach((tieId) => {
    if (eqMap[tieId] !== 'open') return;
    const edge = SWITCH_GRAPH_EDGES.find((e) => e.sw === tieId);
    if (!edge) return;
    const { fedBy, comp } = buildComponents();
    const cA = comp[edge.a];
    const cB = comp[edge.b];
    const cFault = comp[segKey];
    if (!cA || !cB || cA === cB) return;
    if (cA === cFault || cB === cFault) return;
    const srcA = fedBy[edge.a] || null;
    const srcB = fedBy[edge.b] || null;
    if ((srcA && !srcB) || (!srcA && srcB)) {
      eqMap[tieId] = 'closed';
      closeTieSwitches.push(tieId);
      const srcName = srcA || srcB;
      if (!restoredSources.includes(srcName)) restoredSources.push(srcName);
    }
  });

  return {
    isolateSwitches,
    closeTieSwitches,
    restoredSources
  };
}

