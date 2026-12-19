# UPGRADE SPEC (TBD RPG) - remaining phases

## RULES
- Phases 1-5 are already done (core combat, items, duo, enemies and bosses, maps). Their rules live in the code: the code is the truth, do not rebuild them. Only change what your phase lists.
- Do ONLY the phase you are asked for. Read only: RULES and that phase's section.
- `server/src/roomManager.ts` is ~5300 lines: never read it whole. Grep the method name, read that range. Same for `client/src/style.css`.
- Never read `node_modules`, `dist`, `events.json`, `package-lock.json`.
- All rules run on the server. Tuning numbers go in `shared/src/constants.ts`, types in `shared/src/types.ts`. UI text in Spanish.
- Must work with 1 to `MAX_PLAYERS` players, and with a player disconnected. PvP uses the same damage formula.
- Do not break saves: keep `v: 2` and `TBD2-`. New fields get a default when missing.
- Do not change map layouts, minigame gameplay, mythics, events or the AI DM unless listed.
- Finish with `npm run build`, fix errors, then reply in max 8 lines: what changed, what to test. No other docs.

## PHASE 6: WORLDS (missing from phases 1-5)
Now every world uses only the party level, so all enemies have similar HP. Fix in `server/src/enemies.ts` and `worldMap.ts`.
**Worlds.** Each region gets `tier`, `minLv`, `maxLv` in `worldMap.ts`. Enemy level L = average party level clamped to that range, so old worlds stop growing and become easy. Multipliers apply on top of the formulas below:
| Tier | Regions | Levels | HP normal | DMG normal | HP boss | DMG boss |
|---|---|---|---|---|---|---|
| 1 | valderroble | 1-8 | 1 | 1 | 1 | 1 |
| 2 | solceniza, ventisca, pantano-bruma | 5-16 | 1.2 | 1.25 | 1.1 | 1.1 |
| 3 | plano-astral, ruinas-olvido, archipielago-coral, santuario-roble, forja-oculta, gruta-hielo | 15-26 | 1.4 | 1.2 | 1.2 | 1.05 |
| 4 | abismo-cristal, observatorio-astral | 25-32 | 1.6 | 1.15 | 1.3 | 1.05 |
| 5 | camara-final | 30-34 | 1.6 | 1.15 | 1.45 | 0.95 |

Mini worlds use the enemies and boss of their parent region. Portals and the HUD show "Nivel 15-26" and 1-5 skulls.
**Pase de Riesgo (enter early).** A level-locked portal can be opened early by paying 20 gold * (portal `minLevel` - level of the lowest player). Allowed only if that player is at least level 3 and at most 5 levels below; otherwise show which level is needed. Stepping on it shows a confirm card: price, recommended level, skulls, "Zona peligrosa". The player who confirms pays for the whole group. The server recalculates the price and checks the gold, position and phase. Paid once per destination world per room: store it in `room.riskPasses`, on disk, and show those portals as open. It only replaces the level check: boss keys, subclass and road tasks still apply. Not available for `camara-final` or the secret room. While the party average is below the world's minLv, L = party average + 1 (max minLv) instead of clamping up to minLv; drops stay those of that world. Portals back to earlier worlds are always free.
L replaces the average party level in the existing enemy formulas (x = L - 1, DEF = 10 + 0.6*L). Criatura Celeste keeps the party level: no cap, no world multiplier.
**EXP and gold.** Normal fight gold uses L. If the party is above the world's maxLv, fight and boss EXP and gold drop 15% per level above it (minimum 10%).
**Drops by world, not player level.** Replace `DROP_RARITY_BY_LEVEL`: comun/raro/epico/maldita T1 80/20/0/0, T2 40/52/8/0, T3 12/55/31/2, T4-5 0/40/55/5. "Normal drop table" anywhere else = the table of the highest tier the group has visited.
**Harder worlds fight smarter.** Heavy attack every 4th attack in tier 1, every 3rd in the rest. From tier 3 an enemy has 2 effects and alternates them (add one from another group). Elite chance by tier 8/15/22/30/30% (replaces 15%). In tiers 4-5 elites have 2 traits.
**New items.** Add rarity `exclusivo` (color #d4a017, Forge base cost 80) with traits in `traits.ts`:
Exclusivo (épico stats, purple-gold border; only drops in its world, 4% per player per normal fight, 20% from elites, never from chests or slot)
- valderroble: Colmillo de Huargo (weapon) +20% dmg if an ally already hit that target this round; solo: +10% always
- solceniza: Aguijón de Ceniza (weapon) hits on burning enemies lower their DMG 15% for 1 turn
- ventisca: Piel de Yeti (armor) the first time you fall under 50% HP, heal 20%
- pantano-bruma: Caldero de la Bruja (amulet) your poison ticks also heal you 2% max HP
- plano-astral: Lente del Centinela (amulet) +15% dmg to enemies with a higher HP % than yours
- ruinas-olvido: Alas de Gárgola (armor) after a perfect dodge, the next hit -30%
- archipielago-coral: Pinza Gigante (weapon) +25% dmg on your first attack each fight, +10% on even rounds
- abismo-cristal: Núcleo de Cuarzo (amulet) stores 10% of damage taken, added to your next special

## PHASE 7: CLEAR COMBAT
Problem: players press random buttons because there are up to 12 equal buttons with small technical text. Goal: understand the turn in 2 seconds, and have a reason to choose. Files: `client/src/ui/combatModal.ts`, its CSS, and the combat state on the server.

**1. Fewer buttons.** Always the same 4 big ones, same place and color: **Atacar** (red), **Habilidades** (blue, opens special + skill tree + mythics), **Suerte** (purple), **Defender** (green). Below, 2 small ones: **Objetos** (potion, bomb) and **Equipo** (Dúo, Relevo, Rescate). Number badge on groups with something ready. Equipo glows when the Duo bar is full or an ally has fallen. Hide what cannot be used; never show a wall of disabled buttons. Keys 1-6, Esc goes back.

**2. Show results, not formulas.** The server sends a preview of each action for each target, using the real damage functions. Each button shows one icon and max 4 words: "~34 daño", "¡Lo mata!", "50%: ~68 o -3 vida", "Cura ~28", "Recibes ~12 en vez de ~15". The full explanation goes in a tooltip (hover, or hold on touch).

**3. Enemy intent.** Plan each enemy's next attack in advance (target, heavy or not, effect) and show it above the enemy: icon + "→ Ana ~18". Heavy = big and red. If the target falls, plan again. Bosses also show their next mechanic here.

**4. Weakness: a reason to change buttons.** Each enemy shows one weakness icon: Atacar, Habilidad or Suerte. Hitting with that type = +25% damage and "¡PUNTO DÉBIL!". It changes after being hit with it, never the same twice in a row. A Duo attack always counts. Enemies get +10% HP to compensate. Not in PvP.

**5. Two taps.** First tap selects the action: big preview line in the center ("Atacar a Lobo Huargo: ~34 daño"), target highlighted. Second tap on the same button, or Enter, confirms. Ignore all taps for the first 0.5 s of your turn, so leftover clicks do nothing. Option "Confirmar acciones" (on by default, localStorage in try/catch).

**6. Consejo.** The best button glows with a reason of max 6 words. First match wins: ally fallen → Rescate; your HP under 35% and you have a potion → Poción; a heavy hit aimed at you → Defender; Duo bar full → Dúo; weakness available → that button; skill ready → Habilidades; otherwise Atacar. On by default until level 8, then off; can be changed in combat.

**7. Learn step by step.** Buttons appear by player level, with a short "¡Nuevo!" pulse: level 1 Atacar, Defender, Objetos; level 2 Habilidades; level 3 Suerte; level 4 Equipo. If the group already has someone at level 5+, Equipo appears from the start, because friends need Rescate. The server must not require any hidden action.

**8. Clear feedback.** After each action, one big line in plain words: "Defender paró 8 de daño", "¡Punto débil! +9", "Fallaste: sacaste 3". Move the dice formula and the log behind a small "Detalles" button.

## PHASE 8: LATE FRIENDS, GIFTS, 3 AND 4 PLAYERS

**Faster start.** Normal fights give 50% of the EXP needed while the player is below level 5 (40% from level 5).

**Aprendiz (late friend).** New players still join at level 1 with no gear. A player is Aprendiz while 4+ levels below the highest connected player. Compute it when needed, do not save it. Show a badge "Aprendiz: EXP x4".
- EXP from every source by levels behind the highest player: 8+ x4, 4-7 x3, 2-3 x2. Apply it as shares of each level, so one fight can give several levels. Aprendices ignore the EXP cut for old worlds.
- The group level (enemy level L, EXP cut, risk pass price, portal level checks) uses only players who are not Aprendiz. An Aprendiz never blocks a portal for level or subclass, but still counts as a player for number of enemies and boss HP.
- In fights, an Aprendiz deals damage x(1 + 0.2 * (group level - own level)) and takes damage x(own max HP / highest ally max HP), never above x1. Not in PvP.
- When they stop being Aprendiz: room message "¡{name} ha alcanzado al grupo!".

**Gift menu.** Bug: `client/src/ui/inventoryModal.ts` only offers `firstAlly`, so the third and fourth players can never get gifts. The server `giveItem` already accepts any player.
- "Regalar" on an item opens a small menu: every other player with name, level, race icon, free bag slots, and what they wear in that slot. Full bag or disconnected = disabled with the reason. Quantity picker if you own more than 1.
- "Regalar oro" in the same menu: 10 / 50 / 100 / custom, checked on the server (whole number, above 0, not more than owned).
- With only one friend, still show the menu. Equipped and cursed-equipped items cannot be given. Forge levels do not travel with the item. The receiver sees a card "X te regaló Y" with an Equipar button.

**4 players.** `MAX_PLAYERS = 4`. Check everything that assumes 3: lobby, overworld sprites and spawn spots, group HUD, combat ally list, turn bar, PvP, quests, votes. The group panel must fit on a 1366x768 Chromebook.

**3 and 4 players: longer fights, less waiting.** Party factors (1/2/3/4 players in the fight):
| | enemies | HP normal | DMG normal | HP boss (on top of its formula) | DMG boss |
|---|---|---|---|---|---|
| 3 | 3 | x1.3 | 1.08 | x1.3 | 0.97 |
| 4 | 3 | x1.7 | 1.45 | x1.2 | 1.02 |

1 and 2 players do not change. These replace the party factors for 3 in `constants.ts`.
- **Apoyo:** while it is not your turn, press one button once per round: Animar (all allies +8% damage this round) or Cubrir (all allies take -8% this round). The same type does not stack. Never pauses the fight.
- **Ataque Trío:** at 100 Duo bar, the active player can choose Dúo or Trío. Trío asks two allies (6 s; with 4 players the active player picks them); if both accept: x3.5 to the target and x1 to other enemies, own animation. If one declines or does not answer, it becomes a Dúo with the one who accepted.
- **Formación:** one of the 3 enemies gets a role with an icon, at random: Guardián (others take -20% while it lives), Tirador (HP x0.85, DMG x1.15), Sanador (every 2 rounds heals the weakest enemy 6% max HP). If the fight has an elite, skip this.
- Play enemy animations at 1.5x speed when 2 or more enemies act in a row.
- New combat buttons follow the rules of phase 7 (clear combat).

## PHASE 9: RACES AND SUBCLASSES
Problem: race and subclass bonuses are flat numbers (+2 ATK = +4% damage), so at high levels they barely matter. Goal: each race has a clear role from level 1 to 30. Keep `RACE_BASE_STATS`, the Elf's wide dodge zone, and the Human's +10% EXP and extra skill point. All effects are percentages, so they keep mattering at every level. Put the logic in the existing hook system (`traits.ts`), not scattered through roomManager. Numbers in `constants.ts`.

**Each race: one passive (always on) and one race skill** (in the Habilidades menu, cooldown in own turns, server preview like other skills, counts as weakness "skill").

| Race | Role | Passive | Race skill |
|---|---|---|---|
| Humano | Leader | **Inspiración:** the Duo bar fills 25% faster while a living Human is in the fight (does not stack). Rescate brings allies back at 50% HP instead of 30%. | **Grito de Guerra** (cd 5): all living allies +20% damage until the end of the next round, Duo bar +15. Solo: +20% damage for you and heal 10% max HP. |
| Elfo | Precision | **Ojo Certero:** +10% crit chance (separate roll, like `critBonus`). Hitting a weakness gives +50% instead of +25%. | **Disparo Certero** (cd 4): a guaranteed crit that always counts as hitting the target's weakness. Never misses. |
| Enano | Protector | **Muralla:** your Defender cuts 35% instead of 20%. While you are alive, 25% of the damage aimed at an ally under 50% HP is taken by you instead (your DEF applies; never more than takes you to 1 HP). | **Provocar** (cd 4): every enemy attacks only you until your next turn, and you take -30% in that time. Update enemy intents at once to show "→ {name}". Boss area attacks still hit everyone. Solo: you take -30% and return 30% of the damage you take. |

Not in PvP: race skills are hidden and passives that involve allies do nothing.

**Subclasses** (replace the current flat perks in `SUBCLASSES` and `chooseSubclass`; existing players keep their subclass and get the new effect):
| Subclass | New effect |
|---|---|
| Caballero (Humano) | +25% damage to an enemy whose intent targets an ally. |
| Pícaro (Humano) | Suerte fails cost no HP and lower the streak by 1 instead of resetting it. |
| Mago (Humano) | Your burns last 3 turns, and your special burns every enemy. |
| Explorador (Elfo) | Your first attack in each fight is a guaranteed crit. |
| Invocador (Elfo) | A spirit fights with you: every 3rd turn of yours it hits a random enemy for 60% of your attack damage (counts as weakness "skill"). |
| Bailarín (Elfo) | After a perfect dodge your next attack deals +40% and the Duo bar gets +10. |
| Guardián (Enano) | +10% max HP. While Provocar is active, allies also take -15% damage. |
| Forjador (Enano) | Forge costs -25% and success chance +15 points (max 100%). Your forge bonuses count x1.5. |
| Berserker (Enano) | +1% damage for every 2% HP you are missing (max +40%). Under 30% HP, heal 10% of the damage you deal. |

**UI.** The race picker in the lobby shows role, passive and skill in one short line each (not stats). The subclass picker shows the new effect. Effects that trigger show a short line in the plain feedback ("Muralla: Bruno recibe 6 por Ana"). Add the race skills to the Consejo rules: Provocar when a heavy hit targets an ally under 50% HP, Grito de Guerra when 2+ allies can still act this round, Disparo Certero when the target has under 25% HP left.

## PHASE 10: SLOT MACHINE
Replace the rules of `spinSlot` and the UI of `client/src/ui/slotModal.ts`. Remove SLOT_ODDS and SLOT_COST_GOLD.
- **Cost:** 10 + 2*level gold. No boss key: those also open secret doors. The machine never takes keys again.
- **3 independent reels**, rolled on the server. Weights out of 20: Moneda 6, Espada 5, Poción 4, Gema 3, Estrella 2.
- **Retener:** after the first stop, the player holds any reels and re-spins the rest once for free, or keeps the result. The server stores the pending spin per player; closing, disconnecting or 20 s without an answer pays the current result.
- **Prizes** (bet = cost; best match only):
  - 2 equal: Moneda or Estrella x1 bet; Espada, Poción or Gema x0.5.
  - 3 Moneda: x4 bet. 3 Espada: item from the normal drop table. 3 Poción: whole group healed 50% + 1 potion each. 3 Gema: épico item.
  - 3 Estrella = JACKPOT: a mythic the player lacks (a random legendary if they own both) + the whole Bote.
- **Bote:** shared per room, starts at 200, grows by 10% of every bet, resets to 200 after a jackpot. Always visible.
- **Guarantee:** 60 spins by a player without a jackpot = the next one is a jackpot. Show the counter "Jackpot asegurado en N". Include it in save codes.
- **Ficha Dorada:** every boss win gives 1 to each player. Free spin with a guarantee: if the result is nothing or a pair, the player gets an item from the normal drop table instead. Include it in save codes.
- **Fever:** 3 spins in a row with no prize = the next spin has Moneda weight doubled.
- The existing redeemed-code mythic boost keeps working: 50% jackpot chance per paid spin.
- Bag full: offer to sell the new item or swap it.
- **Feel:** reels stop one by one, the third slows down when the first two match, glow by prize, screen shake and gold rain on JACKPOT, message to the whole room on 3 equal. Prize table visible at the side. Short sounds made with Web Audio, with a mute button; no audio files.
- Update the texts of region `sala-fortuna`.

## PHASE 11: TUTORIAL AND GUIDE BOOK (always last)
**Golden rule: one source of truth.** Numbers and item, set, boss and map texts come from `shared` constants, never retyped in the client. Where a later phase left a text only on the server, move it to `shared`.

**Tutorial** (rewrite `client/src/ui/tutorialModal.ts`)
- First game: a solo practice fight run fully in the client against a dummy, max 2 minutes, always skippable. One highlighted button per step, one sentence each, learning by doing: Atacar, read the enemy intent, Defender against a heavy hit, dodge, hit the weakness with the special, Suerte streak, potion. The step only advances when the player does the right thing. It gives no rewards and does not touch server state. The "? Tutorial" button replays it.
- After that, **one-time hints**: one generic function `hintOnce(id, text, targetSelector?)`, a small card that does not block the game. Show the first time each appears: shop, Forge, chest, fountain, quest board, event, boss, elite, burn/poison, item drop, set piece, cursed item, Duo bar full, fallen ally, entering each map, slot machine, level-up with skill points, race skill unlocked, subclass chosen, Aprendiz, gift menu, Apoyo.
- Max 1 hint at a time, max 20 words. Seen ids in localStorage (wrap in try/catch). "Desactivar pistas" option.

**Grimorio** (guide book, new file `client/src/ui/guideModal.ts`)
- Opens with key G or a HUD button, also during combat without pausing it. Search box on top, tabs at the side, short lines and tables, no long paragraphs.
- Tabs: Básico | Combate | Razas, subclases y habilidades | Objetos | Sets y Forja | Equipo (Duo, Trío, Apoyo, Relevo, Rescate, Aprendiz) | Enemigos y jefes | Mapas | Slot y Taberna | Glosario.
- **Collection:** items, elites and bosses show as "???" until the group finds or beats them; show "Objetos 12/47". Store discovered ids per player on the server and in save codes. Reward at 25/50/75/100% of items: 100/200/400 gold, then 1 Ficha Dorada + 500 gold.
- Combat "i" button: opens the Grimorio on the current map or boss page.
- Keep secrets: do not list redeem codes, the secret room or how to open it.
- Replace `GUIA_DE_JUEGO.md` with a one-page quick start that points to the Grimorio.

## PHASE 12: COMBAT EFFECTS (client only, all worlds)
Combat is only text and numbers. Make hits feel strong. No server or rule changes: use the roll/log data the client already gets.
**Floating numbers.** Over the hit enemy card or player row: white `-X` normal hit, big yellow `-X ¡CRÍTICO!`, grey `Fallo`, green `+X` heal, orange `-X oro` when gold is stolen (Gruk) and `+X oro` when it is paid back. Float up and fade in ~900 ms (CSS animation). `renderCombat()` rebuilds `overlay.innerHTML` on every update, so put the numbers in a separate fixed layer on `document.body`, positioned with the target's `getBoundingClientRect()` after the render. Do not break the scroll fix (`savedScroll` in `renderCombat`).
**Emoji portraits.** Every enemy card and player row gets a big emoji portrait (~48 px) in a round frame: frame colour by enemy role (glass/normal/tank), elite and boss get a gold frame. Map in `shared/src/constants.ts`: `ENEMY_EMOJI` by enemy name (fallback 👾) and `PLAYER_EMOJI` by class (race as a small badge). Hit: portrait shakes and flashes red; crit: bigger shake. Dead: grey with 💀.
**Big moments.** Boss defeated: screen flash + banner "¡<boss> ha caído!" for 1.5 s. Level up after a fight: short gold banner.
Low quality (`client/src/ui/quality.ts`) or `prefers-reduced-motion`: numbers only, no shake or flash.

## PHASE 13: VALDERROBLE REWORK (template for later worlds)
Theme: a goblin invasion led by Rey Trasgo Gruk. Players must learn to read the enemy intent. This phase may change Valderroble's map layout and its map rule.
**4 areas, village as hub** (`server/src/worldMap.ts`, 20x14 each). All share Valderroble's tier 1, levels 1-8, drops, exclusive and legendary (use the existing `parent` mechanism) but each has its own enemy list.
- `valderroble` = **Aldea** (hub, no fights): keep its current portals to other worlds, shop, spring and slot portal; remove the C tiles. Add portals to Bosque and Mina and a gate to Campamento that opens only with the full key.
- `valderroble-bosque` **Bosque del Roble**, `valderroble-mina` **Mina Abandonada**: fights, events, secrets, one captain each.
- `valderroble-campamento` **Campamento Trasgo**: the Gruk fight moves here from wherever it is now. The Aldea minigame tile becomes a normal random minigame.
**Quest: Llave del Campamento (3 pieces).** Aldea piece: a secret spot. Bosque piece: beat captain **Colmillo Alfa** (elite wolf). Mina piece: beat captain **Capataz Trasgo** (elite tank). Pieces belong to the whole room, saved. HUD shows one quest line with the next step ("Fragmentos 2/3: derrota al Capataz en la Mina"). First full key: 150 gold. Captains drop one guaranteed raro item. Each area also has 2 hidden secret spots (look like grass, glow softly when a player is next to them) with gold or a consumable.
**Enemies that telegraph** (use the Phase 7 intent system; each move shows one round before it happens, with what to do):
- Bosque: Trasgo Saqueador "Va a robar una poción" (hit it this round or lose a potion), Lobo Huargo "Aullido: golpe pesado" (Defender), new Trasgo Arquero "Apunta a <jugador>" (that player Defender).
- Mina: Bandido del Robledal "Se cubre" (-50% damage taken for 1 round: hit someone else), new Trasgo Minero "Explosivo en 2 rondas" (area hit, kill it first).
- Campamento: a mix of all of them.
**Map rule: Trampas Trasgas** (replaces Flores del Roble; delete the flower code and constants). Fight areas only. At the start of each round one player action is trapped: random among Atacar, Habilidad, Suerte and Especial, never Defender or potions. Mark that button with 🪤 and log it. Using it still works but costs the user 10% max HP. Numbers in constants.
**Gruk.** Keeps `gold_thief`, now shown with the orange gold numbers. New: summons a goblin. He blows a horn (intent one round before) every 3 rounds if fewer than `1 + floor(players/2)` adds are alive; add = Trasgo Saqueador with 40% HP, no drops. Lower Gruk's HP 10% to keep fight length.
Add to the Grimorio: the 4 areas, the quest, Trampas Trasgas, the new enemies and captains. Keep saves working: new fields default when missing.

## PHASE 14: POKÉMON-STYLE BATTLE SCREEN (client only)
The combat window feels like a menu, not a fight. Rebuild the layout of `client/src/ui/combatModal.ts` and its CSS. No rule or server changes. Keep everything Phase 7 and 12 added: enemy intent, previews, weakness tags, two-tap confirm, Consejo, keyboard keys, unlock by level, floating numbers, emoji portraits, banners.
**Full screen.** The fight covers the whole screen with a background coloured by the region theme. It must fit a 1366x768 Chromebook screen and a phone with no page scroll (so the scroll-keeping code can go if nothing scrolls any more).
**Scene.** Enemies (up to 3) top right, each on a small ground ellipse with portrait, name, HP bar and intent. Party (up to 4) bottom left, the same way, closer to the camera (bigger). The player's own character is a bit bigger and marked "Tú". The menu sits at the bottom, under the scene.
**Turns.** A turn order bar of small portraits across the top, current one highlighted, next ones after it. The acting character steps forward and glows. When your turn starts, a big "¡Tu turno!" banner for ~1 s.
**4 buttons.** Luchar (opens Atacar, Habilidades, Suerte as a sub-menu), Objetos, Equipo, Defender. Big, 2x2, one icon and one word each, the detail only in the preview line. Keys 1-4 for the main buttons, 1-n inside a sub-menu, Esc to go back.
**Animations.** The attacker lunges toward the target and back (~300 ms). One effect per action: slash on hit, shield glow on Defender, sparkle on potion/heal, spinning coin on Suerte, flash on a skill, both portraits lunge on Dúo/Trío. Enemies lunge too when they attack. Low quality or `prefers-reduced-motion`: no movement, effects only as a short colour flash.
Combat log stays, collapsed by default to the last 2 lines, tap to expand.

## PHASE 15: ELF TRIPLE DODGE
The Elfo's dodge becomes high risk, high reward. Only when the Elfo is the target of a single-target enemy attack; area attacks and other races keep the current single bar.
**3 bars in a row.** The same bar as now (`showDodgePrompt` in `client/src/ui/combatModal.ts`), shown 3 times one after another. Each bar only checks perfect or not: perfect zone ±11 on bar 1, ±8 on bar 2, ±5 on bar 3 (no medium zone for the Elfo). A press outside the perfect zone or no press ends that bar as a miss and the next bar starts. Show "Esquiva 1/3, 2/3, 3/3" and a ✓/✗ per bar.
**Reward by perfects** (constants `ELF_DODGE_PCT = [0, 10, 40, 75]`, index = number of perfects): 0 → 0%, 1 → -10%, 2 → -40%, 3 → -75%. The result line says e.g. "¡2/3 perfectas! (-40% daño)".
**Server.** New payload `combat_dodge { perfects: 0-3 }` for an Elfo target (validate: integer 0-3, only from that target, only for an Elfo, once per attack). `markPlayerDodged` stores the reduction from `ELF_DODGE_PCT`. The enemy telegraph window (`windowMs` in `server/src/index.ts`, now 1700 / speed) is 3x for an Elfo target so the 3 bars fit. Only 3 perfects count as a perfect dodge for everything that reacts to one (Duo bar gain, Bailarín, Alas de Gárgola, Uriel count, `onPerfectDodge` traits); 0-2 perfects count as a bad dodge for those effects (the 10%/40% reduction still applies). Remove the Elfo's old wider perfect zone (`perfectBand` 11 and the `wide` class) and any race text that mentions it; Túnica Ligera does not change the Elfo's ladder (say so in its text for Elfos).
**Shield badge.** `reductionInfo` / `DamageReductionInfo`: for an Elfo show "Si esquivas: 1 perfecta -10%, 2 -40%, 3 -75%" instead of perfect/medium.
Update the race text (lobby, subclass/race lines in `shared`) and the Grimorio: "Elfo: triple esquiva. 1/2/3 perfectas = -10/-40/-75% de daño; los fallos no reducen nada."

## PHASE 16: BIGGER, FINER MAPS (camera follows the player)
Goal: 4x more squares to edit (each old square = 2x2 new ones) and 1.5x more space to walk. This phase may change the 4 Valderroble map layouts (converted, not redesigned).
**Sizes.** `TILE_SIZE` 64 → 48 (shared). Maps may have any width/height (remove the 20-wide check in `parseGrid`; all rows of a map must be the same width). The 4 Valderroble maps (`valderroble`, `valderroble-bosque`, `valderroble-mina`, `valderroble-campamento`) become 40x30. Every other map stays 20x15 for now (they will be redrawn later).
**Convert the 4 maps with a script, not by hand** (run once, then delete the script). Each old square becomes a 2x2 block. Walls, water, path, grass and X: all 4 squares the same. Special squares (P E C A K S F L Q M H): only the top-left square of the block keeps it; the other 3 become path if the old square had a path neighbour (up/down/left/right), else grass. Multiply by 2: spawn, every portal's x/y in these maps, every portal `targetX/targetY` that points INTO these maps (from any map, including sala-fortuna, sala-secreta, santuario-roble, nave-rota), `SECRET_SPOTS` of these maps, and any other hard-coded coordinate for them (grep the region ids). The Campamento boss corner moves to the old spot x2. Also convert the existing editor file `server/maps/valderroble.json` with the same rules, so the user's edit is kept (the override must match the new 40x30 size).
**Camera.** The Phaser game size becomes a fixed view of 1280x960 (what the screen shows today), `Scale.FIT` stays. The camera follows the player with bounds = the map size, so a 40x30 map (1920x1440) scrolls; a smaller map (20x15 = 960x720) is centred in the view. DOM labels (`positionDomLabel`, the DOM overlay) must use the camera (world → screen) instead of % of the map, and hide when off-screen. Clicks already use `pointer.worldX/worldY`: check click-to-move still works after scrolling. When the map changes, update the camera bounds; no need to rebuild the game.
**Sizes of things.** Everything drawn per square already uses `TILE_SIZE`. Player avatars, roaming monsters and other fixed-pixel drawings scale by `TILE_SIZE / 64` so a player fits one small square. Text labels keep a readable size.
**Movement.** One step = one small square. Halve the step time so walking across the ground feels as fast as before. Roaming monsters and the blue creature move the same way.
**Editor** (`server/editor/editor.html`): use each map's own width/height everywhere (grid columns, landing x/y limits, checks). Square size 20 px when the map is wider than 20, 32 px otherwise; the grid scrolls if it does not fit.
**Check before finishing:** walk through all 4 Valderroble maps and every portal both ways, the boss, captains, secret spots and the quest key still work, and the 20x15 maps (slot room, Claro Secreto) still open.

## PHASE 17: 2X MAP AREA AND SMOOTH WALKING
Goal: the 4 Valderroble maps get 2x more ground per side, walking speed per square stays the same, and walking looks smooth. This phase may change the 4 Valderroble map layouts (converted, not redesigned).
**80x60.** Convert `valderroble`, `valderroble-bosque`, `valderroble-mina`, `valderroble-campamento` from 40x30 to 80x60 with a one-time script (delete it after), same rules as Phase 16: each square becomes a 2x2 block; walls, water, path, grass, X fill all 4; special squares (P E C A K S F L Q M H) only on the top-left square, the other 3 become path if the old square had a path neighbour, else grass. Multiply by 2: spawn, portal x/y in these maps, every `targetX/targetY` pointing into them (from any map), `SECRET_SPOTS` of these maps, the Campamento boss corner and any other hard-coded coordinate for them (grep the region ids). Convert `server/maps/valderroble.json` the same way so the user's edit is kept. `TILE_SIZE` stays 48; other maps stay 20x15.
**Big maps on Chromebooks.** An 80x60 map is 3840x2880 px: bake the static map (`bakeStaticMap`, shadows) in chunks of at most 1024x1024 so no texture goes over the WebGL limit, and only draw markers/labels near the camera if it helps performance.
**Speed.** Same squares per second as now (`MOVE_COOLDOWN_MS` unchanged). Crossing a map takes longer; that is intended.
**Smooth walking** (`client/src/game/OverworldScene.ts`):
- Always glide between squares on every quality (no jumping). Tween duration = `MOVE_COOLDOWN_MS` with linear ease, so holding a key is one continuous glide with no stop-start.
- Walking bounce: while moving, the avatar bobs up and down a few px and leans slightly toward the direction (left/right); it settles back when it stops. Other players and roaming monsters glide and bob too.
- Dust: a small dust puff at the feet every 2nd step, fades in ~300 ms. Off on low quality.
- Smooth camera: follow with lerp ~0.12 (no snapping); snap instantly only when entering a map through a portal.
- `prefers-reduced-motion`: glide only, no bounce, dust or camera lerp.
**Editor** (`server/editor/editor.html`): zoom buttons (− / +, square size 8-32 px, default 12 px for maps wider than 40) and the grid scrolls; brush size 1, 2 or 4 squares (paint a 1x1, 2x2 or 4x4 block; portals and the spawn are always 1 square).
**Check before finishing:** walk through all 4 Valderroble maps and every portal both ways, boss, captains, secret spots and the quest key work, and the editor opens and saves an 80x60 map.

## PHASE 18: EDITOR CONTENT (events, secrets, chests, enemies, signs, triggers)
Goal: the user builds map content in the editor (`server/editor/editor.html`), not only tiles. Everything is saved in the same file `server/maps/<id>.json` (new optional sections) and committed to GitHub like today. Server: validate each section on its own; a bad section is ignored with a `[maps]` log and the rest of the map still loads (the code version of that section is used). Keep the editor's current tools; add a tab bar: Casillas | Contenido | Enemigos.
**Sections in the map file:**
- `tileEvents`: `{ "x,y": Event }` on ! squares, same shape as an entry of `events.json` (title, narration, 3 choices with label, outcomeNarration and effects that events already support). That square always shows this event instead of a random one. Editor: click a ! square → form with title, text, 3 choices and their effect fields (only effects the event code already supports, picked from a list).
- `secrets`: replaces `SECRET_SPOTS` for this map: `{ id, x, y, gold?, item?, piece? }`. Editor: place/move/delete 🔸, choose reward; key pieces keep their id (cannot delete a quest key piece, only move it). The client must get secret positions from the map data, not from shared constants.
- `chests`: `{ x, y, rarity }` on H squares (fixes the "Cofre necesita datos en el código" note). Editor: click an H square to pick rarity.
- `enemies`: `{ pool: [{ name, weight }], eliteChance?, roaming?: number }`. Names from any existing enemy list (all regions, captains not allowed). Fights on C squares pick from this pool by weight. Editor tab Enemigos: list with weights, elite % (0-50) and roaming monster count (0-12).
- `triggers`: `{ id, x, y, visible?: 'none' | 'sign' | 'npc', icon?, once: boolean, actions: Action[] }`. `once` = once per room (saved in the room). Actions run in order:
  - `text`: lines `[{ speaker?, emoji?, text }]` shown as a dialogue box, one line per tap. Signs and NPCs are triggers with `visible` set (sign 🪧 or any emoji) and a `text` action.
  - `hp`: `{ pct }` damage (negative) or heal (positive) to the player who stepped, never below 1 HP.
  - `gold` / `item`: give gold (can be negative, not below 0) or an item id.
  - `switch`: `{ squares: [[x,y]...], to: tile char }` toggles those squares between their map tile and `to` (doors, bridges). State saved per room and sent to all players; walls opened this way are walkable.
  - `fight`: enemy names (1-3), optional elite; `event`: an event id from `events.json` or an inline Event.
  Editor: tool "Disparador" places a trigger, side form edits its actions (add/remove/reorder), and "switch" squares are picked by clicking the map. The walk test runs `text`, `switch` and shows the others as a message.
**Checks in the editor:** every ! has an event or is random (say which), chests have a rarity, secret spots and triggers are on walkable squares, switch targets exist, enemy pool not empty when the map has C squares.
Update the Grimorio only where map content is listed (secret count, enemies).

## PHASE 19: GAME MASTER PANEL, LIVE AND TIMED EVENTS
Goal: the user (only with `EDITOR_PASSWORD`) runs his game like a game master.
**Secret panel.** In the game, Ctrl+Shift+G (and a hidden tap: 5 taps on the room code in the HUD, for touch) opens a password box. The server checks it against `EDITOR_PASSWORD` (timing-safe, max 5 wrong tries per socket per 10 min) and marks that socket as GM until it disconnects. Every GM action is checked on the server; non-GM sockets are refused. The panel only acts on the GM's current room. Tabs:
- **Pelea:** start a fight now for the group: pick 1-3 enemies from any enemy list, elite on/off, or a boss from any region (with its mechanic).
- **Anuncio:** text (max 140 chars) shown as a big banner on every screen in the room for 6 s and in the log.
- **Eventos en vivo** (each with minutes 5-120, a running list with time left and a Stop button; a banner tells players when one starts and ends):
  - Doble oro / Doble EXP / ambos: fight, boss and chest rewards x2.
  - Invasión: N (1-10) extra roaming monsters on the current map, chosen elite % (0-50).
  - Búsqueda del tesoro: N (1-8) chests of a chosen rarity on random walkable squares of the current map; first to step opens it; they vanish when time ends.
  - Asalto de jefe: a boss (any region) appears on a walkable square as a boss marker; stepping on it starts that boss fight (no monster keys needed); it vanishes when beaten or time ends.
**Timed events.** Configured in the editor (new tab "Eventos programados"), saved to `server/maps/schedule.json` on GitHub (validated like maps, ignored if bad). Each entry: type (Doble oro, Doble EXP, ambos, Invasión, Búsqueda del tesoro), its settings, and either a date range (start/end date-time) or weekly (days + from/to time). Times are Europe/Madrid. While active they apply to every room automatically (invasion and treasure on the map each room is on, renewed when it changes map), with the same banners. Show active and next timed events in the HUD tooltip.
Live and timed effects never stack the same multiplier twice (Doble oro twice = still x2). Nothing from this phase is saved in save codes.
