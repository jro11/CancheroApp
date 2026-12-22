# 04. Design system

## Direction

The screen is a court at night: calm surroundings, sharp lines, one thing lit up. The free slots are what is lit. Everything else stays quiet so a player standing on the street finds an hour in seconds.

- **One loud element per screen.** On the player side it is the selected slot, in ball yellow. In the admin it is the "now" line across the agenda.
- **Court lines as structure.** 1 px lines and squared grids separate things, instead of a stack of rounded cards with shadows.
- **Numbers are the content.** Hours and prices are large, in tabular figures. Labels are small and secondary.
- **Not wanted:** gradients, glass effects, emoji as icons, stock photos of rackets, a hero with a slogan, three feature cards in a row, every block inside a card.

## Color tokens

Defined once, as CSS variables in `styles/tokens.css`, and exposed to Tailwind with `@theme`. Features use names, never hex values. The contrast ratios were calculated.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `bg` | `#F4F6F5` | Page | |
| `surface` | `#FFFFFF` | Panels, inputs | |
| `ink` | `#12211D` | Text | 15.3 on bg |
| `muted` | `#50625C` | Secondary text | 6.0 on bg, 5.4 on taken |
| `line` | `#CFD9D5` | Decorative lines only | |
| `control` | `#7C8D87` | Borders of inputs and buttons | 3.5 on surface |
| `court` | `#0A5FA8` | Primary action, links, focus | 6.5 with white |
| `court-strong` | `#074579` | Hover, header | 9.8 with white |
| `ball` | `#D9F045` | The selected slot. Text on it is `ink` | 13.1 |
| `turf` | `#1C7048` | Success, confirmed | 6.1 on surface |
| `warn` on `held` | `#855300` on `#FFF1D6` | Someone is paying, attention | 5.8 |
| `danger` | `#B3261E` | Errors, destructive | 6.5 on surface |
| `taken` | `#E6EBE9` | Taken slot background | |

Color never carries meaning alone: a taken slot is also not a button and says "Ocupado".

Version 1 has a light theme only. Because features use token names, a dark theme can come later without touching them.

## Type

One family, **Archivo Variable**, using its width axis: slightly condensed for hours and prices, normal for the rest. `font-variant-numeric: tabular-nums` for all figures.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `text-display` | 32 / 36 (phone 26 / 30) | 700 | Club name, confirmation |
| `text-title` | 20 / 26 | 650 | Section titles |
| `text-slot` | 18 / 22, width 88% | 650 | Hours and prices |
| `text-body` | 16 / 24 | 400 | Text, inputs. Never smaller than 16 in an input |
| `text-small` | 14 / 20 | 450 | Labels, help, table cells |

## Space and shape

4 px scale: 4, 8, 12, 16, 24, 32, 48. Radius: 4 for controls, 8 for dialogs, 0 for grids. Shadow only on things that float. Touch targets are at least 44 × 44 px. Content width: 1120 px for players; the admin uses the full width.

Motion: 120 to 180 ms on state changes, never on page load. Respect `prefers-reduced-motion`.

## Components in `shared/ui`

`Button` (primary, secondary, quiet, danger; with busy state), `Field` (label, help, error), `Input`, `Select`, `Checkbox`, `DateStrip`, `SlotButton`, `StatusTag`, `Dialog`, `Drawer`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState` (with retry), `DataTable`, `Pagination`, `LanguageToggle`, `Money` pipe, `ClubTime` pipe.

Behavior (focus trap, listbox, overlay) comes from Angular CDK and Angular Aria. Every component is shown on `/dev/ui`, a page that exists only in development, in all its states.

## Slot states

| State | Looks | Behavior |
|---|---|---|
| Available | White, `control` border, hour and price in `ink` | Button |
| Selected | `ball` background, 2 px `ink` border | Button, `aria-pressed="true"` |
| Held | `held` background, "Reservándose" | Not a button. May free up |
| Taken | `taken` background, `muted` text, "Ocupado" | Not a button. Registered players get "Avisame" |
| Past | Not shown to players | |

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
