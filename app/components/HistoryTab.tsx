"use client";

import React from "react";
import { Player, Round } from "../types";
import { calcHandicapIndex, getRounds, getStorageKey } from "../utils";
import { DEFAULT_PARS } from "../courses";
import { dict, Lang } from "../i18n";

interface HistoryTabProps {
  players: Player[];
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>;
  histTab: number;
  setHistTab: (v: number) => void;
  syncFromCloud: () => void;
  cloudPush: (name: string, r: Round[]) => void;
  pars?: number[];
  lang: Lang;
}

export default function HistoryTab({
  players,
  setPlayers,
  histTab,
  setHistTab,
  syncFromCloud,
  cloudPush,
  pars = DEFAULT_PARS,
  lang,
}: HistoryTabProps) {
  const t = dict[lang];
  const totalPar = pars.reduce((a, b) => a + b, 0);

  const validHistTab = histTab >= players.length ? 0 : histTab;
  if (players.length === 0) return null;

  const p = players[validHistTab];
  const rounds = getRounds(p.name);
  const hcp = calcHandicapIndex(rounds.map((r) => r.diff));
  const actualRoundCount = rounds.filter((r) => !r.isInitial).length;

  const handleDeleteRound = (realIdx: number) => {
    const confirmMsg = lang === "ko" ? "삭제할까요?" : "Delete this round record?";
    if (!confirm(confirmMsg)) return;
    const newRounds = [...rounds];
    newRounds.splice(realIdx, 1);
    localStorage.setItem(getStorageKey("golf_rounds_" + p.name), JSON.stringify(newRounds));
    cloudPush(p.name, newRounds);
    setPlayers([...players]);
  };

  return (
    <div>
      <div className="whs-info" style={{ marginBottom: "12px" }}>
        <strong>{t.whsTitle}</strong>
        <br />
        {t.whsLine1}
        <br />
        {t.whsLine2}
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
        {t.syncBtn}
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
        <div className="no-hist">{t.noHistory}</div>
      ) : (
        <div>
          <div className="hcp-box">
            <div>
              <div className="hcp-name">{p.name}</div>
              <div className="hcp-sub">
                {lang === "ko"
                  ? `${actualRoundCount}라운드 기록 (초기값 포함 ${rounds.length}개)`
                  : `${actualRoundCount} round(s) (${rounds.length} including initial)`}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "var(--g2)" }}>{t.curHcpIdx}</div>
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
                          {r.date} <span className="init-badge">{t.initBadge}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="hist-diff">Diff: {r.diff.toFixed(2)}</div>
                        <button className="del-round" onClick={() => handleDeleteRound(realIdx)}>
                          {t.delete}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const vp = (r.gross || 0) - totalPar;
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
                        {t.delete}
                      </button>
                    </div>
                  </div>
                  {r.scores && (
                    <div style={{ fontSize: "11px", color: "var(--text3)", lineHeight: 1.8 }}>
                      {t.frontShort}: {r.scores.slice(0, 9).join(" · ")}
                      <br />
                      {t.backShort}: {r.scores.slice(9).join(" · ")}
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
