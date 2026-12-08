"use client";

import React from "react";
import { COURSE_PRESETS } from "../courses";
import { dict, Lang } from "../i18n";

interface Player {
  name: string;
  hcp: number;
  color: string;
  active: boolean;
}

interface Props {
  players: Player[];
  scores: string[][];
  pars: number[];
  selectedCourseId: string;
  onSelectCourse: (courseId: string) => void;
  courseRating: number;
  slopeRating: number;
  setCourseRating: (v: number) => void;
  setSlopeRating: (v: number) => void;
  togglePlayer: (idx: number) => void;
  onSortPlayers: () => void;
  handleScoreChange: (pIdx: number, hole: number, val: string) => void;
  clearScores: () => void;
  saveRound: () => void;
  getScoreClass: (val: string, par: number) => string;
  hasUnsavedChanges?: boolean;
  lang: Lang;
}

export default function ScoreTab({
  players,
  scores,
  pars,
  selectedCourseId,
  onSelectCourse,
  courseRating,
  slopeRating,
  setCourseRating,
  setSlopeRating,
  togglePlayer,
  onSortPlayers,
  handleScoreChange,
  clearScores,
  saveRound,
  getScoreClass,
  hasUnsavedChanges = false,
  lang,
}: Props) {
  const t = dict[lang];
  const activeCount = players.filter((p) => p.active).length;

  const frontPar = pars.slice(0, 9).reduce((a, b) => a + b, 0);
  const backPar = pars.slice(9, 18).reduce((a, b) => a + b, 0);
  const totalPar = frontPar + backPar;

  const handleManualCourseRating = (val: string) => {
    onSelectCourse("custom");
    setCourseRating(parseFloat(val) || 69.5);
  };

  const handleManualSlopeRating = (val: string) => {
    onSelectCourse("custom");
    setSlopeRating(parseInt(val) || 117);
  };

  const renderTable = (startHole: number, label: string) => {
    const holes = Array.from({ length: 9 }, (_, i) => startHole + i);
    const subPar = holes.reduce((a, h) => a + pars[h], 0);
    const activePlayers = players.map((p, i) => ({ ...p, originalIdx: i })).filter((p) => p.active);

    return (
      <div className="score-wrap" style={{ marginBottom: startHole === 0 ? "10px" : "4px" }}>
        <table>
          <thead>
            <tr>
              <th className="th-label">{t.hole}</th>
              {holes.map((i) => (
                <th key={i} className="th-num">
                  {i + 1}
                </th>
              ))}
              <th className="th-sub">
                {label}
                <br />
                <span style={{ fontSize: "10px", fontWeight: 400 }}>
                  {t.parShort}
                  {subPar}
                </span>
              </th>
            </tr>
            <tr>
              <td className="td-par-label">{t.par}</td>
              {holes.map((i) => (
                <td key={i} className="td-par">
                  {pars[i]}
                </td>
              ))}
              <td className="td-par-sub">{subPar}</td>
            </tr>
          </thead>
          <tbody>
            {activePlayers.map((p) => {
              const pIdx = p.originalIdx;
              const sc = scores && Array.isArray(scores[pIdx]) ? scores[pIdx] : Array(18).fill("");

              const vals = holes.map((h) => {
                const num = parseInt(sc[h]);
                return isNaN(num) ? NaN : num;
              });
              const filled = vals.filter((v) => !isNaN(v)).length;
              const total = vals.reduce((a, v) => (isNaN(v) ? a : a + v), 0);
              const vp = total - subPar;

              return (
                <tr key={pIdx}>
                  <td className="td-label" style={{ borderLeft: `3px solid ${p.color}` }}>
                    {p.name}
                  </td>
                  {holes.map((hi) => {
                    const val = sc[hi] || "";
                    const cls = getScoreClass(val, pars[hi]);
                    return (
                      <td key={hi} className={`td-score ${cls}`}>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={val}
                          min="1"
                          max="15"
                          onChange={(e) => handleScoreChange(pIdx, hi, e.target.value)}
                          onFocus={(e) => e.target.select()}
                        />
                      </td>
                    );
                  })}
                  <td
                    className={`td-sub ${
                      filled === 9 && vp > 0 ? "over" : filled === 9 && vp < 0 ? "under" : ""
                    }`}
                  >
                    {filled === 9
                      ? `${total}(${vp > 0 ? "+" + vp : vp === 0 ? "E" : vp})`
                      : filled > 0
                        ? `${total}…`
                        : "-"}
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
    const activeRows = players
      .map((p, idx) => {
        if (!p.active) return null;

        const sc = scores && Array.isArray(scores[idx]) ? scores[idx] : Array(18).fill("");
        const vals = sc.map((s: string) => {
          const num = parseInt(s);
          return isNaN(num) ? NaN : num;
        });
        const filled = vals.filter((v) => !isNaN(v)).length;
        const total = vals.reduce((a, v) => (isNaN(v) ? a : a + v), 0);
        return { name: p.name, color: p.color, filled, total, vp: total - totalPar };
      })
      .filter(Boolean);

    if (!activeRows.some((r: any) => r && r.filled === 18)) return null;

    const cols = Math.min(Math.max(activeRows.length, 1), 4);

    return (
      <div id="summary-area">
        <div
          style={{
            fontSize: "11px",
            color: "var(--text2)",
            fontWeight: 700,
            margin: "12px 0 6px",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
          }}
        >
          {t.finalResult} ({t.parShort}
          {totalPar})
        </div>
        <div
          className="summary-bar"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridAutoRows: "auto",
          }}
        >
          {activeRows.map((r: any, i) => (
            <div key={i} className="sum-card">
              <div className="sum-name" style={{ color: r.color }}>
                {r.name}
              </div>
              <div
                className={`sum-val ${
                  r.filled < 18 ? "" : r.vp > 0 ? "pos" : r.vp < 0 ? "neg" : ""
                }`}
              >
                {r.filled < 18 ? "-" : r.vp > 0 ? "+" + r.vp : r.vp === 0 ? "E" : r.vp}
              </div>
              <div className="sum-gross">
                {t.gross} {r.filled === 18 ? r.total : "-"}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "6px",
          padding: "0 2px",
        }}
      >
        <span style={{ fontSize: "11px", color: "var(--text2)", fontWeight: 600 }}>
          {t.selectedCount}: {activeCount}
          {t.playerUnit}
        </span>
        <button
          type="button"
          onClick={onSortPlayers}
          style={{
            fontSize: "11px",
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: "12px",
            border: "1px solid var(--border)",
            background: "#fff",
            color: "var(--g2)",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          {t.sortAlpha}
        </button>
      </div>

      <div
        className="player-row"
        style={{
          overflowX: "auto",
          whiteSpace: "nowrap",
          paddingBottom: "5px",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
        }}
      >
        {players.map((p, i) => (
          <div
            key={i}
            onClick={() => togglePlayer(i)}
            className={`player-tag ${!p.active ? "inactive" : ""}`}
            style={{
              display: "inline-flex",
              float: "none",
              marginRight: "6px",
              width: "auto",
              cursor: "pointer",
            }}
          >
            <div className="dot" style={{ background: p.color }}></div>
            <span
              className="pname"
              style={{ fontWeight: p.active ? "700" : "normal", padding: "0 4px" }}
            >
              {p.name}
            </span>
            <span className="hcp-lbl" style={{ marginRight: "4px" }}>
              H{p.hcp.toFixed(1)}
            </span>
            <button className="toggle-btn" style={{ marginRight: "0" }}>
              {p.active ? "✓" : "+"}
            </button>
          </div>
        ))}
      </div>

      <div className="rating-field" style={{ marginBottom: "8px" }}>
        <label>{t.courseSelectLabel}</label>
        <select
          value={selectedCourseId}
          onChange={(e) => onSelectCourse(e.target.value)}
          style={{
            width: "100%",
            padding: "6px 8px",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            background: "#fff",
            fontSize: "13px",
            fontWeight: 600,
            color: "var(--text)",
            fontFamily: "inherit",
            outline: "none",
          }}
        >
          {COURSE_PRESETS.map((c) => {
            const cPar = c.pars.reduce((a, b) => a + b, 0);
            return (
              <option key={c.id} value={c.id}>
                {c.id === "custom" ? t.customCourse : lang === "ko" ? c.nameKo : c.nameEn}
                {c.id !== "custom"
                  ? ` (${t.parShort}${cPar} · CR ${c.courseRating} / SR ${c.slopeRating})`
                  : ""}
              </option>
            );
          })}
        </select>
      </div>

      <div className="rating-row">
        <div className="rating-field">
          <label>{t.courseRating}</label>
          <input
            type="number"
            value={courseRating}
            onChange={(e) => handleManualCourseRating(e.target.value)}
            step="0.1"
            inputMode="decimal"
          />
        </div>
        <div className="rating-field">
          <label>{t.slopeRating}</label>
          <input
            type="number"
            value={slopeRating}
            onChange={(e) => handleManualSlopeRating(e.target.value)}
            step="1"
            inputMode="numeric"
          />
        </div>
      </div>

      <div className="half-label">
        {t.front9} · {t.parShort}
        {frontPar}
      </div>
      {renderTable(0, "OUT")}

      <div className="half-label" style={{ marginTop: "10px" }}>
        {t.back9} · {t.parShort}
        {backPar}
      </div>
      {renderTable(9, "IN")}

      {renderSummary()}

      <div
        style={{
          fontSize: "11px",
          color: hasUnsavedChanges ? "var(--g2)" : "var(--text3)",
          textAlign: "right",
          marginTop: "8px",
          fontWeight: 600,
        }}
      >
        {hasUnsavedChanges ? t.localDraftSaved : t.localAutoSaved}
      </div>

      <div className="action-row" style={{ marginTop: "6px" }}>
        <button className="btn-clear" onClick={clearScores}>
          {t.clear}
        </button>
        <button className="btn-save" onClick={saveRound}>
          {t.saveRound}
        </button>
      </div>
    </div>
  );
}
