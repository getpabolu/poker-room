# Poker room: specification

A shared web app for a home Texas hold'em game. Cards are real and dealt at the table; the app replaces chips. It tracks players, buy-ins, blinds, bets, pots and winners, and every phone sees the same game live.

Live at https://getpabolu.github.io/poker-room/

## Goals

- One link for the whole group. No accounts, no passwords, no Claude at runtime.
- Works in phone browsers on Android and iPhone, in portrait, with large tap targets.
- Free to run (GitHub Pages + Firebase Realtime Database on the free Spark plan).

## Roles

| Role | Who | Can do |
|---|---|---|
| Coordinator | Whoever set up the room (Siva) | Add and delete names, start and end games, set buy-in and blinds, deal each hand, act for any player, enter board and shown cards, pay pots, rebuy, remove players, undo, reset the room, turn on read-aloud |
| Player | Anyone who taps their name | Act on their own turn, mark themselves away or back, leave between hands, enter their own shown cards at showdown, view the summary |

Identity is a name button. There is no login: anyone with the link can tap any name, including the coordinator's. The phone remembers the chosen name (Menu > Switch name to change it).

## Screens and flow

1. **Set up the room** (first visit only): enter your name; you become the coordinator.
2. **Who are you?**: everyone taps their name from the list of buttons.
3. **Lobby** (between games)
   - Coordinator: add names, tap who is playing (tap order = seat order, arrows to reorder; seat 1 deals first), set buy-in and blinds, then *Start game N*.
   - Players: "Waiting for game N", plus past games and their summaries.
4. **Table** (a game is running)
   - Header on every phone: game number, start time, hand number, pot (or blinds between hands). Undo and Menu are in the bottom bar.
   - Street bar: Pre-flop, Flop, Turn, River. Board shows the entered cards.
   - Player list: dealer (D), small blind (SB), big blind (BB), stack, bet this round, tags (You, Away, All in, Folded, Out of chips).
   - Action panel (bottom): on your turn *All in*, *Bet/Raise…*, *Fold*, *Check* or *Call $X*. Others see "Waiting for <name>". The coordinator sees "Acting for <name>" and can act for anyone.
   - Raise panel: amount is the total for the round; minus/plus by one big blind; presets Min, ½ pot, Pot, 2×.
   - Between hands: the coordinator taps *Deal hand N*; the next dealer and blinds are previewed.
5. **Showdown**: board and shown cards are entered, the app names each hand and pre-selects the winner of each pot, and the coordinator taps *Pay*. The coordinator can override by tapping winners (two or more splits the pot).
6. **End game**: everyone sees the final summary; the game goes into Past games and the next game number is offered.

## Poker rules implemented

- No-limit Texas hold'em betting.
- Dealer button moves one seat each hand among players with chips. Small blind is left of the dealer, big blind left of that. With two players the dealer posts the small blind and acts first before the flop.
- Blinds post automatically (a short stack posts what it has and is all in).
- First to act: left of the big blind before the flop, left of the dealer after.
- Check only when nothing is owed. Call matches the current bet (or all the player's chips).
- Minimum raise is the size of the last full raise (at least the big blind). An all-in for less than a full raise does not reopen raising for players who already acted.
- A betting round ends when everyone still able to act has acted and matched the bet. If only one player can still act, the rest of the board is dealt with no more betting ("All in. Deal the rest of the board.").
- Everyone else folds: the last player wins the pot at once.
- **Pots and side pots**: each player's total contribution is tracked. Pots are built in layers from the contributions of players still in; each layer is a main or side pot with its own list of eligible players. Money from folded players stays in the pots. An uncalled bet comes back as a pot only its owner can win.
- Split pots divide evenly; an odd chip goes to the first winner left of the dealer.
- **Hand ranking**: best 5 of 7 cards. Royal/straight flush, four of a kind, full house, flush, straight (ace-low wheel included), three of a kind, two pair, pair, high card, with kickers.

## Money rules (defaults)

| Setting | Default | Notes |
|---|---|---|
| Buy-in | $100 | Set per game by the coordinator |
| Blinds | $1 / $2 | Presets $1/$2, $2/$5, $5/$10, $10/$20, $25/$50, or any amount; can change between hands |
| Rebuys | Up to 2 per player per game | Each equals the buy-in; only when the player is out of chips; done by the coordinator between hands |
| Amounts | Whole dollars | |

Summary per player: buys, amount bought in, current chips, net (+/−). Chips in an unfinished pot count for whoever put them in. *Copy summary* puts it on the clipboard.

## Players stepping away or leaving

- **Away**: the player (or coordinator) taps *Stepped away*. They stay in the rotation, keep posting blinds, and are folded automatically when it's their turn. *Back at the table* undoes it.
- **Leave / Remove**: between hands only. They leave with their chips, and stay in the summary.
- **Add a player mid-game**: coordinator, between hands, from Menu; joins with one buy-in.

## Cards

- **Guided photos (coordinator)**: the app prompts *Capture the flop*, *Capture the turn*, *Capture the river*, and at showdown *Capture <name>'s cards* for each player still in a contested pot. The button opens the phone camera. The photo is shown above the card picker so the dealer can copy the cards. Photos stay on that phone and are never uploaded. *Tap cards instead* skips the photo.
- **Card picker**: tap the rank, then the suit: two taps per card, no scrolling. Cards already on the table are greyed out; if a rank has only one free suit it is added on the first tap. The picker saves by itself once every slot is filled (flop: 6 taps). Tap a card in its slot to take it out.
- Board cards allowed: 0 pre-flop, 3 on the flop, 4 on the turn, 5 on the river or at showdown.
- Players may enter their own shown cards at showdown.
- Automatic reading of cards from photos is not built (free on-phone models are about 85% accurate and would put the repo under the AGPL licence; skipped for now).

## Read-aloud

Coordinator only: Menu > *Read every action aloud on this phone*. Uses the browser's speech (no cost). Announces each hand, blinds, each action, street changes, the next player to act, and the winner. Other phones stay silent. Tapping the toggle also unlocks audio on Android and iPhone; an iPhone on silent may stay quiet.

## Undo

The coordinator can undo the last 20 changes (actions, deals, payouts, rebuys, away changes). Starting or ending a game clears the undo history.

## One-handed use (right thumb)

Everything you tap often sits in the bottom bar, where a right thumb reaches without shifting grip. The top of the screen only shows information.

- **Header**: game number, start time, hand, pot. No buttons.
- **Bottom bar** (always): *Undo* on the left (coordinator only), *Menu* on the right.
- **Action buttons**: two rows. Top row *All in* and *Bet/Raise…*; bottom row *Fold* and *Check/Call* (bottom right, where the thumb rests). All in is kept away from the resting spot so it isn't tapped by accident.
- **Raise panel**: presets on top, then minus/plus, then *Back* and *Raise to $X* at the bottom right.
- **Guided photo prompts** (*Capture the flop*, etc.) appear in the bottom bar, above the action buttons, with *Tap cards instead* beside them.
- **Card picker, menus and player options** open as sheets from the bottom; the card picker puts the suits and *Save* lowest.
- **Lobby**: *Start game N* is pinned to the bottom bar.
- Buttons are at least 44 px tall; the main ones 56 to 62 px.

## Live sync and data

- **Hosting**: static files on GitHub Pages from this repo (`index.html`, `config.js`).
- **Database**: Firebase Realtime Database `poker-room-6c46c`, Singapore. Address in `config.js`.
- **Access**: plain REST over HTTPS. Phones listen with a live stream (EventSource) to `/rooms/<room>/state` and also re-read every 15 seconds as a safety net.
- **Document** `/rooms/main`:
  - `rev`: number, increases by exactly 1 on every save.
  - `state`: the whole room as a JSON string (coordinator name, roster, default stakes, game number, current game, past games).
  - `undo`: JSON string array of up to 20 earlier states.
  - `at`: save time.
- **Concurrency**: every change is read, applied and written back with `rev + 1`. The database rules refuse a write whose `rev` is not exactly one more than the stored one, so two phones acting at once can't overwrite each other; the loser re-reads and tries again, and a stale action ("the table moved on") is dropped. Phones ignore a late update older than what they show.
- **Rules** (`database.rules.json`): only `/rooms/<room>` is readable and writable, and only with the `rev` check. Anyone with the database address can read or change a room.
- **Test rooms**: `?room=<name>` on the link uses a separate room (used for testing; `selftest2` exists).
- **Game state** (inside `state.game`): players (id, name, stack, buys, away, removed), dealer seat, hand number, settings, the current hand (street, order, bets this round, total contributions, folded, all-in, acted, current bet, minimum raise, player to act, board, shown cards, log) and the last result.

## Limits

- No authentication; trust the group with the link.
- Needs internet on every phone (the coordinator's phone hosts nothing; the database does).
- Free Firebase plan: 100 simultaneous connections, 1 GB stored, 10 GB downloaded a month: far above a home game.
- Photos are not stored (Firebase Storage would need the paid Blaze plan).
- One room per link (`main`).

## Files

- `index.html`: the whole app (engine and screens).
- `config.js`: the database address.
- `database.rules.json`: database rules to paste into Firebase > Realtime Database > Rules.
- `SPEC.md`: this document.
