"""Core team randomization logic."""

from __future__ import annotations

import random
import secrets
from dataclasses import dataclass
from itertools import combinations
from math import comb

TEAM_SIZE = 5
TOTAL_PLAYERS = TEAM_SIZE * 2


def normalize_players(names: list[str]) -> list[str]:
    seen: set[str] = set()
    unique: list[str] = []
    for raw in names:
        name = raw.strip()
        if name and name not in seen:
            seen.add(name)
            unique.append(name)
    return unique


def validate_players(names: list[str]) -> None:
    if len(names) != TOTAL_PLAYERS:
        raise ValueError(
            f"Expected exactly {TOTAL_PLAYERS} unique players, got {len(names)}."
        )


def max_unique_splits(
    total: int = TOTAL_PLAYERS, team_size: int = TEAM_SIZE
) -> int:
    return comb(total, team_size) // 2


def split_key(blue: list[str], red: list[str]) -> tuple[tuple[str, ...], tuple[str, ...]]:
    teams = (tuple(sorted(blue)), tuple(sorted(red)))
    return tuple(sorted(teams))


def all_splits(players: list[str]) -> list[tuple[tuple[str, ...], tuple[str, ...]]]:
    validate_players(players)
    names = sorted(players)
    unique: dict[tuple[tuple[str, ...], tuple[str, ...]], tuple[tuple[str, ...], tuple[str, ...]]] = {}

    for blue in combinations(names, TEAM_SIZE):
        red = tuple(player for player in names if player not in blue)
        key = split_key(list(blue), list(red))
        if key not in unique:
            unique[key] = (blue, red)

    return list(unique.values())


def _shuffle(players: list[str], rng: random.Random) -> list[str]:
    shuffled = players[:]
    rng.shuffle(shuffled)
    return shuffled


def build_teams(
    names: list[str],
    seed: int | None = None,
    *,
    avoid: set[tuple[tuple[str, ...], tuple[str, ...]]] | None = None,
) -> tuple[list[str], list[str]]:
    validate_players(names)

    rng: random.Random = random.Random(seed) if seed is not None else secrets.SystemRandom()
    attempts = max_unique_splits() if avoid else 1

    for _ in range(attempts):
        shuffled = _shuffle(names, rng)
        blue = shuffled[:TEAM_SIZE]
        red = shuffled[TEAM_SIZE:]
        key = split_key(blue, red)
        if avoid is None or key not in avoid:
            return blue, red

    shuffled = _shuffle(names, rng)
    return shuffled[:TEAM_SIZE], shuffled[TEAM_SIZE:]


@dataclass
class RollResult:
    blue: list[str]
    red: list[str]
    remaining: int
    history_reset: bool = False


class TeamRandomizer:
    """Shuffle through every possible team split before repeating."""

    def __init__(self, players: list[str]) -> None:
        validate_players(players)
        self.players = players
        self.all = all_splits(players)
        self.max_splits = len(self.all)
        self.rng = secrets.SystemRandom()
        self.deck: list[tuple[tuple[str, ...], tuple[str, ...]]] = []
        self._reshuffle_deck()

    def _reshuffle_deck(self) -> None:
        self.deck = self.all[:]
        self.rng.shuffle(self.deck)

    def roll(self) -> RollResult:
        history_reset = False
        if not self.deck:
            self._reshuffle_deck()
            history_reset = True

        blue, red = self.deck.pop()
        if self.rng.random() < 0.5:
            blue, red = red, blue

        return RollResult(
            blue=list(blue),
            red=list(red),
            remaining=len(self.deck),
            history_reset=history_reset,
        )
