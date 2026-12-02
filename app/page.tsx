"use client";

import React, { useState, useEffect } from "react";
import { Player, Round, BetResult } from "./types";
import {
  COLORS,
  calcDifferential,
  calcHandicapIndex,
  getRounds,
  getScoreClass,
  getStorageKey,
} from "./utils";

import ScoreTab from "./components/ScoreTab";
import HistoryTab from "./components/HistoryTab";
import BetTab from "./components/BetTab";
import PlayerTab from "./components/PlayerTab";

const FIREBASE_URL = process.env.NEXT_PUBLIC_FIREBASE_URL || "";
const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true" || !FIREBASE_URL;

const DEMO_PLAYERS: Player[] = [
  { name: "Alex", hcp: 14.2, color: "#0000FF", active: true },
  { name: "Sam", hcp: 21.5, color: "#008000", active: true },
  { name: "Chris", hcp: 8.4, color: "#ff0000", active: false },
];

const createDemoRounds = (player: Player, index: number): Round[] => {
  const today = new Date().toISOString().split("T")[0];
  return [
    {
      date: today,
      gross: 84 + index * 5,
      diff: parseFloat((player.hcp / 0.96).toFixed(2)),
      courseRating: 69.5,
      slopeRating: 117,
      scores: [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4],
      isInitial: false,
    },
  ];
};

export default function RegencyGolfApp() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("score");

  const [players, setPlayers] = useState<Player[]>([]);
  const [scores, setScores] = useState<string[][]>([]);

  const [courseRating, setCourseRating] = useState(69.5);
  const [slopeRating, setSlopeRating] = useState(117);

  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const [newName, setNewName] = useState("");
  const [newHcp, setNewHcp] = useState("");

  const [histTab, setHistTab] = useState(0);
  const [betA, setBetA] = useState(0);
  const [betB, setBetB] = useState(1);
  const [betResult, setBetResult] = useState<BetResult | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2800);
  };

  const initDemoEnvironment = (forceReset = false) => {
    if (forceReset) {
      const existingRaw = localStorage.getItem(getStorageKey("golf_players_v5"));
      if (existingRaw) {
        try {
          const existingPlayers: Player[] = JSON.parse(existingRaw);
          existingPlayers.forEach((p) => {
            localStorage.removeItem(getStorageKey("golf_rounds_" + p.name));
          });
        } catch (e) {}
      }
      DEMO_PLAYERS.forEach((p) => {
        localStorage.removeItem(getStorageKey("golf_rounds_" + p.name));
      });
      localStorage.removeItem(getStorageKey("golf_players_v5"));
      localStorage.removeItem(getStorageKey("golf_score_v5"));
    }

    const savedP = localStorage.getItem(getStorageKey("golf_players_v5"));
    const savedS = localStorage.getItem(getStorageKey("golf_score_v5"));

    const loadedPlayers: Player[] = savedP
      ? JSON.parse(savedP)
      : DEMO_PLAYERS.map((p) => ({ ...p }));
    loadedPlayers.forEach((p, idx) => {
      const roundKey = getStorageKey("golf_rounds_" + p.name);
      if (!localStorage.getItem(roundKey)) {
        localStorage.setItem(roundKey, JSON.stringify(createDemoRounds(p, idx)));
      }
    });

    const loadedScores: string[][] = savedS
      ? JSON.parse(savedS)
      : loadedPlayers.map(() => Array(18).fill(""));

    while (loadedScores.length < loadedPlayers.length) {
      loadedScores.push(Array(18).fill(""));
    }

    localStorage.setItem(getStorageKey("golf_players_v5"), JSON.stringify(loadedPlayers));
    localStorage.setItem(getStorageKey("golf_score_v5"), JSON.stringify(loadedScores));

    setPlayers(loadedPlayers);
    setScores(loadedScores);
  };

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem(getStorageKey("golf_players_v5"), JSON.stringify(players));
    localStorage.setItem(getStorageKey("golf_score_v5"), JSON.stringify(scores));
  }, [players, scores, isLoaded]);

  useEffect(() => {
    const initApp = async () => {
      if (IS_DEMO) {
        initDemoEnvironment(false);
        setIsLoaded(true);
        return;
      }

      // 실사용 모드: 클라우드에서 최신 데이터를 먼저 불러옴
      await syncFromCloud();

      // 클라우드 연결 실패 시 로컬 데이터 예비 로드
      if (players.length === 0) {
        const p = localStorage.getItem(getStorageKey("golf_players_v5"));
        const s = localStorage.getItem(getStorageKey("golf_score_v5"));
        if (p) setPlayers(JSON.parse(p));
        if (s) setScores(JSON.parse(s));
      }

      setIsLoaded(true);
    };

    initApp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cloudPush = async (playerName: string, r: Round[]) => {
    if (IS_DEMO) return;
    const key = encodeURIComponent(playerName);
    try {
      await fetch(`${FIREBASE_URL}/rgc/${key}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(r),
      });
    } catch (e) {
      console.warn("cloudPush failed", e);
    }
  };

  const cloudPushPlayers = async (currentPlayers?: Player[]) => {
    if (IS_DEMO) return;
    try {
      const targetPlayers = currentPlayers || players;
      const payload = targetPlayers.map((p) => ({ name: p.name, hcp: p.hcp, color: p.color }));
      await fetch(`${FIREBASE_URL}/golf_score.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      console.warn("cloudPushPlayers failed", e);
    }
  };

  const syncFromCloud = async () => {
    if (IS_DEMO) {
      showToast("데모 모드: 로컬 샘플 데이터로 동작 중입니다");
      return;
    }

    showToast("☁ 클라우드 동기화 중…");
    try {
      const pr = await fetch(`${FIREBASE_URL}/golf_score.json`);
      const res = await fetch(`${FIREBASE_URL}/rgc.json`);

      if (!pr.ok || !res.ok) throw new Error("DB Load Failed");

      const cloudPlayers = await pr.json();
      const roundData = await res.json();

      let currentScores = [...scores];

      setPlayers((prevPlayers) => {
        let updatedPlayers = [...prevPlayers];

        if (Array.isArray(cloudPlayers)) {
          cloudPlayers.forEach((cp) => {
            const exists = updatedPlayers.find((p) => p.name === cp.name);
            if (!exists) {
              updatedPlayers.push({ name: cp.name, hcp: cp.hcp, color: cp.color, active: false });
            }
          });
        }

        while (currentScores.length < updatedPlayers.length) {
          currentScores.push(Array(18).fill(""));
        }

        updatedPlayers = updatedPlayers.map((p) => {
          const cloudRounds = roundData ? roundData[p.name] : null;
          if (cloudRounds) {
            localStorage.setItem(
              getStorageKey("golf_rounds_" + p.name),
              JSON.stringify(cloudRounds),
            );
            const newHcp = calcHandicapIndex(cloudRounds.map((r: Round) => r.diff));
            return newHcp !== null ? { ...p, hcp: newHcp } : p;
          }
          return p;
        });

        return updatedPlayers;
      });

      setScores(currentScores);
      showToast(`✓ 불러오기 완료!`);
    } catch (e) {
      console.error(e);
      showToast("⚠ 불러오기 실패 (네트워크 확인)");
    }
  };

  const handleResetDemo = () => {
    if (!confirm("데모 데이터를 초기 샘플 상태로 되돌릴까요?")) return;
    initDemoEnvironment(true);
    setHistTab(0);
    setBetA(0);
    setBetB(1);
    setBetResult(null);
    showToast("✓ 데모 샘플 데이터 초기화 완료");
  };

  const confirmAddPlayer = () => {
    if (!newName) {
      showToast("이름을 입력해주세요");
      return;
    }
    if (!newHcp || isNaN(Number(newHcp))) {
      showToast("핸디캡을 입력해주세요");
      return;
    }

    const newPlayer: Player = {
      name: newName.trim(),
      hcp: parseFloat(newHcp),
      color: COLORS[players.length % COLORS.length],
      active: true,
    };
    const newPlayers = [...players, newPlayer];

    const seedDiff = parseFloat((newPlayer.hcp / 0.96).toFixed(2));
    const today = new Date().toISOString().split("T")[0];
    const seeds: Round[] = Array(3)
      .fill(null)
      .map(() => ({
        date: today,
        gross: null,
        diff: seedDiff,
        courseRating: 69.5,
        slopeRating: 117,
        scores: null,
        isInitial: true,
      }));

    localStorage.setItem(getStorageKey("golf_rounds_" + newPlayer.name), JSON.stringify(seeds));
    setScores([...scores, Array(18).fill("")]);
    setPlayers(newPlayers);

    cloudPush(newPlayer.name, seeds);
    cloudPushPlayers(newPlayers);
    setPlayerModalOpen(false);
    setNewName("");
    setNewHcp("");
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

    localStorage.removeItem(getStorageKey("golf_rounds_" + name));
    setPlayers(newPlayers);
    setScores(newScores);

    await cloudPushPlayers(newPlayers);
    if (!IS_DEMO) {
      try {
        await fetch(`${FIREBASE_URL}/rgc/${encodeURIComponent(name)}.json`, { method: "DELETE" });
      } catch (e) {}
    }
    showToast(`${name} 삭제 및 저장 완료`);
  };

  const handleScoreChange = (pIdx: number, hole: number, val: string) => {
    const newScores = [...scores];
    newScores[pIdx] = [...newScores[pIdx]];
    newScores[pIdx][hole] = val;
    setScores(newScores);
  };

  const clearScores = () => {
    if (!confirm("스코어를 초기화할까요?")) return;
    setScores(players.map(() => Array(18).fill("")));
    showToast("초기화 완료");
  };

  const saveRound = () => {
    let saved = 0;
    const newPlayers = [...players];
    players.forEach((p, idx) => {
      if (!p.active) return;
      const sc = scores[idx] || [];
      const vals = sc.map((s) => parseInt(s));
      if (vals.length < 18 || vals.some(isNaN)) return;

      const gross = vals.reduce((a, b) => a + b, 0);
      const diff = parseFloat(calcDifferential(gross, courseRating, slopeRating).toFixed(2));
      let rounds = getRounds(p.name);

      rounds.push({
        date: new Date().toISOString().split("T")[0],
        gross,
        diff,
        courseRating,
        slopeRating,
        scores: [...vals],
        isInitial: false,
      });
      if (rounds.length > 20) rounds = rounds.slice(-20);
      localStorage.setItem(getStorageKey("golf_rounds_" + p.name), JSON.stringify(rounds));
      cloudPush(p.name, rounds);

      const newHcp = calcHandicapIndex(rounds.map((r) => r.diff));
      if (newHcp !== null) newPlayers[idx].hcp = newHcp;
      saved++;
    });

    if (saved === 0) {
      showToast("활성 선수 중 18홀 완료된 선수가 없습니다");
      return;
    }
    setPlayers(newPlayers);
    cloudPushPlayers(newPlayers);
    showToast(`✓ ${saved}명 저장 완료! 핸디캡 업데이트됨`);
  };

  if (!isLoaded)
    return <div style={{ padding: "20px", textAlign: "center" }}>데이터 로딩 중...</div>;

  return (
    <div style={{ height: "auto" }}>
      <div className="app-header">
        <div>
          <h1>
            {new Date().toLocaleDateString("ko-KR", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "short",
            })}
          </h1>
          {IS_DEMO && <div className="sub">Portfolio Demo Mode · Local Sample Data</div>}
        </div>
        {IS_DEMO ? (
          <button className="btn-sync" onClick={handleResetDemo}>
            ↻ 데모 초기화
          </button>
        ) : (
          <button className="btn-sync" onClick={syncFromCloud}>
            ☁ 수동 동기화
          </button>
        )}
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === "score" ? "active" : ""}`}
          onClick={() => setActiveTab("score")}
        >
          스코어
        </button>
        <button
          className={`tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          기록/핸디
        </button>
        <button
          className={`tab ${activeTab === "bet" ? "active" : ""}`}
          onClick={() => setActiveTab("bet")}
        >
          내기
        </button>
        <button
          className={`tab ${activeTab === "player" ? "active" : ""}`}
          onClick={() => setActiveTab("player")}
        >
          선수 관리
        </button>
      </div>

      <div className="page" style={{ display: activeTab === "score" ? "block" : "none" }}>
        <ScoreTab
          players={players}
          scores={scores}
          courseRating={courseRating}
          slopeRating={slopeRating}
          setCourseRating={setCourseRating}
          setSlopeRating={setSlopeRating}
          togglePlayer={togglePlayer}
          handleScoreChange={handleScoreChange}
          clearScores={clearScores}
          saveRound={saveRound}
          getScoreClass={getScoreClass}
        />
      </div>

      <div className="page" style={{ display: activeTab === "history" ? "block" : "none" }}>
        <HistoryTab
          players={players}
          setPlayers={setPlayers}
          histTab={histTab}
          setHistTab={setHistTab}
          syncFromCloud={syncFromCloud}
          cloudPush={cloudPush}
        />
      </div>

      <div className="page" style={{ display: activeTab === "bet" ? "block" : "none" }}>
        <BetTab
          players={players}
          betA={betA}
          betB={betB}
          setBetA={setBetA}
          setBetB={setBetB}
          betResult={betResult}
          setBetResult={setBetResult}
          showToast={showToast}
        />
      </div>

      <div className="page" style={{ display: activeTab === "player" ? "block" : "none" }}>
        <PlayerTab
          players={players}
          setPlayerModalOpen={setPlayerModalOpen}
          deletePlayer={deletePlayer}
          cloudPushPlayers={() => cloudPushPlayers(players)}
        />
      </div>

      {playerModalOpen && (
        <div
          className="modal-overlay"
          style={{ display: "flex" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPlayerModalOpen(false);
          }}
        >
          <div className="modal-box">
            <div className="modal-title">👤 선수 추가</div>
            <div className="modal-field">
              <label>이름</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="이름 입력"
                maxLength={6}
              />
            </div>
            <div className="modal-field">
              <label>현재 핸디캡 인덱스</label>
              <input
                type="number"
                value={newHcp}
                onChange={(e) => setNewHcp(e.target.value)}
                placeholder="예: 24.5"
                min="0"
                max="54"
                step="0.1"
                inputMode="decimal"
              />
            </div>
            <div className="modal-btns">
              <button className="btn-cancel" onClick={() => setPlayerModalOpen(false)}>
                취소
              </button>
              <button className="btn-ok" onClick={confirmAddPlayer}>
                추가하기
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast ${toastMsg ? "show" : ""}`}>{toastMsg}</div>
    </div>
  );
}
