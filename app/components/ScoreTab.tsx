"use client";

import React from 'react';

interface Player {
  name: string;
  hcp: number;
  color: string;
  active: boolean;
}

interface Props {
  players: Player[];
  scores: string[][];
  courseRating: number;
  slopeRating: number;
  setCourseRating: (v: number) => void;
  setSlopeRating: (v: number) => void;
  togglePlayer: (idx: number) => void;
  handleScoreChange: (pIdx: number, hole: number, val: string) => void;
  clearScores: () => void;
  saveRound: () => void;
  getScoreClass: (val: string, par: number) => string;
}

const PARS = [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4];
const TOTAL_PAR = 70;

export default function ScoreTab({
  players, scores, courseRating, slopeRating,
  setCourseRating, setSlopeRating, togglePlayer,
  handleScoreChange, clearScores, saveRound, getScoreClass
}: Props) {
  
  const renderTable = (startHole: number, label: string) => {
    const holes = Array.from({ length: 9 }, (_, i) => startHole + i);
    const subPar = holes.reduce((a, h) => a + PARS[h], 0);
    const activePlayers = players.map((p, i) => ({ ...p, originalIdx: i })).filter(p => p.active);

    return (
      <div className="score-wrap" style={{ marginBottom: startHole === 0 ? '10px' : '4px' }}>
        <table>
          <thead>
            <tr>
              <th className="th-label">홀</th>
              {holes.map(i => <th key={i} className="th-num">{i + 1}</th>)}
              <th className="th-sub">{label}<br /><span style={{ fontSize: '10px', fontWeight: 400 }}>파{subPar}</span></th>
            </tr>
            <tr>
              <td className="td-par-label">파</td>
              {holes.map(i => <td key={i} className="td-par">{PARS[i]}</td>)}
              <td className="td-par-sub">{subPar}</td>
            </tr>
          </thead>
          <tbody>
            {activePlayers.map((p) => {
              const pIdx = p.originalIdx;
              
              // 🔹 안전장치 1: scores 배열 자체가 없거나 pIdx 데이터가 유효한 배열이 아닐 경우 가드 치기
              let sc = scores && Array.isArray(scores[pIdx]) ? scores[pIdx] : Array(18).fill('');
              
              const vals = holes.map(h => {
                const num = parseInt(sc[h]);
                return isNaN(num) ? NaN : num;
              });
              const filled = vals.filter(v => !isNaN(v)).length;
              const total = vals.reduce((a, v) => isNaN(v) ? a : a + v, 0);
              const vp = total - subPar;

              return (
                <tr key={pIdx}>
                  <td className="td-label" style={{ borderLeft: `3px solid ${p.color}` }}>{p.name}</td>
                  {holes.map(hi => {
                    const val = sc[hi] || '';
                    const cls = getScoreClass(val, PARS[hi]);
                    return (
                      <td key={hi} className={`td-score ${cls}`}>
                        <input type="number" inputMode="numeric" value={val} min="1" max="15"
                          onChange={(e) => handleScoreChange(pIdx, hi, e.target.value)}
                          onFocus={(e) => e.target.select()} />
                      </td>
                    );
                  })}
                  <td className={`td-sub ${filled === 9 && vp > 0 ? 'over' : filled === 9 && vp < 0 ? 'under' : ''}`}>
                    {filled === 9 ? `${total}(${vp > 0 ? '+' + vp : vp === 0 ? 'E' : vp})` : filled > 0 ? `${total}…` : '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderSummary = () => {
    const activeRows = players.map((p, idx) => {
      if (!p.active) return null;
    
      let sc = scores && Array.isArray(scores[idx]) ? scores[idx] : Array(18).fill('');
      
      const vals = sc.map((s: string) => {
        const num = parseInt(s);
        return isNaN(num) ? NaN : num;
      });
      const filled = vals.filter(v => !isNaN(v)).length;
      const total = vals.reduce((a, v) => isNaN(v) ? a : a + v, 0);
      return { name: p.name, color: p.color, filled, total, vp: total - TOTAL_PAR };
    }).filter(Boolean);

    if (!activeRows.some((r: any) => r && r.filled === 18)) return null;

    return (
      <div id="summary-area">
        <div style={{fontSize: '11px', color: 'var(--text2)', fontWeight: 700, margin: '12px 0 6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>최종 결과</div>
        <div className="summary-bar" style={{ gridTemplateColumns: `repeat(${Math.min(activeRows.length, 4)}, 1fr)` }}>
          {activeRows.map((r: any, i) => (
            <div key={i} className="sum-card">
              <div className="sum-name" style={{ color: r.color }}>{r.name}</div>
              <div className={`sum-val ${r.filled < 18 ? '' : r.vp > 0 ? 'pos' : r.vp < 0 ? 'neg' : ''}`}>
                {r.filled < 18 ? '-' : r.vp > 0 ? '+' + r.vp : r.vp === 0 ? 'E' : r.vp}
              </div>
              <div className="sum-gross">그로스 {r.filled === 18 ? r.total : '-'}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="player-row" style={{ overflowX: 'auto', whiteSpace: 'nowrap', paddingBottom: '5px', display:"flex", alignItems:"center", justifyContent:"center" }}>
        {players.map((p, i) => (
          <div key={i} onClick={() => togglePlayer(i)} className={`player-tag ${!p.active ? 'inactive' : ''}`} style={{display: 'inline-flex', float: 'none', marginRight: '6px', width:"auto", cursor:"pointer" }}>
            <div className="dot" style={{ background: p.color }}></div>
            <span className="pname" style={{ fontWeight: p.active ? '700' : 'normal', padding: '0 4px' }}>{p.name}</span>
            <span className="hcp-lbl" style={{ marginRight: '4px' }}>H{p.hcp.toFixed(1)}</span>
            <button className="toggle-btn" style={{ marginRight: '0' }}>
              {p.active ? '✓' : '+'}
            </button>
          </div>
        ))}
      </div>

      <div className="rating-row">
        <div className="rating-field">
          <label>코스 레이팅 (Course Rating)</label>
          <input type="number" value={courseRating} onChange={e => setCourseRating(parseFloat(e.target.value) || 69.5)} step="0.1" inputMode="decimal" />
        </div>
        <div className="rating-field">
          <label>슬로프 레이팅 (Slope Rating)</label>
          <input type="number" value={slopeRating} onChange={e => setSlopeRating(parseInt(e.target.value) || 117)} step="1" inputMode="numeric" />
        </div>
      </div>

      <div className="half-label">전반 (1~9홀) · 파35</div>
      {renderTable(0, 'OUT')}
      
      <div className="half-label" style={{ marginTop: '10px' }}>후반 (10~18홀) · 파35</div>
      {renderTable(9, 'IN')}

      {renderSummary()}

      <div className="action-row">
        <button className="btn-clear" onClick={clearScores}>초기화</button>
        <button className="btn-save" onClick={saveRound}>핸디캡에 저장 ✓</button>
      </div>
    </div>
  );
}