"use client";

import { useEffect, useRef, useState } from "react";
import { getValidationMessage, MAX_SPLITS, SplitDeck, TOTAL_PLAYERS, type Teams } from "@/lib/teams";

const FRIENDS = [
  "Luzhin",
  "Yuga",
  "S ChecoMárquez",
  "Merabit",
  "Coreandrum",
  "Luckywaytt",
  "Miyamoto Musashi",
  "Dradyus",
  "ItsLinuxTime",
  "Akayouky",
  "King Quack",
];

const DEFAULT_PLAYERS = FRIENDS.slice(0, TOTAL_PLAYERS);
const STORAGE_KEY = "panas-rift-selected-friends";

function ShuffleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
      <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
      <path d="m12 2 1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7L12 2Z" />
      <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
    </svg>
  );
}

function TeamCard({ side, players }: { side: "blue" | "red"; players: string[] }) {
  const title = side === "blue" ? "Blue Side" : "Red Side";

  return (
    <section className={`team-card team-card--${side}`} aria-label={`${title} team`}>
      <header className="team-card__header">
        <span className="team-card__crest" aria-hidden="true">
          {side === "blue" ? "B" : "R"}
        </span>
        <div>
          <p>Team</p>
          <h2>{title}</h2>
        </div>
      </header>
      <ol className="team-list">
        {players.map((player, index) => (
          <li key={player} style={{ "--enter-delay": `${index * 55}ms` } as React.CSSProperties}>
            <span>{index + 1}</span>
            <strong>{player}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function TeamRandomizer() {
  const [selectedPlayers, setSelectedPlayers] = useState(DEFAULT_PLAYERS);
  const [teams, setTeams] = useState<Teams | null>(null);
  const [remaining, setRemaining] = useState(MAX_SPLITS);
  const [roll, setRoll] = useState(0);
  const deck = useRef<SplitDeck | null>(null);
  const loaded = useRef(false);
  const validationMessage = getValidationMessage(selectedPlayers);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const storedPlayers: unknown = JSON.parse(saved);
        if (
          Array.isArray(storedPlayers) &&
          storedPlayers.every(
            (player) => typeof player === "string" && FRIENDS.includes(player),
          ) &&
          new Set(storedPlayers).size === storedPlayers.length
        ) {
          // This one-time hydration intentionally restores the user's last selection.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setSelectedPlayers(storedPlayers);
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (loaded.current) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedPlayers));
    }
  }, [selectedPlayers]);

  function toggleFriend(friend: string) {
    setSelectedPlayers((current) => {
      if (current.includes(friend)) {
        return current.filter((player) => player !== friend);
      }
      return [...current, friend];
    });
  }

  function randomize() {
    if (validationMessage) return;

    if (!deck.current) deck.current = new SplitDeck(selectedPlayers);

    const result = deck.current.draw();
    setTeams({ blue: result.blue, red: result.red });
    setRemaining(result.remaining);
    setRoll((current) => current + 1);
  }

  function editRoster() {
    setTeams(null);
    setRemaining(MAX_SPLITS);
    setRoll(0);
    deck.current = null;
  }

  function resetRoster() {
    setSelectedPlayers(DEFAULT_PLAYERS);
    editRoster();
  }

  return (
    <main>
      <div className="ambient ambient--one" />
      <div className="ambient ambient--two" />

      <div className="shell" id="top">
        {!teams ? (
          <section className="roster-card" aria-labelledby="roster-title">
            <div className="roster-card__heading">
              <div>
                <p className="kicker">Friend group</p>
                <h2 id="roster-title">Who’s playing?</h2>
              </div>
              <button className="text-button" type="button" onClick={resetRoster}>Reset</button>
            </div>

            <div className="friend-grid">
              {FRIENDS.map((friend, index) => {
                const selected = selectedPlayers.includes(friend);
                return (
                <label className={`friend-option${selected ? " friend-option--active" : ""}`} key={friend}>
                  <input
                    checked={selected}
                    onChange={() => toggleFriend(friend)}
                    type="checkbox"
                  />
                  <span className="friend-option__number">{String(index + 1).padStart(2, "0")}</span>
                  <strong>{friend}</strong>
                  <span className="friend-option__switch" aria-hidden="true"><i /></span>
                </label>
                );
              })}
            </div>

            <div className="roster-card__footer">
              <p className={validationMessage ? "validation" : "validation validation--ready"} aria-live="polite">
                <span>{selectedPlayers.length}</span>
                / {TOTAL_PLAYERS} selected · {validationMessage ?? "Your lobby is ready"}
              </p>
              <button className="primary-button" type="button" disabled={Boolean(validationMessage)} onClick={randomize}>
                <ShuffleIcon /> Randomize teams
              </button>
            </div>
            <p className="selection-hint">Choose exactly 10 friends for a 5v5 match.</p>
          </section>
        ) : (
          <section className="results" aria-live="polite">
            <div className="results__heading">
              <div>
                <p className="kicker"><SparkIcon /> The rift has spoken</p>
                <h2>Tonight’s matchup</h2>
              </div>
              <p><strong>{remaining}</strong> unique splits remaining</p>
            </div>

            <div className="teams-grid" key={roll}>
              <TeamCard side="blue" players={teams.blue} />
              <div className="versus" aria-hidden="true"><span>VS</span></div>
              <TeamCard side="red" players={teams.red} />
            </div>

            <div className="results__actions">
              <button className="secondary-button" type="button" onClick={editRoster}>Edit roster</button>
              <button className="primary-button" type="button" onClick={randomize}>
                <ShuffleIcon /> Run it back
              </button>
            </div>
            <p className="no-repeat">No repeats until every possible split has been drawn.</p>
          </section>
        )}
      </div>

      <footer className="footer">
        <span>Built for the Panas</span>
        <span aria-hidden="true">◆</span>
        <span>Summoner’s Rift · 5v5</span>
      </footer>
    </main>
  );
}
