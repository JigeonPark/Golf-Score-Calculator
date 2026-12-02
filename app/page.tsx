"use client";

import React, { useState, useEffect } from 'react';
import { Player, Round, BetResult } from './types';
import { 
  COLORS, DEFAULT_PLAYERS, calcDifferential, calcHandicapIndex, getRounds, getScoreClass 
} from './utils';

import ScoreTab from './components/ScoreTab';
import HistoryTab from './components/HistoryTab';
import BetTab from './components/BetTab';
import PlayerTab from './components/PlayerTab';

const FIREBASE_URL = "https://ji-sgolfscorecalculator-default-rtdb.asia-southeast1.firebasedatabase.app";

export default function RegencyGolfApp() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState('score');
  
  const [players, setPlayers] = useState<Player[]>([]);
  const [scores, setScores] = useState<string[][]>([]);
  
  const [courseRating, setCourseRating] = useState(69.5);
  const [slopeRating, setSlopeRating] = useState(117);
  
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  
  const [newName, setNewName] = useState('');
  const [newHcp, setNewHcp] = useState('');

  const [histTab, setHistTab] = useState(0);
  const [betA, setBetA] = useState(0);
  const [betB, setBetB] = useState(1);
  const [betResult, setBetResult] = useState<BetResult | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  // // 1. 로컬 데이터 로드
  // useEffect(() => {
  //   try {
  //     const p = localStorage.getItem('golf_players_v5');
  //     const s = localStorage.getItem('golf_score_v5');
      
  //     let loadedPlayers: Player[] = p && JSON.parse(p);
  //     let loadedScores: string[][] = s ? JSON.parse(s) : loadedPlayers.map(() => Array(18).fill(''));

  //     while (loadedScores.length < loadedPlayers.length) {
  //       loadedScores.push(Array(18).fill(''));
  //     }
  //     setPlayers(loadedPlayers);
  //     setScores(loadedScores);
  //   } catch(e) { console.error(e); }
  //   setIsLoaded(true);
  // }, []);

  // // 2. 자동 클라우드 동기화
  // useEffect(() => {
  //   if (isLoaded) {
  //     syncFromCloud();
  //   }
  // // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [isLoaded]);

  // // 3. 로컬 자동 저장
  // useEffect(() => {
  //   if (isLoaded) {
  //     localStorage.setItem('golf_players_v5', JSON.stringify(players));
  //     localStorage.setItem('golf_score_v5', JSON.stringify(scores));
  //   }
  // }, [players, scores, isLoaded]);

  // page.tsx의 초기 로드 useEffect를 이렇게 변경
  useEffect(() => {
    const initApp = async () => {
      // 1. 클라우드에서 최신 데이터를 먼저 불러옴
      await syncFromCloud(); 
      
      // 2. 만약 클라우드 연결이 실패했을 때만(오프라인 등) 로컬 데이터를 예비로 로드
      if (players.length === 0) {
        const p = localStorage.getItem('golf_players_v5');
        const s = localStorage.getItem('golf_score_v5');
        if (p) setPlayers(JSON.parse(p));
        if (s) setScores(JSON.parse(s));
      }
      
      setIsLoaded(true);
    };
    
    initApp();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 마운트 시 딱 한 번만 실행


  const cloudPush = async (playerName: string, r: Round[]) => {
    const key = encodeURIComponent(playerName);
    try {
      await fetch(`${FIREBASE_URL}/rgc/${key}.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r)
      });
    } catch(e) { console.warn('cloudPush failed', e); }
  };

  const cloudPushPlayers = async (currentPlayers?: Player[]) => {
    try {
      const targetPlayers = currentPlayers || players;
      const payload = targetPlayers.map(p => ({ name: p.name, hcp: p.hcp, color: p.color }));
      await fetch(`${FIREBASE_URL}/golf_score.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
    } catch(e) { console.warn('cloudPushPlayers failed', e); }
  };

  const syncFromCloud = async () => {
    showToast('☁ 클라우드 동기화 중…');
    try {
      const pr = await fetch(`${FIREBASE_URL}/golf_score.json`);
      const res = await fetch(`${FIREBASE_URL}/rgc.json`);
      
      if (!pr.ok || !res.ok) throw new Error('DB Load Failed');
      
      const cloudPlayers = await pr.json();
      const roundData = await res.json();
      
      // 1. 기존 스코어 배열 깊은 복사
      let currentScores = [...scores];
      
      setPlayers((prevPlayers) => {
        let updatedPlayers = [...prevPlayers];
        
        if (Array.isArray(cloudPlayers)) {
          cloudPlayers.forEach(cp => {
            const exists = updatedPlayers.find((p) => p.name === cp.name);
            if (!exists) {
              // 선수가 추가될 때
              updatedPlayers.push({ name: cp.name, hcp: cp.hcp, color: cp.color, active: false });
            }
          });
        }

        // 2. 선수 수가 늘어난 만큼 스코어 배열도 즉시 안전하게 미리 채워 넣음 (길이 동기화)
        while (currentScores.length < updatedPlayers.length) {
          currentScores.push(Array(18).fill(''));
        }

        // 핸디캡 업데이트
        updatedPlayers = updatedPlayers.map((p) => {
          const cloudRounds = roundData ? roundData[p.name] : null;
          if (cloudRounds) {
            localStorage.setItem('golf_rounds_' + p.name, JSON.stringify(cloudRounds));
            const newHcp = calcHandicapIndex(cloudRounds.map((r: Round) => r.diff));
            return newHcp !== null ? { ...p, hcp: newHcp } : p;
          }
          return p;
        });
        
        return updatedPlayers;
      });

      // 3. 스코어 상태를 안전하게 별도 반영
      setScores(currentScores);
      showToast(`✓ 불러오기 완료!`);
    } catch(e) { 
      console.error(e);
      showToast('⚠ 불러오기 실패 (네트워크 확인)'); 
    }
  };

  const confirmAddPlayer = () => {
    if (!newName) { showToast('이름을 입력해주세요'); return; }
    if (!newHcp || isNaN(Number(newHcp))) { showToast('핸디캡을 입력해주세요'); return; }

    const newPlayer: Player = { name: newName.trim(), hcp: parseFloat(newHcp), color: COLORS[players.length % COLORS.length], active: true };
    const newPlayers = [...players, newPlayer];
    
    const seedDiff = parseFloat((newPlayer.hcp / 0.96).toFixed(2));
    const today = new Date().toISOString().split('T')[0];
    const seeds: Round[] = Array(3).fill(null).map(() => ({
      date: today, gross: null, diff: seedDiff, courseRating: 69.5, slopeRating: 117, scores: null, isInitial: true
    }));
    
    localStorage.setItem('golf_rounds_' + newPlayer.name, JSON.stringify(seeds));
    setScores([...scores, Array(18).fill('')]);
    setPlayers(newPlayers);
    
    cloudPush(newPlayer.name, seeds); 
    cloudPushPlayers(newPlayers);
    setPlayerModalOpen(false); setNewName(''); setNewHcp('');
    showToast(`${newPlayer.name} 추가 및 저장 완료`);
  };

  const togglePlayer = (index: number) => {
    const newPlayers = [...players];
    newPlayers[index].active = !newPlayers[index].active;
    setPlayers(newPlayers);
  };

  const deletePlayer = async (index: number) => {
    const name = players[index].name;
    if (!confirm(`${name} 선수를 삭제할까요?\n(라운드 기록도 함께 삭제됩니다)`)) return;
    const newPlayers = players.filter((_, i) => i !== index);
    const newScores = scores.filter((_, i) => i !== index);
    
    localStorage.removeItem('golf_rounds_' + name);
    setPlayers(newPlayers); 
    setScores(newScores); 
    
    await cloudPushPlayers(newPlayers);
    try {
      await fetch(`${FIREBASE_URL}/rgc/${encodeURIComponent(name)}.json`, { method: 'DELETE' });
    } catch(e) {}
    showToast(`${name} 삭제 및 저장 완료`);
  };

  const handleScoreChange = (pIdx: number, hole: number, val: string) => {
    const newScores = [...scores];
    newScores[pIdx] = [...newScores[pIdx]];
    newScores[pIdx][hole] = val;
    setScores(newScores);
  };

  const clearScores = () => {
    if (!confirm('스코어를 초기화할까요?')) return;
    setScores(players.map(() => Array(18).fill('')));
    showToast('초기화 완료');
  };

  const saveRound = () => {
    let saved = 0; const newPlayers = [...players];
    players.forEach((p, idx) => {
      if (!p.active) return;
      const sc = scores[idx] || []; const vals = sc.map((s) => parseInt(s));
      if (vals.length < 18 || vals.some(isNaN)) return;
      
      const gross = vals.reduce((a, b) => a + b, 0);
      const diff = parseFloat(calcDifferential(gross, courseRating, slopeRating).toFixed(2));
      let rounds = getRounds(p.name);
      
      rounds.push({
        date: new Date().toISOString().split('T')[0], gross, diff, courseRating, slopeRating, scores: [...vals], isInitial: false
      });
      if (rounds.length > 20) rounds = rounds.slice(-20);
      localStorage.setItem('golf_rounds_' + p.name, JSON.stringify(rounds));
      cloudPush(p.name, rounds);
      
      const newHcp = calcHandicapIndex(rounds.map((r) => r.diff));
      if (newHcp !== null) newPlayers[idx].hcp = newHcp;
      saved++;
    });

    if (saved === 0) { showToast('활성 선수 중 18홀 완료된 선수가 없습니다'); return; }
    setPlayers(newPlayers);
    cloudPushPlayers(newPlayers);
    showToast(`✓ ${saved}명 저장 완료! 핸디캡 업데이트됨`);
  };

  if (!isLoaded) return <div style={{ padding: '20px', textAlign: 'center' }}>데이터 로딩 중...</div>;

  return (
    <div style={{height: "auto"}}>
      <div className="app-header">
        <div>
          {/* <h1>⛳ Golf Score</h1> */}
          <h1>{new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })}</h1>
          {/* <div className="sub">{new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })}</div> */}
        </div>
        <button className="btn-sync" onClick={syncFromCloud}>☁ 수동 동기화</button>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'score' ? 'active' : ''}`} onClick={() => setActiveTab('score')}>스코어</button>
        <button className={`tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>기록/핸디</button>
        <button className={`tab ${activeTab === 'bet' ? 'active' : ''}`} onClick={() => setActiveTab('bet')}>내기</button>
        <button className={`tab ${activeTab === 'player' ? 'active' : ''}`} onClick={() => setActiveTab('player')}>선수 관리</button>
      </div>

      <div className="page" style={{ display: activeTab === 'score' ? 'block' : 'none' }}>
        <ScoreTab 
          players={players} scores={scores} courseRating={courseRating} slopeRating={slopeRating} 
          setCourseRating={setCourseRating} setSlopeRating={setSlopeRating} togglePlayer={togglePlayer} 
          handleScoreChange={handleScoreChange} clearScores={clearScores} saveRound={saveRound} getScoreClass={getScoreClass} 
        />
      </div>

      <div className="page" style={{ display: activeTab === 'history' ? 'block' : 'none' }}>
        <HistoryTab players={players} setPlayers={setPlayers} histTab={histTab} setHistTab={setHistTab} syncFromCloud={syncFromCloud} cloudPush={cloudPush} />
      </div>

      <div className="page" style={{ display: activeTab === 'bet' ? 'block' : 'none' }}>
        <BetTab players={players} betA={betA} betB={betB} setBetA={setBetA} setBetB={setBetB} betResult={betResult} setBetResult={setBetResult} showToast={showToast} />
      </div>

      <div className="page" style={{ display: activeTab === 'player' ? 'block' : 'none' }}>
        <PlayerTab players={players} setPlayerModalOpen={setPlayerModalOpen} deletePlayer={deletePlayer} cloudPushPlayers={() => cloudPushPlayers(players)}/>
      </div>

      {playerModalOpen && (
        <div className="modal-overlay" style={{ display: 'flex' }} onClick={(e) => { if (e.target === e.currentTarget) setPlayerModalOpen(false) }}>
          <div className="modal-box">
            <div className="modal-title">👤 선수 추가</div>
            <div className="modal-field">
              <label>이름</label>
              <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="이름 입력" maxLength={6} />
            </div>
            <div className="modal-field">
              <label>현재 핸디캡 인덱스</label>
              <input type="number" value={newHcp} onChange={e => setNewHcp(e.target.value)} placeholder="예: 24.5" min="0" max="54" step="0.1" inputMode="decimal" />
            </div>
            <div className="modal-btns">
              <button className="btn-cancel" onClick={() => setPlayerModalOpen(false)}>취소</button>
              <button className="btn-ok" onClick={confirmAddPlayer}>추가하기</button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast ${toastMsg ? 'show' : ''}`}>{toastMsg}</div>
    </div>
  );
}