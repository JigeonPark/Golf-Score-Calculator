"use client";

import React from "react";
import { Player, Round } from "../types";
import { TOTAL_PAR, calcHandicapIndex, getRounds, getStorageKey } from "../utils";

interface HistoryTabProps {
  players: Player[];
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>;
  histTab: number;
  setHistTab: (v: number) => void;
  syncFromCloud: () => void;
  cloudPush: (name: string, r: Round[]) => void;
}

export default function HistoryTab({
  players,
  setPlayers,
  histTab,
  setHistTab,
  syncFromCloud,
  cloudPush,
}: HistoryTabProps) {
  const validHistTab = histTab >= players.length ? 0 : histTab;
  if (players.length === 0) return null;

  const p = players[validHistTab];
  const rounds = getRounds(p.name);
  const hcp = calcHandicapIndex(rounds.map((r) => r.diff));

  const handleDeleteRound = (realIdx: number) => {
    if (!confirm("삭제할까요?")) return;
    const newRounds = [...rounds];
    newRounds.splice(realIdx, 1);
    localStorage.setItem(getStorageKey("golf_rounds_" + p.name), JSON.stringify(newRounds));
    cloudPush(p.name, newRounds);
    setPlayers([...players]);
  };

  return (
    <div>
      <div className="whs-info" style={{ marginBottom: "12px" }}>
        <strong>WHS 핸디캡 (호주 공식)</strong>
        <br />
        ① Differential = (그로스 − 코스레이팅) × 113 ÷ 슬로프레이팅
        <br />② 최근 20라운드 중 최저값 N개 평균 × 0.96 = 핸디캡 인덱스
      </div>
      <button
        onClick={syncFromCloud}
        style={{
          width: "100%",
          padding: "11px",
          background: "var(--g)",
          border: "1.5px solid var(--g)",
          color: "#fff",
          borderRadius: "10px",
          fontWeight: 700,
          marginBottom: "12px",
          cursor: "pointer",
        }}
      >
        ☁ 동기화
      </button>

      <div className="hist-player-tabs">
        {players.map((pl, i) => (
          <button
            key={i}
            className={`hist-tab ${i === validHistTab ? "active" : ""}`}
            onClick={() => setHistTab(i)}
          >
            {pl.name}
          </button>
        ))}
      </div>

      {rounds.length === 0 ? (
        <div className="no-hist">아직 저장된 라운드가 없습니다.</div>
      ) : (
        <div>
          <div className="hcp-box">
            <div>
              <div className="hcp-name">{p.name}</div>
              <div className="hcp-sub">
                {rounds.filter((r) => !r.isInitial).length}라운드 기록 (초기값 포함 {rounds.length}
                개)
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "var(--g2)" }}>현재 핸디캡 인덱스</div>
              <div className="hcp-val">{hcp !== null ? hcp.toFixed(1) : p.hcp.toFixed(1)}</div>
            </div>
          </div>
          {rounds
            .slice()
            .reverse()
            .map((r, idx) => {
              const realIdx = rounds.length - 1 - idx;
              if (r.isInitial) {
                return (
                  <div key={idx} className="hist-card" style={{ opacity: 0.6 }}>
                    <div className="hist-top">
                      <div>
                        <div className="hist-date">
                          {r.date} <span className="init-badge">초기값</span>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="hist-diff">Diff: {r.diff.toFixed(2)}</div>
                        <button className="del-round" onClick={() => handleDeleteRound(realIdx)}>
                          삭제
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const vp = (r.gross || 0) - TOTAL_PAR;
              return (
                <div key={idx} className="hist-card">
                  <div className="hist-top">
                    <div>
                      <div className="hist-date">
                        {r.date} · CR{r.courseRating}/SR{r.slopeRating}
                      </div>
                      <div className="hist-gross">{r.gross}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className={`hist-vp ${vp > 0 ? "pos" : vp < 0 ? "neg" : ""}`}>
                        {vp > 0 ? "+" + vp : vp === 0 ? "E" : vp}
                      </div>
                      <div className="hist-diff">Diff: {r.diff.toFixed(2)}</div>
                      <button className="del-round" onClick={() => handleDeleteRound(realIdx)}>
                        삭제
                      </button>
                    </div>
                  </div>
                  {r.scores && (
                    <div style={{ fontSize: "11px", color: "var(--text3)", lineHeight: 1.8 }}>
                      전반: {r.scores.slice(0, 9).join(" · ")}
                      <br />
                      후반: {r.scores.slice(9).join(" · ")}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
