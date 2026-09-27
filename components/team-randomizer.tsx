"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  getValidationMessage,
  MAX_PLAYERS,
  MIN_PLAYERS,
  normalizePlayers,
  SplitDeck,
  teamSizes,
  type Teams,
} from "@/lib/teams";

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
  "Ozlights",
  "Gappy",
  "DonLluvias",
];

const DEFAULT_PLAYERS: string[] = [];
const STORAGE_KEY = "panas-rift-selected-friends";
const CUSTOM_STORAGE_KEY = "panas-rift-custom-friends";

/** Reads a stored string array, dropping the entry if it's corrupt. */
function readStoredNames(key: string): string[] | null {
  const saved = window.localStorage.getItem(key);
  if (!saved) return null;

  try {
    const names: unknown = JSON.parse(saved);
    if (Array.isArray(names) && names.every((name) => typeof name === "string")) {
      return names;
    }
  } catch {}

  window.localStorage.removeItem(key);
  return null;
}

const sameName = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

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
  const [customFriends, setCustomFriends] = useState<string[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState(DEFAULT_PLAYERS);
  const [newTag, setNewTag] = useState("");
  const [teams, setTeams] = useState<Teams | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [roll, setRoll] = useState(0);
  const deck = useRef<SplitDeck | null>(null);
  // State (not a ref) so persistence can't run with pre-hydration defaults and clobber storage.
  const [loaded, setLoaded] = useState(false);
  // Defaults and custom tags share one A-Z list.
  const roster = [...FRIENDS, ...customFriends].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
  const validationMessage = getValidationMessage(selectedPlayers);
  const [smallTeam, bigTeam] = teamSizes(selectedPlayers.length);
  const trimmedTag = newTag.trim();
  const tagTaken = roster.some((name) => sameName(name, trimmedTag));

  useEffect(() => {
    // Trim, dedupe, and drop tags that collide with a default friend.
    const storedCustom = normalizePlayers(readStoredNames(CUSTOM_STORAGE_KEY) ?? []).filter(
      (name) => !FRIENDS.some((friend) => sameName(friend, name)),
    );
    const storedPlayers = readStoredNames(STORAGE_KEY);
    const storedRoster = [...FRIENDS, ...storedCustom];

    // This one-time hydration intentionally restores the user's last roster and selection.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCustomFriends(storedCustom);
    if (
      storedPlayers &&
      storedPlayers.every((player) => storedRoster.includes(player)) &&
      new Set(storedPlayers).size === storedPlayers.length
    ) {
      setSelectedPlayers(storedPlayers);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedPlayers));
      window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customFriends));
    }
  }, [loaded, selectedPlayers, customFriends]);

  function toggleFriend(friend: string) {
    setSelectedPlayers((current) => {
      if (current.includes(friend)) {
        return current.filter((player) => player !== friend);
      }
      return [...current, friend];
    });
  }

  function addCustomFriend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmedTag || tagTaken) return;

    setCustomFriends((current) => [...current, trimmedTag]);
    setSelectedPlayers((current) => [...current, trimmedTag]);
    setNewTag("");
  }

  function removeCustomFriend(friend: string) {
    setCustomFriends((current) => current.filter((name) => name !== friend));
    setSelectedPlayers((current) => current.filter((player) => player !== friend));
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
              {roster.map((friend, index) => {
                const selected = selectedPlayers.includes(friend);
                const custom = customFriends.includes(friend);
                return (
                  <div className={`friend-option${selected ? " friend-option--active" : ""}`} key={friend}>
                    <label>
                      <input
                        checked={selected}
                        onChange={() => toggleFriend(friend)}
                        type="checkbox"
                      />
                      <span className="friend-option__number">{String(index + 1).padStart(2, "0")}</span>
                      <strong>{friend}</strong>
                      <span className="friend-option__switch" aria-hidden="true"><i /></span>
                    </label>
                    {custom && (
                      <button
                        aria-label={`Remove ${friend}`}
                        className="friend-option__remove"
                        onClick={() => removeCustomFriend(friend)}
                        type="button"
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <form className="custom-tag" onSubmit={addCustomFriend}>
              <input
                aria-label="Custom gamer tag"
                maxLength={32}
                onChange={(event) => setNewTag(event.target.value)}
                placeholder="Add a gamer tag"
                value={newTag}
              />
              <button className="secondary-button" disabled={!trimmedTag || tagTaken} type="submit">
                Add
              </button>
            </form>
            {tagTaken && <p className="custom-tag__error">{trimmedTag} is already on the roster</p>}

            <div className="roster-card__footer">
              <p className={validationMessage ? "validation" : "validation validation--ready"} aria-live="polite">
                <span>{selectedPlayers.length}</span>
                {" "}selected · {validationMessage ?? `${smallTeam}v${bigTeam} lobby is ready`}
              </p>
              <button className="primary-button" type="button" disabled={Boolean(validationMessage)} onClick={randomize}>
                <ShuffleIcon /> Randomize teams
              </button>
            </div>
            <p className="selection-hint">
              Choose {MIN_PLAYERS}–{MAX_PLAYERS} players. Odd lobbies split as evenly as possible.
            </p>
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
        <span>Summoner’s Rift · Up to 5v5</span>
      </footer>
    </main>
  );
}
