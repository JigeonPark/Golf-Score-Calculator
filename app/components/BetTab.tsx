"use client";

import React from 'react';
import { Player, BetResult } from '../types';
import { PARS, SI_ORDER } from '../utils';

interface BetTabProps {
  players: Player[];
  betA: number;
  betB: number;
  setBetA: (v: number) => void;
  setBetB: (v: number) => void;
  betResult: BetResult | null;
  setBetResult: (r: BetResult | null) => void;
  showToast: (msg: string) => void;
}

export default function BetTab({
  players, betA, betB, setBetA, setBetB, betResult, setBetResult, showToast
}: BetTabProps) {
  
  const handleCalculateBet = () => {
    if (betA === betB) {
      showToast('다른 선수를 선택해주세요');
      return;
    }
    const pa = players[betA], pb = players[betB];
    const diff = Math.round(Math.abs(pa.hcp - pb.hcp));
    const giver = pa.hcp > pb.hcp ? pb : pa;
    const receiver = pa.hcp > pb.hcp ? pa : pb;
    const strokes = SI_ORDER.slice(0, diff).map(h => ({ hole: h, par: PARS[h - 1] }));
    setBetResult({ pa, pb, diff, giver, receiver, strokes });
  };

  return (
    <div>
      <div className="section-card">
        <div className="section-title">내기 상대 선택</div>
        <div className="bet-select-row">
          <select value={betA} onChange={e => setBetA(parseInt(e.target.value))}>
            {players.map((p, i) => <option key={i} value={i}>{p.name} (H{p.hcp.toFixed(1)})</option>)}
          </select>
          <div className="vs-lbl">VS</div>
          <select value={betB} onChange={e => setBetB(parseInt(e.target.value))}>
            {players.map((p, i) => <option key={i} value={i}>{p.name} (H{p.hcp.toFixed(1)})</option>)}
          </select>
        </div>
        <button className="btn-calc" onClick={handleCalculateBet}>핸디 차이 계산 →</button>
      </div>

      {betResult && (
        <div className="bet-result-box">
          <div className="bet-players">
            <div>
              <div className="bet-p-name" style={{ color: betResult.pa.color }}>{betResult.pa.name}</div>
              <div className="bet-p-hcp">{betResult.pa.hcp.toFixed(1)}</div>
              <div className="bet-p-sub">핸디캡</div>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text2)', fontWeight: 700 }}>VS</div>
            <div>
              <div className="bet-p-name" style={{ color: betResult.pb.color }}>{betResult.pb.name}</div>
              <div className="bet-p-hcp">{betResult.pb.hcp.toFixed(1)}</div>
              <div className="bet-p-sub">핸디캡</div>
            </div>
          </div>
          <div className="bet-announce">
            <strong>{betResult.giver.name}</strong> 이 <strong>{betResult.receiver.name}</strong> 에게<br />
            <strong>{betResult.diff}타</strong> 줍니다
          </div>
          {betResult.strokes.length > 0 ? (
            <>
              <div style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '8px', fontWeight: 700 }}>스트로크 받는 홀 (핸디 순서)</div>
              <div className="stroke-holes">
                {betResult.strokes.map((s, i) => <div key={i} className="stroke-hole">{s.hole}H·P{s.par}</div>)}
              </div>
            </>
          ) : <div style={{ textAlign: 'center', color: 'var(--text2)', fontSize: '14px', padding: '8px' }}>두 선수 핸디캡이 동일합니다</div>}
        </div>
      )}
    </div>
  );
}