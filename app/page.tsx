"use client";

import React, { useState, useEffect } from "react";
import { Player, Round, BetResult } from "./types";
import { dict, Lang } from "./i18n";
import { COURSE_PRESETS, DEFAULT_PARS } from "./courses";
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

const getLocalDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const createDemoRounds = (player: Player, index: number): Round[] => {
  const today = getLocalDateString();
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

  const [lang, setLang] = useState<Lang>(IS_DEMO ? "en" : "ko");
  const t = dict[lang];

  const [players, setPlayers] = useState<Player[]>([]);
  const [scores, setScores] = useState<string[][]>([]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>("regency-park");
  const [pars, setPars] = useState<number[]>(DEFAULT_PARS);
  const [courseRating, setCourseRating] = useState(69.5);
  const [slopeRating, setSlopeRating] = useState(117);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const [newName, setNewName] = useState("");
  const [newHcp, setNewHcp] = useState("");

  const [histTab, setHistTab] = useState(0);
  const [betA, setBetA] = useState(0);
  const [betB, setBetB] = useState(1);
  const [betResult, setBetResult] = useState<BetResult | null>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem("golf_lang") as Lang | null;
    if (savedLang === "ko" || savedLang === "en") {
      setLang(savedLang);
    }

    const savedCourseId = localStorage.getItem(getStorageKey("golf_course_id"));
    if (savedCourseId) {
      const preset = COURSE_PRESETS.find((c) => c.id === savedCourseId);
      if (preset) {
        setSelectedCourseId(preset.id);
        setPars(preset.pars);
        if (preset.id !== "custom") {
          setCourseRating(preset.courseRating);
          setSlopeRating(preset.slopeRating);
        }
      }
    }
  }, []);

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    localStorage.setItem(getStorageKey("golf_course_id"), courseId);
    const preset = COURSE_PRESETS.find((c) => c.id === courseId);
    if (preset) {
      setPars(preset.pars);
      if (preset.id !== "custom") {
        setCourseRating(preset.courseRating);
        setSlopeRating(preset.slopeRating);
      }
    }
  };

  const toggleLang = () => {
    const next: Lang = lang === "ko" ? "en" : "ko";
    setLang(next);
    localStorage.setItem("golf_lang", next);
  };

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
    setHasUnsavedChanges(false);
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

      const localP = localStorage.getItem(getStorageKey("golf_players_v5"));
      const localS = localStorage.getItem(getStorageKey("golf_score_v5"));
      let parsedPlayers: Player[] = [];
      let parsedScores: string[][] = [];

      if (localP) {
        try {
          parsedPlayers = JSON.parse(localP);
          setPlayers(parsedPlayers);
        } catch (e) {}
      }
      if (localS) {
        try {
          parsedScores = JSON.parse(localS);
          setScores(parsedScores);
        } catch (e) {}
      }

      await syncFromCloud(parsedPlayers, parsedScores);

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

  const syncFromCloud = async (initialPlayers?: Player[], initialScores?: string[][]) => {
    if (IS_DEMO) {
      showToast(
        lang === "ko"
          ? "데모 모드: 로컬 샘플 데이터로 동작 중입니다"
          : "Demo mode: using local sample data",
      );
      return;
    }

    showToast(lang === "ko" ? "☁ 클라우드 동기화 중…" : "☁ Syncing with cloud…");
    try {
      const pr = await fetch(`${FIREBASE_URL}/golf_score.json`);
      const res = await fetch(`${FIREBASE_URL}/rgc.json`);

      if (!pr.ok || !res.ok) throw new Error("DB Load Failed");

      const cloudPlayers = await pr.json();
      const roundData = await res.json();

      const basePlayers = initialPlayers ?? players;
      let currentScores = [...(initialScores ?? scores)];

      let updatedPlayers = [...basePlayers];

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
          localStorage.setItem(getStorageKey("golf_rounds_" + p.name), JSON.stringify(cloudRounds));
          const newHcp = calcHandicapIndex(cloudRounds.map((r: Round) => r.diff));
          return newHcp !== null ? { ...p, hcp: newHcp } : p;
        }
        return p;
      });

      setPlayers(updatedPlayers);
      setScores(currentScores);
      showToast(lang === "ko" ? "✓ 불러오기 완료!" : "✓ Sync complete!");
    } catch (e) {
      console.error(e);
      showToast(
        lang === "ko" ? "⚠ 불러오기 실패 (네트워크 확인)" : "⚠ Sync failed (check network)",
      );
    }
  };

  const handleResetDemo = () => {
    const confirmMsg =
      lang === "ko"
        ? "데모 데이터를 초기 샘플 상태로 되돌릴까요?"
        : "Reset demo data back to initial sample data?";
    if (!confirm(confirmMsg)) return;
    initDemoEnvironment(true);
    setHistTab(0);
    setBetA(0);
    setBetB(1);
    setBetResult(null);
    showToast(lang === "ko" ? "✓ 데모 샘플 데이터 초기화 완료" : "✓ Demo sample data reset");
  };

  const confirmAddPlayer = () => {
    if (!newName) {
      showToast(lang === "ko" ? "이름을 입력해주세요" : "Please enter a name");
      return;
    }
    if (!newHcp || isNaN(Number(newHcp))) {
      showToast(lang === "ko" ? "핸디캡을 입력해주세요" : "Please enter a handicap");
      return;
    }

    const newPlayer: Player = {
      name: newName.trim(),
      hcp: parseFloat(newHcp),
      color: COLORS[players.length % COLORS.length],
      active: players.filter((p) => p.active).length < 4,
    };
    const newPlayers = [...players, newPlayer];

    const seedDiff = parseFloat((newPlayer.hcp / 0.96).toFixed(2));
    const today = getLocalDateString();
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
    showToast(
      lang === "ko" ? `${newPlayer.name} 추가 및 저장 완료` : `${newPlayer.name} added and saved`,
    );
  };

  const togglePlayer = (index: number) => {
    const target = players[index];
    if (!target) return;

    if (!target.active) {
      const activeCount = players.filter((p) => p.active).length;
      if (activeCount >= 4) {
        showToast(t.maxPlayersMsg);
        return;
      }
    }

    const newPlayers = [...players];
    newPlayers[index] = { ...newPlayers[index], active: !newPlayers[index].active };
    setPlayers(newPlayers);
  };

  const sortPlayersAlphabetically = () => {
    const sortedPlayers = [...players].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
    const sortedScores = sortedPlayers.map((sp) => {
      const oldIdx = players.findIndex((p) => p === sp);
      return oldIdx >= 0 && scores[oldIdx] ? scores[oldIdx] : Array(18).fill("");
    });

    setPlayers(sortedPlayers);
    setScores(sortedScores);
    showToast(t.sortedMsg);
  };

  const deletePlayer = async (index: number) => {
    const name = players[index].name;
    const confirmMsg =
      lang === "ko"
        ? `${name} 선수를 삭제할까요?\n(라운드 기록도 함께 삭제됩니다)`
        : `Delete player ${name}?\n(All round history will also be deleted)`;
    if (!confirm(confirmMsg)) return;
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
    showToast(lang === "ko" ? `${name} 삭제 및 저장 완료` : `${name} deleted`);
  };

  const handleScoreChange = (pIdx: number, hole: number, val: string) => {
    const newScores = [...scores];
    newScores[pIdx] = [...(newScores[pIdx] || Array(18).fill(""))];
    newScores[pIdx][hole] = val;
    setScores(newScores);
    setHasUnsavedChanges(true);
    localStorage.setItem(getStorageKey("golf_score_v5"), JSON.stringify(newScores));
  };

  const clearScores = () => {
    if (!confirm(lang === "ko" ? "스코어를 초기화할까요?" : "Clear all scores?")) return;
    const cleared = players.map(() => Array(18).fill(""));
    setScores(cleared);
    setHasUnsavedChanges(false);
    localStorage.setItem(getStorageKey("golf_score_v5"), JSON.stringify(cleared));
    showToast(lang === "ko" ? "초기화 완료" : "Scores cleared");
  };

  const saveRound = async () => {
    let saved = 0;
    const newPlayers = [...players];
    const uploadPromises: Promise<void>[] = [];

    players.forEach((p, idx) => {
      if (!p.active) return;
      const sc = scores[idx] || [];
      const vals = sc.map((s) => parseInt(s));
      if (vals.length < 18 || vals.some(isNaN)) return;

      const gross = vals.reduce((a, b) => a + b, 0);
      const diff = parseFloat(calcDifferential(gross, courseRating, slopeRating).toFixed(2));
      let rounds = getRounds(p.name);

      rounds.push({
        date: getLocalDateString(),
        gross,
        diff,
        courseRating,
        slopeRating,
        scores: [...vals],
        isInitial: false,
      });
      if (rounds.length > 20) rounds = rounds.slice(-20);
      localStorage.setItem(getStorageKey("golf_rounds_" + p.name), JSON.stringify(rounds));
      uploadPromises.push(cloudPush(p.name, rounds));

      const newHcp = calcHandicapIndex(rounds.map((r) => r.diff));
      if (newHcp !== null) newPlayers[idx].hcp = newHcp;
      saved++;
    });

    if (saved === 0) {
      showToast(
        lang === "ko"
          ? "로컬에 임시 저장됨 · 18홀 모두 입력해야 클라우드에 업로드됩니다"
          : "Saved locally · Complete all 18 holes to upload to cloud",
      );
      return;
    }

    setPlayers(newPlayers);
    localStorage.setItem(getStorageKey("golf_players_v5"), JSON.stringify(newPlayers));

    await Promise.all([...uploadPromises, cloudPushPlayers(newPlayers)]);
    setHasUnsavedChanges(false);

    showToast(
      lang === "ko"
        ? `☁ ${saved}명 클라우드 저장 완료! 핸디캡 업데이트됨`
        : `☁ Uploaded ${saved} player(s) to cloud! Handicap updated`,
    );
  };

  if (!isLoaded) return <div style={{ padding: "20px", textAlign: "center" }}>{t.loading}</div>;

  return (
    <div style={{ height: "auto" }}>
      <div className="app-header">
        <div>
          <h1>
            {new Date().toLocaleDateString(lang === "ko" ? "ko-KR" : "en-AU", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "short",
            })}
          </h1>
          {IS_DEMO && <div className="sub">{t.demoSub}</div>}
        </div>
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          <button className="btn-sync" onClick={toggleLang}>
            {lang === "ko" ? "EN" : "한글"}
          </button>
          {IS_DEMO ? (
            <button className="btn-sync" onClick={handleResetDemo}>
              {t.demoReset}
            </button>
          ) : (
            <button className="btn-sync" onClick={() => syncFromCloud()}>
              {t.syncManual}
            </button>
          )}
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === "score" ? "active" : ""}`}
          onClick={() => setActiveTab("score")}
        >
          {t.tabScore}
        </button>
        <button
          className={`tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          {t.tabHistory}
        </button>
        <button
          className={`tab ${activeTab === "bet" ? "active" : ""}`}
          onClick={() => setActiveTab("bet")}
        >
          {t.tabBet}
        </button>
        <button
          className={`tab ${activeTab === "player" ? "active" : ""}`}
          onClick={() => setActiveTab("player")}
        >
          {t.tabPlayer}
        </button>
      </div>

      <div className="page" style={{ display: activeTab === "score" ? "block" : "none" }}>
        <ScoreTab
          players={players}
          scores={scores}
          pars={pars}
          selectedCourseId={selectedCourseId}
          onSelectCourse={handleSelectCourse}
          courseRating={courseRating}
          slopeRating={slopeRating}
          setCourseRating={setCourseRating}
          setSlopeRating={setSlopeRating}
          togglePlayer={togglePlayer}
          onSortPlayers={sortPlayersAlphabetically}
          handleScoreChange={handleScoreChange}
          clearScores={clearScores}
          saveRound={saveRound}
          getScoreClass={getScoreClass}
          hasUnsavedChanges={hasUnsavedChanges}
          lang={lang}
        />
      </div>

      <div className="page" style={{ display: activeTab === "history" ? "block" : "none" }}>
        <HistoryTab
          players={players}
          setPlayers={setPlayers}
          histTab={histTab}
          setHistTab={setHistTab}
          syncFromCloud={() => syncFromCloud()}
          cloudPush={cloudPush}
          pars={pars}
          lang={lang}
        />
      </div>

      <div className="page" style={{ display: activeTab === "bet" ? "block" : "none" }}>
        <BetTab
          players={players}
          scores={scores}
          pars={pars}
          betA={betA}
          betB={betB}
          setBetA={setBetA}
          setBetB={setBetB}
          betResult={betResult}
          setBetResult={setBetResult}
          showToast={showToast}
          lang={lang}
        />
      </div>

      <div className="page" style={{ display: activeTab === "player" ? "block" : "none" }}>
        <PlayerTab
          players={players}
          setPlayerModalOpen={setPlayerModalOpen}
          deletePlayer={deletePlayer}
          cloudPushPlayers={() => cloudPushPlayers(players)}
          lang={lang}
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
            <div className="modal-title">{t.modalAddPlayer}</div>
            <div className="modal-field">
              <label>{t.name}</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t.namePlaceholder}
                maxLength={6}
              />
            </div>
            <div className="modal-field">
              <label>{t.curHcpIdx}</label>
              <input
                type="number"
                value={newHcp}
                onChange={(e) => setNewHcp(e.target.value)}
                placeholder={t.hcpPlaceholder}
                min="0"
                max="54"
                step="0.1"
                inputMode="decimal"
              />
            </div>
            <div className="modal-btns">
              <button className="btn-cancel" onClick={() => setPlayerModalOpen(false)}>
                {t.cancel}
              </button>
              <button className="btn-ok" onClick={confirmAddPlayer}>
                {t.add}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast ${toastMsg ? "show" : ""}`}>{toastMsg}</div>
    </div>
  );
}
