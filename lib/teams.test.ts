import { describe, expect, it } from "vitest";
import { allSplits, getValidationMessage, MAX_SPLITS, normalizePlayers, SplitDeck } from "./teams";

const players = Array.from({ length: 10 }, (_, index) => `Player ${index + 1}`);

describe("team randomization", () => {
  it("normalizes empty and duplicate player names", () => {
    expect(normalizePlayers([" Ana ", "", "ana", "Bob"])).toEqual(["Ana", "Bob"]);
    expect(getValidationMessage([...players.slice(0, 9), players[0]])).toBe(
      "Player names must be unique",
    );
    expect(getValidationMessage([...players, "Player 11"])).toBe("Deselect 1 player");
  });

  it("builds every unique split once", () => {
    const signatures = allSplits(players).map(([blue, red]) =>
      [blue.slice().sort().join(","), red.slice().sort().join(",")].sort().join("|"),
    );

    expect(signatures).toHaveLength(MAX_SPLITS);
    expect(new Set(signatures)).toHaveLength(MAX_SPLITS);
  });

  it("deals valid teams without repeating a matchup", () => {
    const deck = new SplitDeck(players);
    const signatures = new Set<string>();

    for (let index = 0; index < MAX_SPLITS; index += 1) {
      const { blue, red, reset } = deck.draw();
      const signature = [blue.slice().sort().join(","), red.slice().sort().join(",")]
        .sort()
        .join("|");

      expect(blue).toHaveLength(5);
      expect(red).toHaveLength(5);
      expect(reset).toBe(false);
      expect(signatures.has(signature)).toBe(false);
      signatures.add(signature);
    }

    expect(deck.draw().reset).toBe(true);
  });
});
