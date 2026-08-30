#!/usr/bin/env python3
"""Generate two random 5-player League of Legends teams from a list of names."""

import argparse
import sys
from pathlib import Path

from lol_teams import build_teams, normalize_players


def parse_names(args: argparse.Namespace) -> list[str]:
    names: list[str] = []

    if args.file:
        text = Path(args.file).read_text(encoding="utf-8")
        names.extend(text.splitlines())

    names.extend(args.names)

    if not names and not sys.stdin.isatty():
        names.extend(line for line in sys.stdin)

    return normalize_players(names)


def load_setup_text(args: argparse.Namespace) -> str:
    if args.file:
        return Path(args.file).read_text(encoding="utf-8")
    if args.names:
        return "\n".join(args.names)
    return ""


def print_teams(team_a: list[str], team_b: list[str]) -> None:
    print("\n=== League of Legends Teams ===\n")
    for label, team in (("Team 1 (Blue)", team_a), ("Team 2 (Red)", team_b)):
        print(label)
        for i, player in enumerate(team, start=1):
            print(f"  {i}. {player}")
        print()


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Split 10 players into two random 5v5 LoL teams."
    )
    parser.add_argument(
        "names",
        nargs="*",
        help="Player names (provide exactly 10 total across args, file, or stdin).",
    )
    parser.add_argument(
        "-f",
        "--file",
        help="Text file with one player name per line.",
    )
    parser.add_argument(
        "-s",
        "--seed",
        type=int,
        help="Random seed for reproducible teams.",
    )
    parser.add_argument(
        "--tui",
        action="store_true",
        help="Launch the interactive terminal UI.",
    )
    args = parser.parse_args()

    if args.tui:
        from lol_teams import validate_players
        from tui import run_tui

        if args.names or args.file or not sys.stdin.isatty():
            try:
                players = parse_names(args)
                validate_players(players)
            except (ValueError, OSError) as exc:
                print(f"Error: {exc}", file=sys.stderr)
                return 1
            run_tui(players=players)
        else:
            run_tui()
        return 0

    try:
        names = parse_names(args)
        team_a, team_b = build_teams(names, seed=args.seed)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    except OSError as exc:
        print(f"Error reading file: {exc}", file=sys.stderr)
        return 1

    print_teams(team_a, team_b)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
