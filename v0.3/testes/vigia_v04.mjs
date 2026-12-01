// Vigia por quadro (v0.4): registra o cenário parado na contagem/revelação, as reações dos siris, pose/avanço de golpe, onomatopeia, impacto ou expressão de reação antes da revelação, e o FPS da luta.
export const WATCH = `(() => {
  const c = window.__camarao, W = window.__v04 = { viol: [], ono: {}, faces: {}, forteFrames: {}, ringing: 0, talking: 0, tonto: 0, dts: [], last: 0, arena: { congelado: 0, andou_congelado: 0, crabs: {}, lastAt: null, lastPh: '' } };
  const REACT = /^(bravo|feliz|dor|convencido|nocaute)$/;
  (function w() {
    const G = c.G, tn = performance.now();
    if (G.mode && G.phase !== 'menu' && W.last && tn - W.last < 1000) W.dts.push(tn - W.last);
    W.last = tn;
    if (G.mode && ['intro', 'choose', 'count'].includes(G.phase) && !G.revealed) {
      c.F.forEach((f, i) => {
        // avanço de golpe só existe com lungeMax > 0; com lungeMax 0 o lunge só diminui (o camarão volta ao lugar depois da rodada anterior)
        if (!['idle', 'win', 'ko'].includes(f.pose) || f.lungeMax > 0) W.viol.push({ r: G.round, ph: G.phase, k: 'pose', i, pose: f.pose, lm: f.lungeMax });
        if (REACT.test(f.face) && G.phase !== 'intro') W.viol.push({ r: G.round, ph: G.phase, k: 'face', i, face: f.face });
      });
      c.FX.forEach(p => { if (/^(impacto|ono|bloqueio)$/.test(p.kind)) W.viol.push({ r: G.round, ph: G.phase, k: 'fx', kind: p.kind }); });
    }
    c.FX.forEach(p => { if (p.kind === 'ono') W.ono[p.key] = (W.ono[p.key] || 0) + 1; if (p.kind === 'tonto') W.tonto++; });
    c.F.forEach((f, i) => { W.faces[f.face] = (W.faces[f.face] || 0) + 1; if (f.pose === 'forte' && f.lastFrame !== undefined) { const id = c.SKIN[i].sh.id; (W.forteFrames[id] = W.forteFrames[id] || {})[f.lastFrame] = 1; } });
    // cenário: o relógio da arena não anda na contagem nem na revelação; reações dos siris
    if (c.ARENA) {
      const A = W.arena, fz = G.mode && ['count', 'resolve'].includes(G.phase);
      if (fz && A.lastAt !== null && ['count', 'resolve'].includes(A.lastPh)) { A.congelado++; if (c.ARENA.at > A.lastAt) A.andou_congelado++; }
      A.lastAt = c.ARENA.at; A.lastPh = G.mode ? G.phase : '';
      c.ARENA.crabs.forEach(k => { if (k.st !== 'ginga') A.crabs[k.st] = (A.crabs[k.st] || 0) + 1; });
    }
    // v0.5: sobreposição dos corpos (px lógicos), pela borda da frente medida em cada quadro desenhado
    if (G.mode && c.SKIN && c.F.every(f => f.lastFrame !== undefined) && !c.F.some(f => f.ko)) {
      const e = [0, 1].map(i => { const sh = c.SKIN[i].sh, q = sh.frames[c.F[i].lastFrame]; return { x: c.screenX(i), fr: q.front * c.CHAR_SCALE, side: c.screenX(i) < c.screenX(1 - i) ? 0 : 1 }; });
      const l = e.find(v => v.side === 0) || e[0], r = e.find(v => v.side === 1) || e[1];
      const ov = Math.round((l.x + l.fr) - (r.x - r.fr)), k = c.F.map(f => f.pose).join('-');
      W.overlap = W.overlap || {}; if (!(k in W.overlap) || ov > W.overlap[k]) W.overlap[k] = ov;
    }
    if (G.clockRinging) W.ringing++;
    if (c.RADIO.text && performance.now() - c.RADIO.at < c.RADIO.talkMs) W.talking++;
    requestAnimationFrame(w);
  })();
})()`;
