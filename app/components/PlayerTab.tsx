"use client";

import React from "react";
import { Player } from "../types";
import { dict, Lang } from "../i18n";

interface Props {
  players: Player[];
  setPlayerModalOpen: (b: boolean) => void;
  deletePlayer: (idx: number) => void;
  cloudPushPlayers: () => void;
  lang?: Lang;
}

export default function PlayerTab({
  players,
  setPlayerModalOpen,
  deletePlayer,
  cloudPushPlayers,
  lang = "ko",
}: Props) {
  const t = dict[lang];

  return (
    <div style={{ padding: "10px" }}>
      <div
        style={{
          marginBottom: "20px",
          background: "#fff",
          padding: "15px",
          borderRadius: "12px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
        }}
      >
        <h2 style={{ fontSize: "18px", margin: "0 0 10px 0" }}>{t.playerMgmtTitle}</h2>
        <p
          style={{
            fontSize: "13px",
            color: "#666",
            marginBottom: "15px",
            whiteSpace: "pre-line",
          }}
        >
          {t.playerMgmtDesc}
        </p>
        <button
          className="btn-ok"
          style={{ width: "100%", padding: "12px" }}
          onClick={() => setPlayerModalOpen(true)}
        >
          {t.addPlayerBtn}
        </button>
      </div>

      <ul style={{ listStyle: "none", padding: 0, margin: "0 0 15px 0" }}>
        {players.map((p, idx) => (
          <li
            key={p.name}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "15px",
              borderBottom: "1px solid #eee",
              background: "#fff",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1 }}>
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  backgroundColor: p.color,
                  flexShrink: 0,
                }}
              ></div>
              <span style={{ fontWeight: "bold", fontSize: "16px", minWidth: "80px" }}>
                {p.name}
              </span>

              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ color: "#555", fontSize: "15px", fontWeight: "600" }}>
                  HCP:{" "}
                  <span style={{ color: "var(--g)", fontWeight: "700" }}>{p.hcp.toFixed(1)}</span>
                </span>
              </div>
            </div>
            <button
              className="btn-cancel"
              style={{ padding: "6px 12px", fontSize: "13px" }}
              onClick={() => deletePlayer(idx)}
            >
              {t.delete}
            </button>
          </li>
        ))}
      </ul>

      <button
        onClick={cloudPushPlayers}
        style={{
          width: "100%",
          padding: "11px",
          background: "var(--g)",
          border: "1.5px solid var(--g)",
          color: "#fff",
          borderRadius: "10px",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        {t.syncBtn}
      </button>
    </div>
  );
}
