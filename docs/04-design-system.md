# 04. Design system

## Direction: blue court

The page is a padel court in daylight. Flat, saturated color, thick white lines, heavy wide lettering, and one yellow ball. It should feel like arriving at the club, not like filling in a form.

**The look is already decided.** `docs/design/` has it working in plain HTML, with screenshots. Open these before writing any UI:

| File | What it shows |
|---|---|
| `docs/design/club-page.html` | Club page. Days, sports and slots can be pressed |
| `docs/design/ball-and-list.html` | The ball that carries the change of sport, and the list of clubs. Approved after the others: where they differ, this one decides |
| `docs/design/clubs-list.html` | The first list of clubs. Only its header, tabs and spacing still count |
| `docs/design/*-phone.png`, `*-desktop.png` | The same, as pictures, at 390 and 1280 px |
| `docs/design/reference.css`, `tokens.css` | Exact sizes, weights and colors |
| `docs/design/*.svg` | The drawings, ready to use in the app |

The reference decides how things look; the specs decide what they do. Build it with the components of `shared/ui`, do not paste the HTML.

- **A free slot is a small court:** solid color with a white line inside its edge. That shape is the signature of the product.
- **Yellow is the ball, and there is one in play.** In the interface, yellow marks only what the player chose and the bar that follows from it. In the admin, the "now" line of the agenda.
- **Each sport has its own court.** Padel is blue, 5-a-side football is green, tennis is clay. See [Color by sport](#color-by-sport).
- **Blocks of flat color** separate areas. No shadows, except on things that float (dialogs, menus, toasts).
- **Square corners** on player screens. Courts have corners.
- **Numbers are the content.** Hours and prices are the largest text after the name of the club.
- **Drawings are ours:** the court in perspective, the courts seen from above, the ball. Nothing else decorates.
- **Not wanted:** gradients, glass effects, emoji as icons, stock photos, pale grey pages with thin lines, rounded cards with a soft shadow, a slogan with three feature cards under it, yellow text, yellow used "to add some color".

## Color tokens

Defined once, as CSS variables in `styles/tokens.css`, and exposed to Tailwind with `@theme`. Features use names, never hex values. The contrast ratios were calculated.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `surface` | `#FFFFFF` | Page on player screens, panels, inputs | |
| `bg` | `#F3F6FB` | Page in the admin | |
| `ink` | `#0A1F44` | Text, main action, chosen tab or day | 16.2 on surface, 15.0 on bg |
| `muted` | `#4B5D7E` | Secondary text | 6.6 on surface, 6.1 on bg, 5.7 on taken |
| `line` | `#D3DCEA` | Decorative lines only | |
| `control` | `#71829F` | Borders of inputs and secondary buttons | 3.9 on surface, 3.6 on bg |
| `court` | `#0B57C2` | Free padel slots, links, large areas | 6.6 with white |
| `court-strong` | `#0A3B86` | Hover | 10.6 with white |
| `ball` | `#D9EA2F` | What the player chose. Text on it is `ink`, never white | 12.2 with ink |
| `taken` | `#E8EEF7` | Taken or held slot | |
| `turf` | `#1C7048` | Free football slots. Success, confirmed | 6.1 with white |
| `turf-strong` | `#12502F` | Hover | 9.5 with white |
| `clay` | `#A8482A` | Free tennis slots | 5.8 with white |
| `clay-strong` | `#7C3119` | Hover | 9.1 with white |
| `warn` on `held` | `#855300` on `#FFF1D6` | Notices, and "paying" in the admin | 5.8 |
| `danger` | `#B3261E` | Errors, destructive | 6.5 on surface |

The `art-*` tokens of `docs/design/tokens.css` are for drawings and for the area behind the club's name. Never for text, buttons or states.

Color never carries meaning alone: a taken slot is also not a button and says "Ocupado".

### Color by sport

On the club page, the chosen sport changes the picture of the header and the color of the free slots. Everything else stays the same: `ink` for text, tabs and the main button, `ball` for what the player chose, `taken` for the rest.

| Sport | Picture in the header | Free slot / hover |
|---|---|---|
| Padel | `court-header.svg` | `court` / `court-strong` |
| 5-a-side football | Turf in two greens, a goal at the back, a net fence, a white ball | `turf` / `turf-strong` |
| Tennis | Clay, the lines and net of a tennis court, no glass, a yellow ball | `clay` / `clay-strong` |

- The three pictures share the point of view, the horizon and the near line of the court, so changing sport changes the court and not the page. Football and tennis are drawn in T-005, in the style of `court-header.svg`.
- White text over the area behind the name keeps at least 4.5 of contrast in the three.
- Components read one pair of variables, `sport` and `sport-strong`; the page says which sport it is. No component repeats the table.

Version 1 has a light theme only. Because features use token names, a dark theme can come later without touching them.

## Type

One family, **Archivo Variable**, and its width is what gives it character: very wide for names, narrow for hours. Import `@fontsource-variable/archivo/wdth.css`; the default file has no width axis and everything would look the same. `font-variant-numeric: tabular-nums` for all figures.

| Token | Size / line | Weight | Width | Use |
|---|---|---|---|---|
| `text-hero` | 44 / 0.92 on phones; 5.6vw, from 40 to 76, from 700 px | 900 | 122% | Club name, title of a main page, "Reserva confirmada" |
| `text-hero-long` | 32 on phones; 3.6vw, from 30 to 48, from 700 px | 900 | 122% | The same, for names over 18 characters |
| `text-title` | 26 / 28 | 850 | 112% | Section titles, club names in the list |
| `text-hour` | 27 / 30 | 850 | 84% | Hours |
| `text-price` | 19 / 23 | 800 | 100% | Price in a slot |
| `text-lead` | 20 / 26 | 850 | 100% | Summary of what was chosen |
| `text-action` | 18 / 24 | 800 | 100% | Main button |
| `text-tab` | 17 / 24 | 750 | 100% | Sports, tabs |
| `text-body` | 16 / 24 | 400 | 100% | Text, inputs. Never smaller than 16 in an input |
| `text-small` | 14 / 18 | 550 | 100% | Labels, help, table cells |

## Space and shape

- Scale: 4, 8, 12, 16, 20, 24, 36, 48. Page margin on phones: 16.
- Radius: 0 on player screens. In the admin, 4 for controls and 8 for dialogs.
- Lines that structure a page are 3 px `ink`, like the one under the sports.
- Touch targets are at least 44 × 44 px; a slot is 66 tall and the main button 54. Use minimum heights, never fixed ones: text must be able to grow to 200 %.
- Content width: 1120 px for players; the club page and the admin use the full width.
- Focus: 3 px `ink` outline with 2 px of space. Over blue, white outline with `ink` around it.
- Motion: 120 to 180 ms on state changes, never on page load. Respect `prefers-reduced-motion`.
- One larger movement: **the ball takes the player from one court to the other.** When the sport changes, the ball crouches, jumps and lands on the other court with two smaller bounces, turning as it goes. Both courts slide together under it, like a camera that follows the ball, with a white line between them. When the ball crosses the line it becomes the ball of the other sport.
  - Padel, 5-a-side football and tennis are in a row: going to one on the right moves to the right, and back.
  - The new court is in place in 550 ms and the ball is still in less than one second. The ball never leaves the picture.
  - The slots change color with it. The name and the hours never move, and the slots can be pressed from the first moment.
  - Changing again in the middle starts from the last sport chosen, without a queue.
  - Pressing the ball goes to the next sport of that club. It is an extra for the pointer; `SportTabs` is the real control. With a single sport the ball only bounces.
  - With `prefers-reduced-motion` the court changes at once.
  - `docs/design/ball-and-list.html` is the approved reference: open it and copy its curve and times.

## Components in `shared/ui`

`Button` (primary, secondary, quiet, danger; with busy state), `Field` (label, help, error), `Input`, `Select`, `Checkbox`, `DateStrip`, `SportTabs`, `SlotButton`, `BookingBar`, `ClubHero`, `PageHero`, `CourtScene`, `CourtPlan` (one drawing per sport), `StatusTag`, `Dialog`, `Drawer`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState` (with retry), `DataTable`, `Pagination`, `LanguageToggle`, `Money` pipe, `ClubTime` pipe.

- `Button`: primary is `ink` with white text; secondary is white with a 2 px `ink` border; quiet is an underlined `court` link; danger is `danger` with white text.
- `Money` writes a non-breaking space after `$`, so an amount never splits in two lines.
- `CourtScene` is the court seen from inside, with the ball as a separate drawing so it can move. `ClubHero` and the list of clubs use it. `CourtPlan`, the court from above, stays for empty states and small places.
- `ClubHero` receives the sport, and shows its court. `SlotButton` takes its color from the sport of the page.
- `ClubHero`: the near line of the court always falls at 70 % of the picture's height, and the name starts below it. Long names make the area taller; they never go over the lines.

Behavior (focus trap, listbox, overlay) comes from Angular CDK and Angular Aria. Every component is shown on `/dev/ui`, a page that exists only in development, in all its states. No link in the product leads to it.

## Slot states

| State | Looks | Behavior |
|---|---|---|
| Available | `sport` background, white text, white 2 px line 5 px inside the edge | Button. Hover: `sport-strong` |
| Selected | `ball` background, `ink` text and line | Button, `aria-pressed="true"` |
| Held | `taken` background, `muted` text, "Reservándose" | Not a button. May free up |
| Taken | `taken` background, `muted` text, "Ocupado" | Not a button. Registered players get "Avisame" |
| Past | Not shown to players | |

## How each screen uses it

The reference shows only the logo and the language in the header. The product also keeps the links it has (clubs, sign in or account, administration) and, on every page, the footer with the legal links and "Botón de arrepentimiento", in the new style.

| Screen | Treatment |
|---|---|
| Club page | As in the reference. From 700 px the court picture stays on the left (40 %) and the hours scroll on the right, with the footer at the end of that column |
| List of clubs | As in the second part of `docs/design/ball-and-list.html`, which replaces the cards of `clubs-list.html`. Each club is a place: its court seen from inside, the same drawing as on its page, and below the near line the floor with the name in `text-hero` style, city, sports and price in white. A club with two sports shows both courts beside each other with a white line between them; one chosen in the tabs shows only that court. The whole club is one link; with the mouse over it the ball bounces once |
| Home | `PageHero` like the list, with one main button. Then the clubs. No slogans |
| Login, register, forms | White page, `text-title`, one column of at most 440 px, main button in `ink`. No drawings |
| Details and payment | White page. The chosen slot, with what is paid now and at the club, is the yellow block: on top on phones, the right column from 900 px, where it stays in view while the form scrolls |
| Confirmation | `court` background over the whole width, the lines of the court drawn once, hour in `text-hero`, white text. From 900 px, the state and its actions on the left and the summary on the right, centered like the other booking screens |
| Expired, errors, empty | White page, a clear sentence and one button. An empty day may use a `CourtPlan` without color, in `line` |
| Admin | The quiet version: `bg` page, white panels, `ink` navigation, no drawings, `text-title` as the largest size. Blocks of the agenda in `court`; the "now" line in `ball` with an `ink` edge |

## Voice

Short, direct, friendly, with *vos*. Say what happened and what to do next.

- Good: "Alguien reservó ese horario recién. Elegí otro." Bad: "Error 409: el recurso no está disponible."
- A button says what it does and keeps its name along the way: "Pagar seña" leads to "Seña pagada".
- Money: `$ 9.600` in both languages, with "ARS" where it could be confused with dollars.
- Dates: `sábado 10 de enero, 19:30` and `Saturday, January 10, 19:30`. 24-hour clock in both.

## Glossary

| Code | Español | English |
|---|---|---|
| booking | reserva / turno | booking |
| slot | horario | time slot |
| court | cancha | court |
| deposit | seña | deposit |
| balance | saldo (se paga en el club) | balance (paid at the club) |
| hold | horario retenido | held slot |
| block | bloqueo | block |
| series | turno fijo | recurring booking |
| no-show | ausente | no-show |
| staff / owner | equipo / dueño | staff / owner |
| slot alert | avisame si se libera | tell me if it frees up |
| football 5 | fútbol 5 | 5-a-side football |
