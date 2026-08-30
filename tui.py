#!/usr/bin/env python3
"""Terminal UI for LoL team randomizer."""

from __future__ import annotations

from pathlib import Path

from textual import on
from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.containers import Horizontal, Vertical
from textual.screen import Screen
from textual.widgets import Button, Footer, Header, Static, TextArea

from lol_teams import TOTAL_PLAYERS, TeamRandomizer, build_teams, normalize_players, validate_players

DEFAULT_PLAYERS_FILE = Path.cwd() / "players.txt"


class TeamPanel(Static):
    def __init__(self, title: str, accent: str) -> None:
        super().__init__(classes="team-panel")
        self.panel_title = title
        self.accent = accent
        self.set_players(None)

    def set_players(self, players: list[str] | None) -> None:
        lines = [f"[bold {self.accent}]{self.panel_title}[/]", ""]
        if players:
            for index, player in enumerate(players, start=1):
                lines.append(f"  {index}. {player}")
        else:
            lines.append("[dim]Press [bold]r[/] or [bold]Enter[/] to generate[/]")
        self.update("\n".join(lines))


class SetupScreen(Screen):
    BINDINGS = [Binding("escape", "app.quit", "Quit")]

    DEFAULT_CSS = """
    SetupScreen {
        align: center middle;
    }

    #setup {
        width: 70;
        height: auto;
        max-height: 90%;
        border: tall #30363d;
        background: #161b22;
        padding: 1 2;
    }

    #setup-title {
        text-style: bold;
        color: #58a6ff;
        margin-bottom: 1;
    }

    #setup-help {
        color: #8b949e;
        margin-bottom: 1;
    }

    #player-input {
        height: 16;
        margin-bottom: 1;
        border: round #30363d;
        background: #0d1117;
    }

    #setup-status {
        margin-bottom: 1;
    }

    #setup-status.error {
        color: #f85149;
    }

    #setup-actions Button {
        margin-right: 1;
    }
    """

    def __init__(self, initial_text: str = "") -> None:
        super().__init__()
        self.initial_text = initial_text

    def compose(self) -> ComposeResult:
        with Vertical(id="setup"):
            yield Static("Player List", id="setup-title")
            yield Static(
                f"Enter exactly {TOTAL_PLAYERS} names, one per line, then continue.",
                id="setup-help",
            )
            yield TextArea(self.initial_text, id="player-input")
            yield Static("", id="setup-status")
            with Horizontal(id="setup-actions"):
                yield Button("Continue", variant="primary", id="continue-btn")
                yield Button("Quit", id="quit-btn")

    def on_mount(self) -> None:
        self.query_one("#player-input", TextArea).focus()

    def _players_from_input(self) -> list[str]:
        text = self.query_one("#player-input", TextArea).text
        return normalize_players(text.splitlines())

    def _set_status(self, message: str, error: bool = False) -> None:
        status = self.query_one("#setup-status", Static)
        status.update(message)
        status.set_class(error, "error")

    def _continue(self) -> None:
        players = self._players_from_input()
        try:
            validate_players(players)
        except ValueError as exc:
            self._set_status(str(exc), error=True)
            return

        self.app.switch_players(players)

    @on(Button.Pressed, "#continue-btn")
    def press_continue(self) -> None:
        self._continue()

    @on(Button.Pressed, "#quit-btn")
    def press_quit(self) -> None:
        self.app.exit()


class TeamsScreen(Screen):
    BINDINGS = [
        Binding("r", "randomize", "Generate", priority=True),
        Binding("enter", "randomize", "Generate", show=False),
        Binding("q", "app.quit", "Quit"),
    ]

    DEFAULT_CSS = """
    TeamsScreen {
        background: #0d1117;
    }

    #layout {
        height: 1fr;
        padding: 1 2;
    }

    #roster-panel, #teams-panel {
        width: 1fr;
        border: tall #30363d;
        background: #161b22;
        padding: 1 2;
    }

    .section-title {
        text-style: bold;
        color: #58a6ff;
        margin-bottom: 1;
    }

    #roster-list {
        height: 1fr;
        border: round #30363d;
        background: #0d1117;
        padding: 1 2;
    }

    #teams-row {
        height: 1fr;
        margin-top: 1;
    }

    .team-panel {
        width: 1fr;
        height: 1fr;
        border: round #30363d;
        background: #0d1117;
        padding: 1 2;
        margin: 0 1;
    }

    #status {
        color: #8b949e;
        margin-top: 1;
    }

    #status.success {
        color: #3fb950;
    }
    """

    def __init__(self, players: list[str]) -> None:
        super().__init__()
        self.players = players
        self.randomizer = TeamRandomizer(players)
        self.roll_count = 0
        self.blue_panel = TeamPanel("Team 1 — Blue", "dodger_blue1")
        self.red_panel = TeamPanel("Team 2 — Red", "red1")

    def on_mount(self) -> None:
        self.action_randomize()

    def compose(self) -> ComposeResult:
        roster_lines = "\n".join(f"  {i}. {name}" for i, name in enumerate(self.players, start=1))
        yield Header(show_clock=False)
        with Horizontal(id="layout"):
            with Vertical(id="roster-panel"):
                yield Static("Player Pool", classes="section-title")
                yield Static(roster_lines, id="roster-list")
            with Vertical(id="teams-panel"):
                yield Static("Teams", classes="section-title")
                with Horizontal(id="teams-row"):
                    yield self.blue_panel
                    yield self.red_panel
                yield Static(
                    "Press [bold]r[/] or [bold]Enter[/] for a new split.",
                    id="status",
                )
        yield Footer()

    def action_randomize(self) -> None:
        result = self.randomizer.roll()
        self.blue_panel.set_players(result.blue)
        self.red_panel.set_players(result.red)

        self.roll_count += 1
        status = self.query_one("#status", Static)
        status.remove_class("success")

        if result.history_reset:
            message = (
                f"All {self.randomizer.max_splits} splits seen — history cleared. "
                f"Press [bold]r[/] for another fresh split."
            )
        elif self.roll_count == 1:
            message = (
                f"Fresh split! {result.remaining} unique combinations left. "
                "Press [bold]r[/] or [bold]Enter[/] to shuffle again."
            )
        else:
            message = (
                f"New split — different from all previous! "
                f"{result.remaining} unique combinations left. Keep rolling!"
            )

        status.update(message)
        status.add_class("success")


class LoLRandomizerApp(App):
    CSS = """
    Screen {
        background: #0d1117;
    }
    """

    BINDINGS = [Binding("q", "quit", "Quit")]

    SCREENS = {
        "setup": SetupScreen,
        "teams": TeamsScreen,
    }

    def __init__(self, players: list[str] | None = None, setup_text: str = "") -> None:
        super().__init__()
        self.players = players
        self.setup_text = setup_text

    def on_mount(self) -> None:
        if self.players:
            self.push_screen(TeamsScreen(self.players))
        else:
            self.push_screen(SetupScreen(initial_text=self.setup_text))

    def switch_players(self, players: list[str]) -> None:
        self.players = players
        self.switch_screen(TeamsScreen(players))


def run_tui(players: list[str] | None = None, setup_text: str = "") -> None:
    LoLRandomizerApp(players=players, setup_text=setup_text).run()


def load_default_players() -> list[str] | None:
    if not DEFAULT_PLAYERS_FILE.is_file():
        return None

    players = normalize_players(DEFAULT_PLAYERS_FILE.read_text(encoding="utf-8").splitlines())
    validate_players(players)
    return players


def main() -> None:
    try:
        run_tui(players=load_default_players())
    except (ValueError, OSError) as exc:
        raise SystemExit(f"Error loading {DEFAULT_PLAYERS_FILE.name}: {exc}") from exc


if __name__ == "__main__":
    main()
