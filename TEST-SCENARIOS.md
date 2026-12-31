# Poker Buddy: test scenarios

How to check the app before a game night, and what was tested. Each scenario lists the steps and what should happen. **Auto** means it's covered by the automated multi-phone test (simulated phones against a stand-in database); **Live** means it was also checked on the real site and database; **Manual** means it needs a real phone.

Use a test room so the real room isn't touched: add `?room=test1` to the link.

Last run: Jan 1, 2027. All Auto scenarios pass; Live checks on the test room `selftest9` (the real room `main` is never used for testing).

## 1. Room and identity

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 1.1 | Set up the room, playing | Open an empty room, type your player name, Create | Phone runs the game; that name is a player; lobby shows Game 1 | Auto, Live |
| 1.1b | Set up the room, not playing | Leave the name empty, Create | Phone runs the game; no name and no seat is added; header says "Running the game" | Auto |
| 1.1c | Coordinator has no seat of their own | Start a game with 2 players while not playing | Table shows 2 seats; coordinator acts for each | Auto |
| 1.1d | Run the game from another phone | On the name list tap *I'm running the game*, confirm, pick your player name or *I'm not playing* | That phone gets the controls; seat (if any) at the bottom | Auto |
| 1.1e | Old room fix | Room made before the change, coordinator name was a player (e.g. wed-game2) | Coordinator's phone asks "Are you playing too?"; picking rose links them to rose | Auto |
| 1.2 | Pick your name | Open the link on another phone, tap a name | Phone remembers the name; "Waiting for game 1" | Auto |
| 1.3 | Players can't run the game | As a player, look for Start, Deal, Pay | Not shown | Auto |
| 1.4 | Switch name | Menu > Not you? Switch name | Back to the name list | Manual |

## 2. Starting a game

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 2.1 | Add and pick players | Add 4 names, tap them in seat order | Seat numbers follow tap order | Auto |
| 2.2 | Buy-ins allowed | Default shows 3; pick 2; start | Game uses 2 buy-ins per player | Auto |
| 2.3 | Game number and time | Start game | Every phone shows "Hand 1 · Game 1 · since h:mm" under the bold pot or blinds | Auto, Live |
| 2.4 | Next game number | End game 1 | Lobby offers Game 2; everyone sees the summary | Auto |

## 3. Blinds and rotation

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 3.1 | First hand | Deal hand 1 with 5 players | Seat 1 is dealer, seat 2 small blind, seat 3 big blind, posted automatically | Auto |
| 3.2 | Rotation | Deal hand 2 | Dealer, SB and BB each move one seat | Auto |
| 3.3 | Heads-up | 2 players | Dealer posts small blind and acts first before the flop; big blind first after | Auto (engine) |
| 3.4 | Away player posts blinds | Mark a player away, deal | They post their blind and are folded when their turn comes | Auto |

## 4. Betting

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 4.1 | Turn order | Deal | Only the player to act gets buttons; others see "Waiting for <name>" | Auto |
| 4.2 | Coordinator acts for anyone | Coordinator's phone on someone else's turn | Folded line "Action on <name> · $X to call"; tap opens the buttons. On their own seat's turn: "Your turn", buttons open | Auto, Live |
| 4.3 | Check only when nothing owed | Bet faced | Shows Call $X, not Check | Auto |
| 4.4 | Minimum raise | Raise to 6 over BB 2, next raises to 8 | Refused: minimum is 10 | Auto (engine) |
| 4.5 | Short all-in doesn't reopen | All in for less than a full raise | Players who already acted can only call or fold | Auto (engine) |
| 4.6 | Two taps at once | Player and coordinator tap Call together | Only one counts; pot is right | Auto |
| 4.7 | Everyone folds | All fold to one player | That player wins at once; result shown | Auto |
| 4.8 | Run out | Everyone all in before the river | Goes straight to showdown with "Deal the rest of the board" | Auto |

## 5. Pots

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 5.1 | Main pot | Normal showdown | One pot, winner paid | Auto |
| 5.2 | Side pots | Stacks 30/60/100 all in | Main pot 90 (all three), side pot 60 (two players) | Auto (engine) |
| 5.3 | Split | Tap two winners | Pot split evenly, odd chip left of dealer | Auto (engine) |
| 5.4 | Chips add up | Any hand | Sum of stacks plus pot equals total bought in | Auto (engine) |

## 6. Cards and winners

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 6.1 | Optional card entry | Confirm the flop as host | Empty flop slots glow gold; no Enter button, no picker forced; players see no glow; tap the board to enter | Auto |
| 6.2 | No camera | Look for a capture or camera button | None; the prompt opens the card picker | Auto |
| 6.9 | Cards dealt check | Finish a betting round as coordinator | "Flop dealt?" shows; no action buttons on any phone; players see "Waiting for the flop" | Auto |
| 6.10 | Confirm only | Tap Flop dealt | "Flop dealt" in the hand log; play goes on; card entry stays optional | Auto |
| 6.11 | Turn and river | Play on to the turn and river | Same check before each | Auto |
| 6.12 | All-in runout | Everyone all in before the river | No check; board goes straight to showdown | Manual |
| 6.3 | Two-tap picker | Tap rank then suit for 3 cards | Flop saved after 6 taps, no scrolling | Auto, Live |
| 6.4 | Used cards greyed | Open picker after the flop | Board cards can't be picked again | Auto |
| 6.5 | Board limits | Try 4 cards on the flop | Refused | Auto (engine) |
| 6.6 | Players enter own cards | At showdown, a player taps Enter my cards | Their cards show at their seat | Auto |
| 6.7 | Best hand | Board + all shown cards | App names each hand, pre-selects winners per pot; Pay pays them | Auto |
| 6.8 | Hand ranking | Royal flush, wheel, full house, two pair, flush, high card, kickers | Named and ranked correctly | Auto (engine) |

## 6b. Queued actions and co-hosts

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 6b.1 | Queue chips | Player waiting for their turn | Check/Fold, Check or Call $X, Fold; tap again cancels | Auto |
| 6b.2 | Queued call and check play | SB queues Call $1, BB queues Check, dealer calls | Both play at once; flop reached; logged as normal actions | Auto |
| 6b.3 | Queue while cards are dealt | Queue during "Flop dealt?" | Allowed; plays after the host confirms | Auto |
| 6b.4 | Bet changes | Queued Check faces a bet; queued Check/Fold faces a bet | Check dropped and the player told on their turn; Check/Fold folds | Auto |
| 6b.5 | Secret | Look at other phones | Nobody else sees what was queued | Auto |
| 6b.6 | Make co-host | Host taps a seat > Make co-host | That phone gets Undo, act-for-anyone and the rest; Menu lists the hosts | Auto |
| 6b.7 | Remove host | Host taps a co-host > Remove as host | Controls go away | Auto |
| 6b.8 | Last host | Try to remove the only host | Refused: the table needs at least one host | Auto |

## 6c. Currency

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 6c.1 | Default and confirm | Open the lobby as host | $ selected; Start button ends "in $" | Auto |
| 6c.2 | Symbols only | Look at the choice | Buttons show $ and ₹; no spelled names | Auto |
| 6c.3 | Game in ₹ | Pick ₹, start, deal | Pot, stacks, bets, hand log, results and seat labels show ₹ on every phone; no $ amounts | Auto, Live |
| 6c.4 | Switch mid-game | Menu > $ | Every phone switches; amounts unchanged | Auto |
| 6c.5 | Old games | A game started before this | Shows $ | Auto (live game) |

## 7. Buy-ins, away, leaving

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 7.1 | Buy in again | Player busts; coordinator taps their seat | "Buy in again" shows buy-ins left; stack resets to the buy-in | Auto |
| 7.2 | Limit | Use all buy-ins | "No buy-ins left" | Auto |
| 7.3 | Extra buy-in | With none left, coordinator taps Allow 1 extra buy-in | One more buy-in allowed; option gone after use | Auto |
| 7.4 | Away and back | Player taps their seat > Stepped away, then Back | Tag shows and clears | Auto |
| 7.5 | Leave | Between hands, Leave the game | Seat disappears; stays in the summary | Auto |
| 7.6 | Add mid-game | Menu > add name between hands | Joins with one buy-in | Manual |

## 8. Layout and one-handed use

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 8.1 | Oval table | 2 to 8 players | Seats spread around the table without overlapping; street and board in the middle (pot only in the header) | Live (2 and 8 players) |
| 8.2 | Your seat at the bottom | Open as any player | Your seat is bottom centre | Live |
| 8.3 | No static card | Your turn | One status line and one row of 4 buttons; table visible above | Live |
| 8.4 | Thumb reach | Right thumb only | Actions, queued-action buttons, Deal, Pay in the bottom area; Undo at the table's bottom-left; Menu in the top bar | Manual |
| 8.5 | Bottom seat visible | 7 players, small phone, your turn | Your seat at the bottom sits fully above the buttons and the last-result line | Live |
| 8.6 | Icons | Look at the screen | Menu is a three-line icon at the right of the top bar; Undo is a round arrow in the bottom-left corner of the table (coordinator only) | Auto, Live |
| 8.7 | Name and icon | Open the page; add to home screen | Title and header say Poker Buddy; icon is a gold PB on green | Live, Manual |
| 8.8 | Logo in the app bar | Open any table screen | Round PB logo at the left of the top bar | Auto, Live |
| 8.9 | Hand log at top right | Tap "This hand so far" | Panel opens above the table and the table slides down; tap again and it slides back | Auto (position), Live |
| 8.10 | Seats inside the screen | 7 to 8 players on a narrow phone | No seat or D/SB/BB badge cut off at the edge | Auto (style), Live |

## 9. Sound, undo, sync

| # | Scenario | Steps | Expected | How |
|---|---|---|---|---|
| 9.1 | Read aloud | Menu > Read every action aloud | Coordinator's phone speaks actions, next to act, and winner; others silent | Auto (simulated), Manual on phones |
| 9.2 | Undo | Coordinator taps Undo after a payout | Back to showdown on every phone | Auto |
| 9.3 | Reload | Reload mid-hand | Same hand, same pot | Auto, Live |
| 9.4 | Late joiner | New phone opens mid-hand | Sees the current hand | Auto |
| 9.5 | Offline banner | Turn off data | "Not connected. Trying again…" | Manual |
| 9.6 | Instant own action | Tap Call | Your screen updates at once; others within about 2 seconds | Auto, Live |
| 9.7 | Small saves | Any action after the first | One small update (PATCH), not a whole-room write | Auto |
| 9.8 | Old room format | Open a room saved before Jan 1, 2027, mid-game with undo history | Stacks read correctly; the first save converts it once; undo still works; later saves are small | Auto |
| 9.9 | Two phones at once | Two phones act for the same player together | Only one counts; the other is told the table moved on | Auto |
| 9.10 | New version notice | Deploy a new `version.txt` while a page is open | "New version ready. Tap to reload" shows within a minute; tap reloads | Live |
| 9.11 | Every release raises the version | `npm test` | Fails if `APP_VERSION` and `version.txt` differ | Auto |

## Running the automated tests

The automated tests are in `tests/`:

- `engine.test.js`: betting, blinds, rotation, side pots, buy-ins
- `hands.test.js`: hand ranking and suggested winners
- `version.test.js`: the app version in `index.html` matches `version.txt` (so the reload bar shows after every update)
- `multi-phone.test.js`: six simulated phones play through the app against a stand-in database (`mockdb.js`)

Run them with `npm install` then `npm test` on a computer with Node.js 20 or later.
