# Poker Buddy: specification

Poker Buddy (repo and link still named poker-room) is a shared web app for a home Texas hold'em game. Cards are real and dealt at the table; the app replaces chips. It tracks players, buy-ins, blinds, bets, pots and winners, and every phone sees the same game live.

Live at https://getpabolu.github.io/poker-room/

## How changes are made (tiers)

Every part of this spec has a tier. The tier decides how a change to it is handled.

| Tier | What it covers | Before changing |
|---|---|---|
| **Foundational** | What the app is and the rules money depends on | Propose the change and wait for Siva's confirmation |
| **Middle** | How the game flows and what each screen does | Make the change, then tell Siva |
| **Surface** | Look, wording, sizes, small layout details | Just do it, and record it in this spec |

| Section | Tier |
|---|---|
| Goals | Foundational |
| Roles | Foundational |
| Poker rules implemented | Foundational |
| Money rules: what a buy-in is, buy-ins allowed and the extra buy-in, how the summary counts | Foundational |
| Money rules: default amounts | Middle |
| Players stepping away or leaving | Foundational |
| Live sync and data | Foundational |
| Limits (no login, free plan, no stored photos) | Foundational |
| Screens and flow | Middle |
| Cards (enter prompts, card picker, suggested winners) | Middle |
| Read-aloud | Middle |
| New version notice | Middle |
| Undo | Middle |
| One-handed use: what sits in the thumb zone | Middle |
| One-handed use: exact sizes and order of buttons | Surface |
| Colours, fonts, wording, labels, spacing | Surface |
| Design decisions log | Record (updated with every change) |

The Foundational list above was confirmed by Siva on Dec 30, 2026. The new storage format (v3, below) was confirmed by Siva on Jan 1, 2027.

## Goals · Foundational

- One link for the whole group. No accounts, no passwords, no Claude at runtime.
- Works in phone browsers on Android and iPhone, in portrait, with large tap targets.
- Free to run (GitHub Pages + Firebase Realtime Database on the free Spark plan).

## Roles · Foundational

| Role | Who | Can do |
|---|---|---|
| Coordinator | A role on one phone, not a seat. Whoever set up the room, or taps *I'm running the game*. They may also be one of the players (for example rose), or not play at all | Add and delete names, start and end games, set buy-in and blinds, deal each hand, act for any player, enter board and shown cards, pay pots, rebuy, remove players, undo, reset the room, turn on read-aloud |
| Co-host | Any seated player the coordinator (or another host) makes a co-host. Decided by Siva on Jan 1, 2027 | Everything the coordinator can do, on their own phone |
| Player | Anyone who taps their name | Queue an action ahead of their turn, act on their own turn, mark themselves away or back, leave between hands, enter their own shown cards at showdown, view the summary |

Identity is a name button. There is no login: anyone with the link can tap any name, or tap *I'm running the game* (it asks to confirm). The phone remembers the choice (Menu > Switch name, or *Change who you are* for the coordinator).

**Hosts (Siva's decision, Jan 1, 2027):** any host can tap a seated player and choose *Make co-host*, or *Remove as host* for anyone on the host list, including themselves, as long as at least one host remains. The host list is stored in the room as `hosts` (player names). The coordinator phone counts as a host on its own when it isn't playing; when it plays as a name, that name must stay on the list for the phone to keep its controls. Menu shows who the hosts are.

The coordinator never gets a seat for the role itself. If they play, they are linked to their player name (`coordAs`): their seat sits at the bottom of their table, they act as that player on their turn, and they keep the coordinator controls. If they don't play, their phone shows seat 1 at the bottom and they can still act for anyone.

## Screens and flow · Middle

1. **Set up the room** (first visit only): the person running the game creates it. They can type their player name if they also play, or leave it empty. Creating the room doesn't add a seat.
2. **Who are you?**: everyone taps their name from the list of buttons. Below the names, *I'm running the game* makes that phone the coordinator, which then asks *Are you playing too?* (tap your name or *I'm not playing*).
3. **Lobby** (between games)
   - Coordinator: pick the currency, **$** or **₹** (symbols only; $ is selected at the start of every game, and the Start button says which one, as in *Start game 3 with 7 players in $*, so the host confirms it by starting). Then add names, tap who is playing (tap order = seat order, arrows to reorder; seat 1 deals first), set the buy-in amount, how many buy-ins each player may use, and the blinds, then *Start game N*.
   - Players: "Waiting for game N", plus past games and their summaries.
4. **Table** (a game is running)
   - Header on every phone: the PB logo, pot (or blinds between hands), with *Hand N · Game N · since h:mm*, and the Menu icon on the right. The coordinator's Undo is at the table's bottom-left.
   - **Hand log**: *This hand so far* is a small link at the top right, above the table. Opening it slides the table down to show the actions in a panel (scrolled to the newest); closing it slides the table back up. Between hands it shows the last hand's actions as *Hand N*.
   - **Oval table**: players sit around a drawn poker table in seat order. Your own seat is always at the bottom, nearest your thumb (the coordinator sees seat 1 at the bottom if not playing). Seats are kept fully inside the screen, badges included, on narrow phones. Each seat shows the name, stack, a D/SB/BB marker, and a tag (Away, All in, Folded, Out of chips). The player to act has a gold ring. Bets this round sit as gold chips between the seat and the middle.
   - **Middle of the table**: the street (Pre-flop, Flop, Turn, River, Showdown) and the board cards. The coordinator taps the board to enter cards.
   - **Controls**: no fixed card or panel. A single line ("Your turn · $4 to call · stack $96" or "Waiting for Ravi") and, on your turn, one row of four buttons at the bottom edge.
   - Action panel (bottom): on your turn *All in*, *Bet/Raise…*, *Fold*, *Check* or *Call $X*. Others see "Waiting for <name>". The coordinator sees a folded "Action on <name>" line and can open it to act for anyone.
   - **Cards dealt check**: when a betting round ends and the hand moves to the flop, turn or river, nobody can act until the coordinator confirms the cards are on the table. The coordinator's phone shows *Flop dealt?* (or *Turn* / *River*) with one gold button, *Flop dealt*. Tapping it logs "Flop dealt" in the hand; entering the cards stays optional (see Cards). Other phones show "Waiting for the flop". There is no check when everyone is all in and the rest of the board is run out. Undo brings the check back.
   - Raise panel: amount is the total for the round; minus/plus by one big blind; presets Min, ½ pot, Pot, 2×.
   - **Queue your action ahead of your turn** (players in the hand, on their own phone): while someone else is acting, or while the host is dealing the next street, three buttons show under "Waiting for…": *Check/Fold*, *Check* (or *Call $X* when there's a bet to you) and *Fold*. Tap one to queue it, tap it again to cancel, or tap another to change it, any time before your turn. When your turn comes it plays at once. Rules: *Check/Fold* checks if checking is free and otherwise folds; *Check* plays only if checking is still free; *Call $X* plays only if the amount to call is still exactly $X; *Fold* always folds. If the bet changed so a queued Check or Call no longer fits, it is dropped, your phone says so, and you choose on your turn. A queued action lasts for one street. No one else's phone shows what you queued. Raises can't be queued. If one player's action sets off queued actions, one Undo takes back all of them.
   - Between hands: the coordinator taps *Deal hand N*; the next dealer and blinds are previewed.
5. **Showdown**: board and shown cards are entered, the app names each hand and pre-selects the winner of each pot, and the coordinator taps *Pay*. The coordinator can override by tapping winners (two or more splits the pot).
6. **End game**: everyone sees the final summary; the game goes into Past games and the next game number is offered.

## Poker rules implemented · Foundational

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

## Money rules (defaults) · Foundational rules, Middle defaults

| Setting | Default | Notes |
|---|---|---|
| Buy-in | $100 | Set per game by the coordinator |
| Blinds | $1 / $2 | Presets $1/$2, $2/$5, $5/$10, $10/$20, $25/$50, or any amount; can change between hands |
| Buy-ins allowed | 3 per player (the first plus 2 more) | The coordinator picks 1 to 5 when starting each game. Each buy-in equals the buy-in amount; a player buys in again only when out of chips, between hands, through the coordinator |
| Extra buy-in | 1 per player, during the game | Only the coordinator can allow it, from the player's options (tap their seat), once the player has used all their buy-ins. It isn't shown on the table, to keep it clean |
| Amounts | Whole dollars | |

Summary per player: buys, amount bought in, current chips, net (+/−). Chips in an unfinished pot count for whoever put them in. *Copy summary* puts it on the clipboard.

## Players stepping away or leaving · Foundational

- **Away**: the player (or coordinator) taps *Stepped away*. They stay in the rotation, keep posting blinds, and are folded automatically when it's their turn. *Back at the table* undoes it.
- **Leave / Remove**: between hands only. They leave with their chips, and stay in the summary.
- **Add a player mid-game**: coordinator, between hands, from Menu; joins with one buy-in.

## Cards · Middle

- **Entering cards is optional** (Siva, Jan 1, 2027): on a host's phone the empty board slots for the current street glow gold. Tapping the board opens the card picker; the host can ignore it and play goes on. There is no Enter button in the bottom bar. At showdown, *Enter <name>'s cards* buttons sit with the winner picker and are optional too (winners can be picked by hand). No camera (dropped on Jan 1, 2027).
- **Card picker**: tap the rank, then the suit: two taps per card, no scrolling. Cards already on the table are greyed out; if a rank has only one free suit it is added on the first tap. The picker saves by itself once every slot is filled (flop: 6 taps). Tap a card in its slot to take it out.
- Board cards allowed: 0 pre-flop, 3 on the flop, 4 on the turn, 5 on the river or at showdown.
- Players may enter their own shown cards at showdown.
- Automatic reading of cards from photos is not built (free on-phone models are about 85% accurate and would put the repo under the AGPL licence; skipped for now).

## Read-aloud · Middle

Coordinator only: Menu > *Read every action aloud on this phone*. Uses the browser's speech (no cost). Announces each hand, blinds, each action, street changes, the next player to act, and the winner. Other phones stay silent. Tapping the toggle also unlocks audio on Android and iPhone; an iPhone on silent may stay quiet.

## Design decisions

| Date | Decision | Why |
|---|---|---|
| Dec 30 | Shared web app on GitHub Pages + Firebase, not a Claude page | Friends don't use Claude; must work for anyone with the link |
| Dec 30 | No login; tap your name | Group asked for no authentication |
| Dec 30 | Coordinator deals, pays and can act for anyone | One person runs the game; a dead phone shouldn't stop play |
| Dec 30 | Away players keep posting blinds and auto-fold | Matches the group's house rule |
| Jan 1 | Keep the standard minimum raise (a raise adds at least the last bet or raise), not 2× the current bet | Siva chose the standard Texas hold'em rule |
| Dec 30 | Photos stay on the phone; cards are tapped in | Free plan can't store photos; automatic reading skipped (about 85% accurate, AGPL licence) |
| Dec 30 | Card picker: rank, then suit; saves itself when full | Fewest taps, no scrolling (flop in 6 taps) |
| Dec 30 | App suggests winners; coordinator confirms Pay | Avoid paying the wrong player on a mistyped card |
| Dec 30 | Read-aloud on the coordinator's phone only | One speaker at the table, others stay quiet |
| Dec 30 | Controls in the bottom thumb zone, header is information only | One-handed use, right thumb |
| Dec 30 | Players around an oval table; your seat at the bottom | Easier to follow than a list; matches the real table |
| Dec 30 | No fixed card behind the buttons; one row of four | Keeps the table visible; less clutter |
| Dec 30 | Host picks buy-ins allowed (1 to 5) per game, plus 1 extra per player | Flexible house rules; the extra is hidden in player options |
| Dec 30 | Coordinator is a role, not a seat; they may be linked to one player or not play | A typed room-setup name ("wed-game2") had become a seat by mistake |
| Dec 30 | Kept: "This hand so far", Undo and Menu as they are | Confirmed as good calls |
| Jan 1 | Faster saves: show at once, save small updates, check every 2 s (data format v3) | Each tap read and wrote the whole room with 20 undo copies; another player's move took about 8 s to show on Firefox for Android. Siva confirmed the storage change |
| Jan 1 | Camera button dropped; *Enter the flop* etc. open the card picker | Siva's request |
| Jan 1 | Slim header: pot, then *Hand · Game · since*; pot not repeated on the table | Save space at the top |
| Jan 1 | Undo and Menu as icons | Siva's request |
| Jan 1 | Game currency: $ or ₹, shown as the symbol; $ by default and confirmed on the Start button; changeable from Menu mid-game since it's display only | Siva's request |
| Jan 1 | PB logo in the app bar; hand log moved to the top right, table slides down when it opens; seats kept inside the screen | Siva's request; the SB badge was cut off at the edge |
| Jan 1 | Card entry optional: board glows gold for hosts, no Enter button | Siva didn't want to be pushed to enter cards |
| Jan 1 | Co-hosts: any seated player can be made a host; at least one host always remains | Siva's decision (Roles, Foundational) |
| Jan 1 | Players can queue Check/Fold, Check, Call $X or Fold before their turn | Saves time at the table; Siva's request |
| Jan 1 | Performance fixes confirmed in live play | Siva |
| Jan 1 | Coordinator confirms the flop, turn and river were dealt before anyone acts | Siva's request; keeps the app in step with the real table |
| Jan 1 | Menu moved to the top bar; Undo to the bottom-left corner of the table | Frees the bottom row; Siva chose bottom-left for Undo |
| Jan 1 | Coordinator's buttons for others folded into *Action on <name>* | Less clutter; own turn stays open |
| Jan 1 | *New version, tap to reload* notice | Nobody keeps an old copy |
| Jan 1 | Every future update raises the version so the gold reload bar shows; checked by `npm test` | Siva's standing rule |
| Jan 1 | Renamed Poker Buddy with a PB icon; repo and link stay poker-room | Siva kept the link |
| Jan 1 | Bottom bar fixed and the table sized above it | The bottom seat was hidden behind the controls |
| Dec 30 | Spec split into Foundational, Middle and Surface tiers; Foundational list confirmed by Siva | Siva confirms Foundational changes first, hears about Middle changes, and Surface changes are just documented |

## Undo · Middle

The coordinator can undo the last 20 changes (actions, deals, payouts, rebuys, away changes). Starting or ending a game clears the undo history.

## One-handed use (right thumb) · Middle, sizes Surface

Everything you tap often sits in the bottom bar, where a right thumb reaches without shifting grip. The top of the screen shows information, plus the Menu icon.

- **Header (top app bar)**, slim: the round PB logo on the left, then the pot in bold (blinds between hands), with fine print *Hand N · Game N · since 10:54 PM*. The pot is not repeated in the table centre. The three-line Menu icon sits at its right end.
- **Undo** (coordinator only): a round arrow icon in the bottom-left corner of the table, well away from Call/Check on the bottom right.
- **Bottom bar** (fixed to the bottom edge): only the prompts and action buttons (or Deal, Pay, Start game). The table is sized to fit above it, so no seat hides behind it.
- **Action buttons**: one row along the bottom edge: *All in*, *Bet/Raise…*, *Fold*, *Check/Call*. Check/Call is bottom right, where the thumb rests; All in is at the far left so it isn't tapped by accident. No fixed card behind them: the table shows through above.
- **Your seat** is at the bottom of the table, so the seat you tap most is closest.
- **Raise panel**: presets on top, then minus/plus, then *Back* and *Raise to $X* at the bottom right.
- **Card entry** has no button in the bottom bar; the board glows gold for hosts instead.
- **Currency** can be switched between $ and ₹ from Menu at any time, by a host. It only changes the symbol shown; amounts stay the same numbers.
- **Queued actions**: three buttons in the bottom bar while you wait for your turn.
- **Coordinator acting for others**: one folded line *Action on <name> · $X to call*; tap it to open that player's buttons. When it is the coordinator's own seat's turn, *Your turn* shows with the buttons open.
- **Card picker, menus and player options** open as sheets from the bottom; the card picker puts the suits and *Save* lowest.
- **Lobby**: *Start game N* is pinned to the bottom bar.
- Buttons are at least 44 px tall; the main ones 56 to 62 px.

## New version notice · Middle

`version.txt` holds the version of the live app. Each open page checks it every minute and when brought back to the front; if it differs from its own, a gold bar *New version ready. Tap to reload* shows under the header. Updates are built on a separate branch and moved to main between games.

**Standing rule (Siva, Jan 1, 2027):** every future update to the app must bring up the gold reload bar on phones that are already open, so players move to the latest version.

Release checklist, for every change to `index.html`:
1. Raise `APP_VERSION` in `index.html` (format `YYYY-MM-DD.N`).
2. Put the same value in `version.txt`.
3. `npm test` checks that the two match, and fails if they don't.
4. Merge to main, then check in a test room that a page left open on the old version shows the gold bar.

A change only to the docs (`SPEC.md`, `TEST-SCENARIOS.md`) needs no new version.

## Live sync and data · Foundational

- **Hosting**: static files on GitHub Pages from this repo (`index.html`, `config.js`).
- **Database**: Firebase Realtime Database `poker-room-6c46c`, Singapore. Address in `config.js`.
- **Access**: plain REST over HTTPS. Phones listen with a live stream (EventSource) to `/rooms/<room>/state`, and also read the tiny `/rooms/<room>/rev` every 2 seconds (10 seconds when the page is in the background), fetching the state only when it has changed. Some phones (seen on Firefox for Android) don't get the stream, so the 2-second check keeps them close.
- **Performance (confirmed in live play):** Siva confirmed on Jan 1, 2027 that the faster saves and 2-second check fixed the slowness seen on Dec 31.
- **Saving**: the phone that acts shows the result straight away, then saves. Each save is a small update (PATCH) of `rev`, `state`, one new undo entry and the removal of the oldest, not the whole room. Saves from one phone run one after another.
- **Document** `/rooms/main`:
  - `rev`: number, increases by exactly 1 on every save.
  - `state`: the whole room as a JSON string: `v` (2), `_sv` (3, the storage version), `_rev` (same as `rev`), `coord` (room is set up), `coordAs` (the player the coordinator plays as, or null), roster, default stakes, game number, current game, past games.
  - Which phone is the coordinator is stored on that phone only.
  - Rooms made before this change (`v` 1, coordinator stored as a name): the phone that used that name becomes the coordinator and is asked who they really are. A seat already created for that name in a running game stays until the coordinator removes it between hands, so no chips are lost.
  - `undo`: up to 20 earlier states, each under its own key `u000000123` (the save number it was made at, padded so keys sort). Undo reads only the last key and deletes it.
  - Rooms saved before Jan 1, 2027 (undo as one JSON text list, no `_sv`): read as before. The first save from the new page converts the room once with a full write, keeping the last undo states, the game and all stacks. Older pages still open on a phone show "Not connected" after that until reloaded.
  - `at`: save time.
- **Concurrency**: every change is read, applied and written back with `rev + 1`. The database rules refuse a write whose `rev` is not exactly one more than the stored one, so two phones acting at once can't overwrite each other; the loser re-reads and tries again, and a stale action ("the table moved on") is dropped. Phones ignore a late update older than what they show.
- **Rules** (`database.rules.json`): only `/rooms/<room>` is readable and writable, and only with the `rev` check. Anyone with the database address can read or change a room.
- **Test rooms**: `?room=<name>` on the link uses a separate room (used for testing; `selftest2` exists).
- Game setting `cfg.cur` (added Jan 1, 2027, optional): `$` or `₹`. Games without it show $. The engine still writes $ in hand logs and results; each phone shows the game's symbol in their place. Read-aloud says rupees or dollars.
- Room field `hosts` (added Jan 1, 2027, optional): player names who are hosts. Rooms without it treat `coordAs` as the only named host.
- Hand fields `pre` and `preDrop` (added Jan 1, 2027, optional): queued actions by player id (`{t, amt, street}`), and the ones dropped because the bet changed.
- **Game state** (inside `state.game`), hand field `dealt` (added Jan 1, 2027, optional): which streets the coordinator confirmed as dealt, e.g. `{"1":true}`. Older saved hands simply lack it; a hand already on the flop when this ships asks for one confirmation.
- **Game state** (inside `state.game`): players (id, name, stack, buys, away, removed), dealer seat, hand number, settings, the current hand (street, order, bets this round, total contributions, folded, all-in, acted, current bet, minimum raise, player to act, board, shown cards, log) and the last result.

## Limits · Foundational

- No authentication; trust the group with the link.
- Needs internet on every phone (the coordinator's phone hosts nothing; the database does).
- Free Firebase plan: 100 simultaneous connections, 1 GB stored, 10 GB downloaded a month: far above a home game.
- Photos are not stored (Firebase Storage would need the paid Blaze plan).
- One room per link (`main`).

## Look and wording · Surface

Name *Poker Buddy*, with a gold "PB" on a green circle as the home-screen icon (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest`). Green felt with a wood rail; gold for the player to act, bets and the main buttons; red for Fold; white cards with red hearts and diamonds. System fonts. Plain wording ("Buy in again", "Stepped away", "I'm running the game"). These change without asking and are noted here.

## Backlog

Ideas parked for later. Nothing here is built yet.

| Added | Item | Notes |
|---|---|---|
| Dec 30, 2026 | Read cards from the photo automatically | Free on-phone model, about 85% right, 10 to 20 MB first download, AGPL license. Skipped for now; tap-to-pick stays. (The camera button itself was dropped on Jan 1, 2027) |
| Jan 1, 2027 | Optional automatic blind increases | Double blinds every set number of hands or minutes. Blinds stay manual for now |

## Files

- `index.html`: the whole app (engine and screens).
- `version.txt`: the live version, for the reload notice.
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`: app name and home-screen icon.
- `tests/`: automated tests (`npm test`).
- `config.js`: the database address.
- `database.rules.json`: database rules to paste into Firebase > Realtime Database > Rules.
- `SPEC.md`: this document.
- `TEST-SCENARIOS.md`: what to test and how, with the result of the last run.
