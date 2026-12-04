"use client";

import React, { useState, useEffect } from "react";
import { Player, BetResult } from "../types";
import { SI_ORDER } from "../utils";
import { DEFAULT_PARS } from "../courses";
import { dict, Lang } from "../i18n";

interface BetTabProps {
  players: Player[];
  scores?: string[][];
  pars?: number[];
  betA: number;
  betB: number;
  setBetA: (v: number) => void;
  setBetB: (v: number) => void;
  betResult: BetResult | null;
  setBetResult: (r: BetResult | null) => void;
  showToast: (msg: string) => void;
  lang: Lang;
}

type BetMode = "1v1" | "team";
type TeamFormat = "bestBall" | "aggregate";

interface TeamCalcSummary {
  teamBHcpAvg: number;
  teamAHcpAvg: number;
  strokeDiff: number;
  giverTeam: "A" | "B" | null;
  strokeHoles: { hole: number; par: number }[];
  teamATotal: number | null;
  teamBTotal: number | null;
  teamAHolesPlayed: number;
  teamBHolesPlayed: number;
  teamANetTotal: number | null;
  teamBNetTotal: number | null;
  netDiff: number;
  leader: "A" | "B" | "TIE" | "NONE";
}

export default function BetTab({
  players,
  scores = [],
  pars = DEFAULT_PARS,
  betA,
  betB,
  setBetA,
  setBetB,
  betResult,
  setBetResult,
  showToast,
  lang,
}: BetTabProps) {
  const t = dict[lang];
  const totalPar = pars.reduce((a, b) => a + b, 0);

  const [mode, setMode] = useState<BetMode>("1v1");
  const [teamFormat, setTeamFormat] = useState<TeamFormat>("bestBall");
  const [applyTeamStrokes, setApplyTeamStrokes] = useState<boolean>(true);

  const [teamA1, setTeamA1] = useState<number>(0);
  const [teamA2, setTeamA2] = useState<number>(1);
  const [teamB1, setTeamB1] = useState<number>(2);
  const [teamB2, setTeamB2] = useState<number>(3);
  const [teamSummary, setTeamSummary] = useState<TeamCalcSummary | null>(null);

  useEffect(() => {
    if (players.length >= 4) {
      setTeamA1(0);
      setTeamA2(1);
      setTeamB1(2);
      setTeamB2(3);
    } else if (players.length === 3) {
      setTeamA1(0);
      setTeamA2(1);
      setTeamB1(2);
      setTeamB2(2);
    } else if (players.length === 2) {
      setTeamA1(0);
      setTeamA2(0);
      setTeamB1(1);
      setTeamB2(1);
    }
  }, [players.length]);

  const handleCalculateBet = () => {
    if (betA === betB) {
      showToast(lang === "ko" ? "다른 선수를 선택해주세요" : "Please select two different players");
      return;
    }
    const pa = players[betA],
      pb = players[betB];
    const diff = Math.round(Math.abs(pa.hcp - pb.hcp));
    const giver = pa.hcp > pb.hcp ? pb : pa;
    const receiver = pa.hcp > pb.hcp ? pa : pb;
    const strokes = SI_ORDER.slice(0, diff).map((h) => ({ hole: h, par: pars[h - 1] ?? 4 }));
    setBetResult({ pa, pb, diff, giver, receiver, strokes });
  };

  const getHoleNum = (pIdx: number, holeIdx: number): number | null => {
    const row = scores[pIdx];
    if (!row || !Array.isArray(row)) return null;
    const n = parseInt(row[holeIdx]);
    return isNaN(n) || n <= 0 ? null : n;
  };

  const handleCalculateTeamBet = () => {
    if (players.length < 2) {
      showToast(lang === "ko" ? "선수를 2명 이상 추가해주세요" : "Please add at least 2 players");
      return;
    }

    const idxA1 = Math.min(teamA1, players.length - 1);
    const idxA2 = Math.min(teamA2, players.length - 1);
    const idxB1 = Math.min(teamB1, players.length - 1);
    const idxB2 = Math.min(teamB2, players.length - 1);

    const teamAIndices = Array.from(new Set([idxA1, idxA2]));
    const teamBIndices = Array.from(new Set([idxB1, idxB2]));

    if (teamAIndices.some((id) => teamBIndices.includes(id))) {
      showToast(
        lang === "ko"
          ? "같은 선수가 두 팀에 중복 배정될 수 없습니다"
          : "A player cannot be assigned to both teams",
      );
      return;
    }

    const teamAHcpAvg =
      teamAIndices.reduce((sum, id) => sum + (players[id]?.hcp ?? 0), 0) / teamAIndices.length;
    const teamBHcpAvg =
      teamBIndices.reduce((sum, id) => sum + (players[id]?.hcp ?? 0), 0) / teamBIndices.length;

    const strokeDiff = Math.round(Math.abs(teamAHcpAvg - teamBHcpAvg));
    const giverTeam: "A" | "B" | null =
      teamAHcpAvg === teamBHcpAvg ? null : teamAHcpAvg > teamBHcpAvg ? "B" : "A";
    const receiverTeam: "A" | "B" | null = giverTeam === "A" ? "B" : giverTeam === "B" ? "A" : null;

    const strokeHoles = SI_ORDER.slice(0, strokeDiff).map((h) => ({
      hole: h,
      par: pars[h - 1] ?? 4,
    }));
    const strokeHoleSet = new Set(strokeHoles.map((s) => s.hole));

    let teamATotal = 0;
    let teamBTotal = 0;
    let teamAHolesPlayed = 0;
    let teamBHolesPlayed = 0;
    let teamANetTotal = 0;
    let teamBNetTotal = 0;

    for (let h = 0; h < 18; h++) {
      const holeNumber = h + 1;
      const hasStroke = applyTeamStrokes && strokeHoleSet.has(holeNumber);

      const aVals = teamAIndices
        .map((id) => getHoleNum(id, h))
        .filter((v): v is number => v !== null);
      const bVals = teamBIndices
        .map((id) => getHoleNum(id, h))
        .filter((v): v is number => v !== null);

      if (aVals.length > 0) {
        const rawA =
          teamFormat === "bestBall" ? Math.min(...aVals) : aVals.reduce((acc, v) => acc + v, 0);
        const adjA =
          receiverTeam === "A" && hasStroke
            ? Math.max(1, rawA - (teamFormat === "aggregate" ? aVals.length : 1))
            : rawA;
        teamATotal += rawA;
        teamANetTotal += adjA;
        teamAHolesPlayed += 1;
      }

      if (bVals.length > 0) {
        const rawB =
          teamFormat === "bestBall" ? Math.min(...bVals) : bVals.reduce((acc, v) => acc + v, 0);
        const adjB =
          receiverTeam === "B" && hasStroke
            ? Math.max(1, rawB - (teamFormat === "aggregate" ? bVals.length : 1))
            : rawB;
        teamBTotal += rawB;
        teamBNetTotal += adjB;
        teamBHolesPlayed += 1;
      }
    }

    const hasScores = teamAHolesPlayed > 0 || teamBHolesPlayed > 0;
    const netDiff = Math.abs(teamANetTotal - teamBNetTotal);
    const leader: "A" | "B" | "TIE" | "NONE" = !hasScores
      ? "NONE"
      : teamANetTotal === teamBNetTotal
        ? "TIE"
        : teamANetTotal < teamBNetTotal
          ? "A"
          : "B";

    setTeamSummary({
      teamBHcpAvg,
      teamAHcpAvg,
      strokeDiff,
      giverTeam,
      strokeHoles,
      teamATotal: teamAHolesPlayed > 0 ? teamATotal : null,
      teamBTotal: teamBHolesPlayed > 0 ? teamBTotal : null,
      teamAHolesPlayed,
      teamBHolesPlayed,
      teamANetTotal: teamAHolesPlayed > 0 ? teamANetTotal : null,
      teamBNetTotal: teamBHolesPlayed > 0 ? teamBNetTotal : null,
      netDiff,
      leader,
    });
  };

  const renderPlayerOptions = (disabledIndices: number[] = []) =>
    players.map((p, i) => (
      <option key={i} value={i} disabled={disabledIndices.includes(i)}>
        {p.name} (H{p.hcp.toFixed(1)})
      </option>
    ));

  const formatTeamNames = (ids: number[]) =>
    ids
      .map((id) => players[id]?.name ?? "")
      .filter(Boolean)
      .join(" & ");

  const activeTeamAIds = Array.from(new Set([teamA1, teamA2].filter((i) => players[i])));
  const activeTeamBIds = Array.from(new Set([teamB1, teamB2].filter((i) => players[i])));

  return (
    <div>
      <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
        <button
          type="button"
          onClick={() => setMode("1v1")}
          style={{
            flex: 1,
            padding: "9px",
            borderRadius: "9px",
            border: "1px solid var(--border)",
            background: mode === "1v1" ? "var(--g)" : "#fff",
            color: mode === "1v1" ? "#fff" : "var(--text2)",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          {t.mode1v1}
        </button>
        <button
          type="button"
          onClick={() => setMode("team")}
          style={{
            flex: 1,
            padding: "9px",
            borderRadius: "9px",
            border: "1px solid var(--border)",
            background: mode === "team" ? "var(--g)" : "#fff",
            color: mode === "team" ? "#fff" : "var(--text2)",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          {t.modeTeam}
        </button>
      </div>

      {mode === "1v1" ? (
        <>
          <div className="section-card">
            <div className="section-title">{t.betTitle}</div>
            <div className="bet-select-row">
              <select value={betA} onChange={(e) => setBetA(parseInt(e.target.value))}>
                {renderPlayerOptions()}
              </select>
              <div className="vs-lbl">VS</div>
              <select value={betB} onChange={(e) => setBetB(parseInt(e.target.value))}>
                {renderPlayerOptions()}
              </select>
            </div>
            <button className="btn-calc" onClick={handleCalculateBet}>
              {t.calcHandiDiff}
            </button>
          </div>

          {betResult && (
            <div className="bet-result-box">
              <div className="bet-players">
                <div>
                  <div className="bet-p-name" style={{ color: betResult.pa.color }}>
                    {betResult.pa.name}
                  </div>
                  <div className="bet-p-hcp">{betResult.pa.hcp.toFixed(1)}</div>
                  <div className="bet-p-sub">{t.handicap}</div>
                </div>
                <div style={{ fontSize: "13px", color: "var(--text2)", fontWeight: 700 }}>VS</div>
                <div>
                  <div className="bet-p-name" style={{ color: betResult.pb.color }}>
                    {betResult.pb.name}
                  </div>
                  <div className="bet-p-hcp">{betResult.pb.hcp.toFixed(1)}</div>
                  <div className="bet-p-sub">{t.handicap}</div>
                </div>
              </div>
              <div className="bet-announce">
                {lang === "ko" ? (
                  <>
                    <strong>{betResult.giver.name}</strong> 이{" "}
                    <strong>{betResult.receiver.name}</strong> 에게
                    <br />
                    <strong>{betResult.diff}타</strong> 줍니다
                  </>
                ) : (
                  <>
                    <strong>{betResult.giver.name}</strong> gives{" "}
                    <strong>{betResult.receiver.name}</strong>
                    <br />
                    <strong>{betResult.diff}</strong> {betResult.diff === 1 ? "stroke" : "strokes"}
                  </>
                )}
              </div>
              {betResult.strokes.length > 0 ? (
                <>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "var(--text2)",
                      marginBottom: "8px",
                      fontWeight: 700,
                    }}
                  >
                    {t.strokeHolesTitle}
                  </div>
                  <div className="stroke-holes">
                    {betResult.strokes.map((s, i) => (
                      <div key={i} className="stroke-hole">
                        {s.hole}H·{t.parShort}
                        {s.par}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    color: "var(--text2)",
                    fontSize: "14px",
                    padding: "8px",
                  }}
                >
                  {t.sameHcp}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="section-card">
            <div className="section-title">{t.teamSetupTitle}</div>

            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <button
                type="button"
                onClick={() => setTeamFormat("bestBall")}
                style={{
                  flex: 1,
                  padding: "8px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: teamFormat === "bestBall" ? "var(--g-light)" : "#fff",
                  color: teamFormat === "bestBall" ? "var(--g2)" : "var(--text2)",
                  fontWeight: 700,
                  fontSize: "12px",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {t.bestBall}
              </button>
              <button
                type="button"
                onClick={() => setTeamFormat("aggregate")}
                style={{
                  flex: 1,
                  padding: "8px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: teamFormat === "aggregate" ? "var(--g-light)" : "#fff",
                  color: teamFormat === "aggregate" ? "var(--g2)" : "var(--text2)",
                  fontWeight: 700,
                  fontSize: "12px",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {t.aggregate}
              </button>
            </div>

            <div style={{ marginBottom: "8px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--g2)",
                  marginBottom: "4px",
                }}
              >
                Team A
              </div>
              <div
                className="bet-select-row"
                style={{ gridTemplateColumns: "1fr 1fr", marginBottom: "8px" }}
              >
                <select value={teamA1} onChange={(e) => setTeamA1(parseInt(e.target.value))}>
                  {renderPlayerOptions([teamB1, teamB2])}
                </select>
                <select value={teamA2} onChange={(e) => setTeamA2(parseInt(e.target.value))}>
                  {renderPlayerOptions([teamB1, teamB2])}
                </select>
              </div>

              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--blue)",
                  marginBottom: "4px",
                }}
              >
                Team B
              </div>
              <div
                className="bet-select-row"
                style={{ gridTemplateColumns: "1fr 1fr", marginBottom: "10px" }}
              >
                <select value={teamB1} onChange={(e) => setTeamB1(parseInt(e.target.value))}>
                  {renderPlayerOptions([teamA1, teamA2])}
                </select>
                <select value={teamB2} onChange={(e) => setTeamB2(parseInt(e.target.value))}>
                  {renderPlayerOptions([teamA1, teamA2])}
                </select>
              </div>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                color: "var(--text2)",
                marginBottom: "12px",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={applyTeamStrokes}
                onChange={(e) => setApplyTeamStrokes(e.target.checked)}
              />
              {t.applyTeamStrokes}
            </label>

            <button className="btn-calc" onClick={handleCalculateTeamBet}>
              {t.calcTeamScore}
            </button>

            <div
              style={{
                marginTop: "12px",
                padding: "10px 12px",
                borderRadius: "8px",
                background: "var(--bg)",
                border: "1px solid var(--border)",
                fontSize: "12px",
                color: "var(--text2)",
                lineHeight: 1.55,
              }}
            >
              <div style={{ marginBottom: "4px" }}>
                <strong style={{ color: "var(--g2)" }}>• {t.bestBall}:</strong> {t.bestBallDesc}
              </div>
              <div>
                <strong style={{ color: "var(--g2)" }}>• {t.aggregate}:</strong> {t.aggregateDesc}
              </div>
            </div>
          </div>

          {teamSummary && (
            <div className="bet-result-box">
              <div className="bet-players">
                <div>
                  <div className="bet-p-name" style={{ color: "var(--g2)" }}>
                    Team A ({formatTeamNames(activeTeamAIds)})
                  </div>
                  <div className="bet-p-hcp">
                    {teamSummary.teamANetTotal !== null ? teamSummary.teamANetTotal : "-"}
                  </div>
                  <div className="bet-p-sub">
                    {t.avgHcpShort} {teamSummary.teamAHcpAvg.toFixed(1)} · {t.holesEntered}{" "}
                    {teamSummary.teamAHolesPlayed}
                    {t.holeUnit}
                  </div>
                </div>
                <div style={{ fontSize: "13px", color: "var(--text2)", fontWeight: 700 }}>VS</div>
                <div>
                  <div className="bet-p-name" style={{ color: "var(--blue)" }}>
                    Team B ({formatTeamNames(activeTeamBIds)})
                  </div>
                  <div className="bet-p-hcp">
                    {teamSummary.teamBNetTotal !== null ? teamSummary.teamBNetTotal : "-"}
                  </div>
                  <div className="bet-p-sub">
                    {t.avgHcpShort} {teamSummary.teamBHcpAvg.toFixed(1)} · {t.holesEntered}{" "}
                    {teamSummary.teamBHolesPlayed}
                    {t.holeUnit}
                  </div>
                </div>
              </div>

              <div className="bet-announce">
                {teamSummary.leader === "NONE" ? (
                  <>{t.enterScoresPrompt}</>
                ) : teamSummary.leader === "TIE" ? (
                  <>
                    {t.tiedMsg} <strong>0{t.strokeUnit}</strong>)
                  </>
                ) : lang === "ko" ? (
                  <>
                    <strong>{teamSummary.leader === "A" ? "Team A" : "Team B"}</strong>{" "}
                    <strong>{teamSummary.netDiff}타</strong> {t.leadMsg}
                    {teamSummary.teamATotal !== null && teamSummary.teamBTotal !== null && (
                      <>
                        <br />
                        <span style={{ fontSize: "12px", fontWeight: 500 }}>
                          ({t.rawTotalLabel}: Team A {teamSummary.teamATotal} vs Team B{" "}
                          {teamSummary.teamBTotal} · {t.parBaseLabel} {totalPar})
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <strong>{teamSummary.leader === "A" ? "Team A" : "Team B"}</strong> {t.leadMsg}{" "}
                    <strong>{teamSummary.netDiff}</strong>
                    {teamSummary.teamATotal !== null && teamSummary.teamBTotal !== null && (
                      <>
                        <br />
                        <span style={{ fontSize: "12px", fontWeight: 500 }}>
                          ({t.rawTotalLabel}: Team A {teamSummary.teamATotal} vs Team B{" "}
                          {teamSummary.teamBTotal} · {t.parBaseLabel} {totalPar})
                        </span>
                      </>
                    )}
                  </>
                )}
              </div>

              {applyTeamStrokes && teamSummary.giverTeam && teamSummary.strokeHoles.length > 0 && (
                <>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "var(--text2)",
                      marginBottom: "8px",
                      fontWeight: 700,
                    }}
                  >
                    {lang === "ko"
                      ? `${teamSummary.giverTeam === "A" ? "Team A" : "Team B"}가 ${
                          teamSummary.giverTeam === "A" ? "Team B" : "Team A"
                        }에게 주는 ${teamSummary.strokeDiff}타 스트로크 홀`
                      : `${teamSummary.giverTeam === "A" ? "Team A" : "Team B"} gives ${
                          teamSummary.strokeDiff
                        } stroke(s) to ${teamSummary.giverTeam === "A" ? "Team B" : "Team A"}`}
                  </div>
                  <div className="stroke-holes">
                    {teamSummary.strokeHoles.map((s, i) => (
                      <div key={i} className="stroke-hole">
                        {s.hole}H·{t.parShort}
                        {s.par}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
