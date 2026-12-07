export const LANES = ["Top", "Jungle", "Mid", "Bot", "Support"] as const;
export type Lane = (typeof LANES)[number];

export const MIN_PLAYERS = 2;
// League custom lobbies cap out at 5v5 (one player per lane on each side).
export const MAX_PLAYERS = LANES.length * 2;

export type Teams = {
  blue: string[];
  red: string[];
};

type Split = readonly [readonly string[], readonly string[]];

function randomIndex(max: number): number {
  if (max <= 0) return 0;

  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] % max;
  }

  return Math.floor(Math.random() * max);
}

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapWith = randomIndex(index + 1);
    [result[index], result[swapWith]] = [result[swapWith], result[index]];
  }
  return result;
}

function sameOrder<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

function shuffleDifferent<T>(items: readonly T[]): T[] {
  if (new Set(items).size <= 1) return [...items];

  let next = shuffle(items);
  while (sameOrder(next, items)) {
    next = shuffle(items);
  }
  return next;
}

/** Re-shuffles lane order within each team without moving players across teams. */
export function shufflePositions(teams: Teams): Teams {
  return {
    blue: shuffleDifferent(teams.blue),
    red: shuffleDifferent(teams.red),
  };
}

function combinations<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];

  function choose(start: number, selection: T[]) {
    if (selection.length === size) {
      result.push([...selection]);
      return;
    }

    for (let index = start; index <= items.length - (size - selection.length); index += 1) {
      selection.push(items[index]);
      choose(index + 1, selection);
      selection.pop();
    }
  }

  choose(0, []);
  return result;
}

export function normalizePlayers(players: readonly string[]): string[] {
  const seen = new Set<string>();

  return players.reduce<string[]>((result, rawName) => {
    const name = rawName.trim();
    const key = name.toLocaleLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      result.push(name);
    }
    return result;
  }, []);
}

export function getValidationMessage(players: readonly string[]): string | null {
  const filled = players.filter((player) => player.trim()).length;
  const unique = normalizePlayers(players).length;

  if (filled < MIN_PLAYERS) {
    const remaining = MIN_PLAYERS - filled;
    return `${remaining} more ${remaining === 1 ? "player" : "players"} needed`;
  }

  if (filled > MAX_PLAYERS) {
    const extra = filled - MAX_PLAYERS;
    return `Deselect ${extra} ${extra === 1 ? "player" : "players"}`;
  }

  if (unique < filled) {
    return "Player names must be unique";
  }

  return null;
}

/** Team sizes for a lobby: split in half, odd lobbies get one extra on the bigger side (5 → 2v3). */
export function teamSizes(playerCount: number): readonly [number, number] {
  return [Math.floor(playerCount / 2), Math.ceil(playerCount / 2)];
}

export function allSplits(players: readonly string[]): Split[] {
  const normalized = normalizePlayers(players);
  if (normalized.length < MIN_PLAYERS || normalized.length > MAX_PLAYERS) {
    throw new Error(`Expected ${MIN_PLAYERS}-${MAX_PLAYERS} unique players.`);
  }

  const [smaller] = teamSizes(normalized.length);
  const [first, ...rest] = normalized;
  // Even lobbies: pin the first player to one side to drop mirrored duplicates (10 → C(9, 4) = 126).
  // Odd lobbies: the teams differ in size, so every pick of the smaller team is unique (5 → C(5, 2) = 10).
  const [pinned, pool, picks] =
    normalized.length % 2 === 0 ? [[first], rest, smaller - 1] : [[], normalized, smaller];

  return combinations(pool, picks).map((chosen) => {
    const side = [...pinned, ...chosen];
    const sidePlayers = new Set(side);
    const otherSide = normalized.filter((player) => !sidePlayers.has(player));
    return [side, otherSide] as const;
  });
}

export class SplitDeck {
  private readonly splits: Split[];
  private deck: Split[];

  constructor(players: readonly string[]) {
    this.splits = allSplits(players);
    this.deck = shuffle(this.splits);
  }

  get remaining(): number {
    return this.deck.length;
  }

  draw(): Teams & { reset: boolean; remaining: number } {
    const reset = this.deck.length === 0;
    if (reset) this.deck = shuffle(this.splits);

    const split = this.deck.pop();
    if (!split) throw new Error("No team splits available.");

    const [first, second] = split;
    const [blue, red] = randomIndex(2) === 0 ? [first, second] : [second, first];

    return {
      blue: shuffle(blue),
      red: shuffle(red),
      remaining: this.deck.length,
      reset,
    };
  }
}
