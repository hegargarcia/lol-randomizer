import { describe, expect, it } from "vitest";
import {
  allSplits,
  getValidationMessage,
  LANES,
  MAX_PLAYERS,
  normalizePlayers,
  shufflePositions,
  SplitDeck,
} from "./teams";

const makePlayers = (count: number) => Array.from({ length: count }, (_, index) => `Player ${index + 1}`);
const players = makePlayers(10);

function signature(blue: readonly string[], red: readonly string[]): string {
  return [blue.slice().sort().join(","), red.slice().sort().join(",")].sort().join("|");
}

describe("team randomization", () => {
  it("normalizes empty and duplicate player names", () => {
    expect(normalizePlayers([" Ana ", "", "ana", "Bob"])).toEqual(["Ana", "Bob"]);
    expect(getValidationMessage([...players.slice(0, 9), players[0]])).toBe(
      "Player names must be unique",
    );
    expect(getValidationMessage(["Ana"])).toBe("1 more player needed");
    expect(getValidationMessage([...players, "Player 11"])).toBe("Deselect 1 player");
  });

  it.each([
    [10, 126],
    [5, 10],
    [4, 3],
    [2, 1],
  ])("builds every unique split once for %i players", (count, expected) => {
    const signatures = allSplits(makePlayers(count)).map(([blue, red]) => signature(blue, red));

    expect(signatures).toHaveLength(expected);
    expect(new Set(signatures)).toHaveLength(expected);
  });

  it("defines one lane per slot on a full 5v5 team", () => {
    expect(LANES).toEqual(["Top", "Jungle", "Mid", "Bot", "Support"]);
    expect(LANES).toHaveLength(MAX_PLAYERS / 2);
  });

  it("splits odd lobbies as evenly as possible", () => {
    const { blue, red } = new SplitDeck(makePlayers(5)).draw();
    expect([blue.length, red.length].sort()).toEqual([2, 3]);
  });

  it("deals valid teams without repeating a matchup", () => {
    const deck = new SplitDeck(players);
    const signatures = new Set<string>();

    for (let index = 0; index < 126; index += 1) {
      const { blue, red, reset } = deck.draw();

      expect(blue).toHaveLength(5);
      expect(red).toHaveLength(5);
      expect(reset).toBe(false);
      expect(signatures.has(signature(blue, red))).toBe(false);
      signatures.add(signature(blue, red));
    }

    expect(deck.draw().reset).toBe(true);
  });

  it("shuffles positions within each team without moving players across teams", () => {
    const teams = {
      blue: ["P1", "P2", "P3", "P4", "P5"],
      red: ["P6", "P7", "P8", "P9", "P10"],
    };

    for (let index = 0; index < 20; index += 1) {
      const next = shufflePositions(teams);

      expect(next.blue.slice().sort()).toEqual(teams.blue.slice().sort());
      expect(next.red.slice().sort()).toEqual(teams.red.slice().sort());
      expect(next.blue).not.toEqual(teams.blue);
      expect(next.red).not.toEqual(teams.red);
    }

    expect(shufflePositions({ blue: ["P1"], red: ["P2", "P3"] })).toEqual({
      blue: ["P1"],
      red: ["P3", "P2"],
    });
  });
});
