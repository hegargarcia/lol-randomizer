"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  getValidationMessage,
  LANES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  normalizePlayers,
  shufflePositions,
  SplitDeck,
  teamSizes,
  type Lane,
  type Teams,
} from "@/lib/teams";

const FRIENDS = [
  "Luzhin",
  "Xuga",
  "S ChecoMárquez",
  "Merabit",
  "Coreandrum",
  "luckywatt",
  "Miyamoto Musashi",
  "Dradyus",
  "ItsLinuxTime",
  "Akayouky",
  "King Quack",
  "Ozlights",
  "Gappy",
  "DonLluvias",
];

const RENAMED_FRIENDS: Record<string, string> = {
  yuga: "Xuga",
  luckywaytt: "luckywatt",
};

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

function SwapIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
      <path d="m4 8 4-4 4 4M8 4v16M20 16l-4 4-4-4M16 20V4" />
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

function LaneIcon({ lane }: { lane: Lane }) {
  switch (lane) {
    case "Top":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <path d="M3 3h15.5l-3 3H6v9.5l-3 3V3Z" fill="currentColor" />
          <path d="M21 21H5.5l3-3H18V8.5l3-3V21Z" fill="currentColor" opacity="0.28" />
          <rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" opacity="0.28" />
        </svg>
      );
    case "Jungle":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M12 2.5C10.6 7 10.1 11.2 10.7 16.4L12 21.2l1.3-4.8c.6-5.2.1-9.4-1.3-13.9ZM3.8 7.5c2.9 1.9 5 5 6 8.7l.4 4.2C6.6 18 4.4 13.5 3.8 7.5Zm16.4 0c-2.9 1.9-5 5-6 8.7l-.4 4.2c3.6-2.4 5.8-6.9 6.4-12.9Z"
            fill="currentColor"
          />
        </svg>
      );
    case "Mid":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <path d="M18.5 3H21v2.5L5.5 21H3v-2.5L18.5 3Z" fill="currentColor" />
          <path
            d="M3 3h11.5l-3 3H6v5.5l-3 3V3Zm18 18H9.5l3-3H18v-5.5l3-3V21Z"
            fill="currentColor"
            opacity="0.28"
          />
        </svg>
      );
    case "Bot":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <path d="M21 21H5.5l3-3H18V8.5l3-3V21Z" fill="currentColor" />
          <path d="M3 3h15.5l-3 3H6v9.5l-3 3V3Z" fill="currentColor" opacity="0.28" />
          <rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" opacity="0.28" />
        </svg>
      );
    case "Support":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <path
            d="M12 4.5 9.8 7.5 12 20.5 14.2 7.5 12 4.5ZM1.8 8h6.7l.9 5.6H6l-1.8-2.2 2.2-.2L1.8 8Zm20.4 0h-6.7l-.9 5.6H18l1.8-2.2-2.2-.2L22.2 8Z"
            fill="currentColor"
          />
        </svg>
      );
  }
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
        {players.map((player, index) => {
          const lane = LANES[index];
          return (
            <li key={player} style={{ "--enter-delay": `${index * 55}ms` } as React.CSSProperties}>
              <span className="team-list__lane">
                <LaneIcon lane={lane} />
                <span>{lane}</span>
              </span>
              <strong>{player}</strong>
            </li>
          );
        })}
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
    if (storedPlayers) {
      const resolvedPlayers = normalizePlayers(
        storedPlayers.map((player) => {
          const directMatch = storedRoster.find((entry) => sameName(entry, player));
          if (directMatch) return directMatch;

          const migrated = RENAMED_FRIENDS[player.trim().toLocaleLowerCase()];
          return migrated ? (storedRoster.find((entry) => sameName(entry, migrated)) ?? "") : "";
        }),
      );
      setSelectedPlayers(resolvedPlayers);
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

  function randomizePositions() {
    setTeams((current) => (current ? shufflePositions(current) : current));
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
              <button
                className="secondary-button"
                disabled={teams.blue.length <= 1 && teams.red.length <= 1}
                type="button"
                onClick={randomizePositions}
              >
                <SwapIcon /> Randomize positions
              </button>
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
