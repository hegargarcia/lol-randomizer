export const TEAM_SIZE = 5;
export const TOTAL_PLAYERS = TEAM_SIZE * 2;
export const MAX_SPLITS = 126;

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

  if (filled < TOTAL_PLAYERS) {
    const remaining = TOTAL_PLAYERS - filled;
    return `${remaining} more ${remaining === 1 ? "player" : "players"} needed`;
  }

  if (filled > TOTAL_PLAYERS) {
    const extra = filled - TOTAL_PLAYERS;
    return `Deselect ${extra} ${extra === 1 ? "player" : "players"}`;
  }

  if (unique < TOTAL_PLAYERS) {
    return "Player names must be unique";
  }

  return null;
}

export function allSplits(players: readonly string[]): Split[] {
  const normalized = normalizePlayers(players);
  if (normalized.length !== TOTAL_PLAYERS) {
    throw new Error(`Expected ${TOTAL_PLAYERS} unique players.`);
  }

  // Fix the first player on one side. This removes mirrored duplicates:
  // C(9, 4) = 126 possible, unique 5v5 matchups.
  const [first, ...rest] = normalized;
  return combinations(rest, TEAM_SIZE - 1).map((teammates) => {
    const blue = [first, ...teammates];
    const bluePlayers = new Set(blue);
    const red = normalized.filter((player) => !bluePlayers.has(player));
    return [blue, red] as const;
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
