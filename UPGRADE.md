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

# ROADMAP 2 (Phases 20-33). Do them in order, one per run.
Shared rules for this roadmap: Spanish player text, short (one line where possible). Every new thing that has a picture uses the art system from Phase 25 with an emoji fallback until the PNG exists. Keep saves working (new fields default when missing). After each phase, update the Grimorio data it touches.

## PHASE 20: EXP AND LEVEL-UPS
The EXP need grows exponentially (`xpForNextLevel` = 120 x 1.16^(L-1): 232k at level 52). Replace it and give fixed EXP amounts instead of shares.
**Need per level** (`shared/src/constants.ts`): `xpForNextLevel(L) = round5((2.5 + 0.07*(L-1)) * (20 + 6*L))` → L1 65, L5 140, L10 250, L20 535, L30 905, L52 2015, L60 2520. Saves: if a player's `xp` is above the new need, keep `need - 1`.
**Fixed EXP by source** (E = enemy level, L = player level), all in one constant table `XP_REWARD`:
- Normal fight: 20 + 6E (each player). Elite: x1.5. Captain: 60 + 12E. Boss: 150 + 20E.
- Story event: 30 + 3L. Main quest step: 200 + 10L. Villager request: 50 + 8L. Hunt: 100 + 10L. Collectible set complete: 150 + 10L.
- Chest: común 15, raro 30, épico 60, legendario 100 (+2L each). Secret spot: 20 + 2L.
Delete `XP_SHARE`, `normalFightXpShare`, `XP_SHARE_BY_RARITY` and the share maths; keep the catch-up multipliers (Aprendiz), the overlevel cut and Doble EXP. Write a small simulation script (`scripts/xp-sim.ts`, not shipped) that prints fights per level 1-60 (target: ~2.5 at L1 rising slowly to ~6 at L52) and tune only if it is off.
**Level-ups that feel good:** full-screen gold banner "¡Nivel X!" with the stat gains listed (+Vida, +Ataque...) and what unlocked (talent point, new skill slot...). Every 5 levels a milestone: a chest of the next rarity tier (5 común, 10 raro, 15 raro, 20 épico, 25 épico, 30+ legendario) and a title shown under the name ("Novato", "Veterano"... list of 8 in constants).

## PHASE 21: STATUS EFFECTS YOU CAN SEE
Add statuses and make every status obvious. One table `STATUS_DEFS` (id, name, emoji, colour, short text, stacks?, max turns).
**Statuses:** existing Quemadura and Veneno, plus: Aturdido (loses next turn), Congelado (loses next turn, takes +20% from the next hit, then thaws), Furia (+30% damage dealt, +15% taken), Débil (-25% damage dealt), Lento (acts last in the round), Escudo (absorbs X damage, shown as a number), Regeneración (heals X% at turn start). Players and enemies can have them. Turn length 1-3, numbers in constants.
**Showing them:**
- Portraits: small icons under the HP bar with turns left (tap/hover for the one-line text), and the portrait glows the colour of its strongest status. Escudo shows its remaining points.
- Lost turn (Aturdido/Congelado): stars or ice over the portrait, the portrait shakes, a floating "Pierde el turno" over it, and that turn shows crossed out in the turn order bar.
- Damage over time is applied on its own at the START of the victim's turn (never added into a hit), with its own floating number in the status colour and emoji (🔥 orange burn, ☠️ green poison) and its own log line "🔥 Quemadura: -12".
- Escudo absorbing shows a blue "-X 🛡️" number; Regeneración a green "+X 💚".
Give some existing enemy specials and skills these statuses where it fits (Gruk's horn = Furia on goblins, Lobo Huargo bite = Veneno as now, Trasgo Minero explosion = Aturdido 1 turn).

## PHASE 21B: PACING FIX (do this before Phase 22)
A friend reached level 54 alone in 2 hours in Valderroble. Causes found in the code: events, chests, secrets and the HUD mission give EXP that grows with the PLAYER level and no overlevel cut applies to them; fight and event squares repeat every 12 s (farming); the overlevel cut never goes under 10%. Target (simulated): normal play level ~9 at 1 h, ~12 at 2 h, ~13 at 3 h; hard farming ~15 at 5 h, ~17 at 10 h; never exponential.
**EXP need** (replaces the Phase 20 formula): `fightsPerLevel(L) = 3 + 17 * (1 - e^(-(L-1)/7))`, `xpForNextLevel(L) = round5(fightsPerLevel(L) * (15 + 4*L))` → L1 55, L3 195, L5 365, L8 645, L10 840, L15 1325, L20 1795, L30 2665, L52 4455.
**EXP rewards** (`XP_REWARD`): normal fight 15 + 4E (elite x1.5), captain 50 + 10E, boss 120 + 16E, event 20 + 3W, HUD mission / villager request 30 + 5W, secret 15 + 2W, chests común 10, raro 20, épico 40, legendario 70 (+2W). E = enemy level, **W = the world level of the map (party level clamped to the world's minLv-maxLv), never the raw player level** (fix every place that uses `player.level` for EXP). Main quest, hunts and collectible sets keep their Phase 20 amounts but with W.
**Overlevel cut on ALL EXP and gold** (fights, events, chests, secrets, missions, quests): x0.6 per party level above the world's maxLv, floor 5% (`OVERLEVEL_REWARD_CUT` becomes a factor 0.6, `OVERLEVEL_REWARD_MIN` 0.05).
**World levels:** Valderroble and its 3 areas: levels 1-10.
**Anti-farming:** each fight square has its own cooldown of 90 s per room (`COMBAT_TILE_COOLDOWN_MS`), each event square 5 min per room, and the same event cannot pay EXP/gold twice to a room within 30 min (it still plays, with "ya conocéis esta historia" and no reward). The HUD mission advances every 5 fights instead of every fight/portal/event count it uses now (keep its other rules).
**Gear limits:**
- Valderroble drops (fights, chests, events, secrets, slot machine, milestone chests while the party is in a tier-1 world) are at most **raro**. Exceptions: Gruk's legendary and Valderroble's exclusive item.
- Fewer rare drops everywhere: halve the épico and legendario chances of normal fights (keep the table in constants).
- Boss legendary: guaranteed the first time a room beats that boss, then 10%.
- Boss cooldown: the same boss can be fought again by a room only after 20 min (the boss square shows the time left).
- Forge cap per world: the max forge level of an item is the highest world tier the room has visited + 1 (Valderroble: +2). The Forja says so.
**Old saves (one time, on load):** if level > 15, set level 15 with 0 EXP; forge levels above +2 go down to +2. Items are kept. Show once: "Rebalanceo: el juego se ha equilibrado. Tu personaje queda en nivel 15 y tus mejoras de forja en +2. Conservas tus objetos." Mark the save so it never happens twice.
Write `scripts/xp-sim.ts` (not shipped) that prints the level reached after 30/60/120/180/300 min of normal play (a fight every 75 s, event every 4 min) and farming (fight every 35 s), and check it matches the target above.

## PHASE 22: SKILL TREES (engine, menus, loadout) + HUMANO TREES
**Model.** Each of the 9 subclasses has its own tree: 3 paths x 3 skills (tier 1 Común, tier 2 Raro or Épico, tier 3 Legendario). Each skill has ranks 1-3 (1 talent point per rank); rank changes numbers only. Exclusive: only ONE tier-3 Legendario per tree (taking one locks the other two), and each tree has one exclusive pair at tier 2 (marked ⚔️). Talent points: 1 every 2 levels from level 2 (17 by level 34), point cap 16 (about 60% of a tree). Respec: free below level 10, then gold at the trainer/shop. Separate from the existing skill points; do not break them.
**Every skill:** id, name, emoji, rarity, one-line description (max 70 chars), cooldown, target type, effect using existing combat maths and Phase 21 statuses, rank numbers. Data in `shared/src/skills.ts`.
**Scrolls.** Rare skill scrolls (Raro to Legendario) drop from bosses, captains and hunts; any class can learn them; they do not use talent points.
**Menus.** HUD button "Talentos": the tree as 3 columns with nodes coloured by rarity, locked/exclusive states clear, tap a node for its line and rank cost. **Loadout before each fight:** when a fight starts, a quick screen shows your learned skills (tree skills, scrolls, class special, race skill all compete) and you pick max 4 (last loadout preselected; "Listo" button; auto-confirms after 10 s with the last loadout). The Luchar menu then shows Atacar, Suerte and those 4. Cooldowns as now.
**Content now:** write the 3 Humano trees (Caballero, Pícaro, Mago), fitting their perks and Humano = leader. 27 skills. Balance against current damage numbers; no skill over 2.2x an Atacar except Legendarios (max 3x with a long cooldown).

## PHASE 23: ELFO TREES
Write the 3 Elfo trees (Explorador, Invocador, Bailarín) with the Phase 22 system: Elfo = precision and the triple dodge. 27 skills, same balance rules.

## PHASE 24: ENANO TREES
Write the 3 Enano trees (Guardián, Forjador, Berserker): Enano = protecting allies. 27 skills, same balance rules. Then simulate 2-player fights at levels 5, 15, 30 with random legal builds and nerf anything that wins fights alone.

## PHASE 24B: MINIMAP
**Corner minimap:** bottom right, 180x180 px square, a button to collapse it to a small map icon (state remembered in localStorage). Hidden during fights and full-screen modals.
**Shows:** the ground colours of the map (simplified, one pixel block per square), you as a bright pulsing dot, friends as dots in their player colours, fight / event / shop / spring / slot / boss / captain squares as tiny icons, portals as a small swirl (no names), and a gold star on the next objective: the quest log's current step target once Phase 31 exists; until then the next key piece or captain of the Valderroble key quest.
**Fog of war:** squares are hidden (dark) until any player of the room has been within 6 squares of them. Saved per room and per map in the room state (a compact bitmask), included in the room save, shared by the whole group. Icons and the star only show on explored squares (the star may show at the edge as an arrow if unexplored).
**Zoom:** + / − buttons on the minimap. 4 levels: 16x12 squares around you, 32x24, 64x48, whole map. Centred on you except at "whole map".
**Big map:** tap the minimap or press M: a full-screen map of the current map with the same fog, all icons, a legend, the map name and the zoom buttons; M, Esc or a close button closes it. No click-to-walk.
**Performance:** draw the map image once per map (and update only newly explored squares) on an offscreen canvas; redraw the dots ~10 times per second; nothing on low quality except the dots and the base image.

## PHASE 25: ART SYSTEM (pixel art pfps from Nano Banana)
**Files.** `client/public/art/<type>/<id>.png`, types: `characters` (class_race, e.g. `fighter_elf`), `npcs`, `enemies`, `bosses`, `items`, `skills`, `statuses`, `traits` (map traits), `tiles` (Phase 27). Portraits/icons 64x64 PNG with transparent background, drawn with `image-rendering: pixelated` at 2x or 3x. One helper `artUrl(type, id)` + `<img>` with `onerror` → the current emoji. Preload what the current screen needs only.
**Use it everywhere a thing has a face or icon:** combat portraits, turn bar, HUD, inventory, shop, loot popups, skill tree, loadout, Grimorio cards, status icons.
**ART_LIST.md** (repo root, generated by a script from the game data): one line per needed file: path, name, and a short visual description in English for the prompt (e.g. `enemies/trasgo_saqueador.png — small green goblin thief with a sack, dagger`). Group by type, mark which exist. Add at the top the style prompt: "Pixel art, 64x64, single character centered, transparent background, 1px dark outline, limited 24-colour palette, soft top-left light, no text, fantasy RPG".

## PHASE 25B: SPRITE SHEET UPLOAD IN THE EDITOR
The user makes art with Nano Banana as 3x3 sprite sheets on a solid magenta (#FF00FF) background. Add an "Arte" tab to the map editor (`server/editor/editor.html`) that turns a sheet into the game's 64x64 PNGs (Phase 25 paths) and saves them to GitHub with the same token.
**Sheet list** (shared constant `ART_SHEETS`, also used by the editor; order = left to right, top to bottom):
- `characters` (3x3, folder characters): fighter_human, fighter_elf, fighter_dwarf, wizard_human, wizard_elf, wizard_dwarf, rogue_human, rogue_elf, rogue_dwarf
- `items-1` (3x3, items): potion, bomb, elixir, scroll_gust, scroll_oak, scroll_bolt, scroll_song, scroll_dragon, scroll_eclipse
- `items-2` (3x3): weapon_rusty, weapon_club, weapon_chipped, weapon_elven, weapon_bloody, weapon_crossbow, weapon_fiery, weapon_ice, weapon_sister
- `items-3` (3x3): weapon_titan_hammer, weapon_hydra_fang, weapon_astral, weapon_reaper, weapon_warg_fang, weapon_ash_sting, weapon_giant_pincer, armor_leather, armor_patched
- `items-4` (3x3): armor_woodshield, armor_steel, armor_thorns, armor_light, armor_embers, armor_glacial, armor_twin, armor_frost_mantle, armor_eternal
- `items-5` (3x3): armor_leviathan, armor_damned, armor_yeti_hide, armor_gargoyle_wings, amulet_clover, amulet_wolf, amulet_purse, amulet_dice, amulet_flask
- `items-6` (3x3): amulet_whistle, amulet_ember, amulet_blackflake, amulet_bond, amulet_goblin_crown, amulet_ash_heart, amulet_emperor_eye, amulet_blood_pact, amulet_witch_cauldron
- `items-7` (2 columns x 1 row): amulet_sentinel_lens, amulet_quartz_core
New sheets for enemies, bosses, skills and statuses are added to this list later (same format); new items go to a new sheet, never reorder existing ones.
**Slicing (in the browser, canvas):** pick the sheet from the list, upload the PNG. Split into the grid by equal division, then inside each cell: pixels close to magenta (colour distance < 90) become transparent and magenta-tinted edge pixels are de-spilled; crop to the non-transparent bounding box, keep the aspect ratio, fit into 64x64 with 2 px padding using area-averaging downscale, then reduce to max 32 colours and make alpha hard (0 or 255). Show a preview grid with each result next to its id (and the current image if one exists), a checkbox per image, and a "Rehacer" option per cell to nudge the crop if the model misaligned a cell.
**Save:** "Guardar en GitHub" commits the checked PNGs to `client/public/art/<folder>/<id>.png` (GitHub contents API, base64 of the PNG bytes, one commit per file is fine; show progress). Render then rebuilds and the game shows them (emoji fallback until then).

## PHASE 26: GRIMORIO REWORK
The Grimorio is too much text. Rebuild it as cards: every enemy, boss, item, skill, status, map and rule is a card with its picture (Phase 25), name, rarity colour and ONE line; tap opens a detail panel with at most 3 short lines and key numbers as chips (⚔️ 12, 🛡️ 20%). Search box and filters (type, rarity, world). Rules pages: max 3 lines per rule with an icon, grouped (Combate, Esquiva, Estados, Talentos, Mundo). Undiscovered enemies/items show as a dark silhouette "???". Keep the collection counter and its reward.

## PHASE 27: DECORATION TILES, BLOCKING, STAMPS AND DEPTH
**Tile layer model.** A map has: ground (current chars) + a decoration layer (`decor` in the map file: list of `{ id, x, y }`) so decorations sit on top of any ground. Every decoration has `blocks` default (trees, houses, rocks, fences, tents, crates block; flowers, tall grass, mushrooms, rails, lamps do not) and the editor can override it per placed piece (toggle).
**Ground variety** (new ground chars): grass in 4 shades (light, normal, dark, dry), dirt, sand, stone floor, wooden floor, bridge (walkable over water), stairs. Drawn in code with small per-square variation (seeded noise) so big areas do not look flat.
**Decorations** (images from Phase 25, `tiles/`; code-drawn fallback): nature (oak, pine, bush, flowers x3, rocks x2, tall grass, mushrooms, log, stump), village (house small 3x3, house big 4x4, roof variants, fence, gate, well 2x2, cart 2x1, market stall 2x2, lamp post, barrels, sign), goblin/dungeon (tent 2x2, totem, campfire, mine rail straight/corner, mine cart, crates, torch wall, cave entrance 3x2). Multi-square pieces are placed as one stamp with an anchor (bottom-left) and a footprint.
**Depth.** Tall pieces (trees, houses, tents, totems, lamp posts) have a top part drawn above players: walking behind a tree or house hides the player's lower body behind it; the top becomes 50% transparent while a player is behind it. Sort sprites by their bottom y.
**Editor:** new "Decoración" palette with thumbnails, stamp preview showing the footprint, blocking toggle, delete tool, layers toggle (ground / decor). Checks warn if a blocking piece covers a portal, event or the spawn.

## PHASE 27B: MORE DECORATIONS AND GROUND ART
Add pieces and ground pictures that the user is already drawing as sprite sheets. Use exactly these ids and this order in `ART_SHEETS` (never reorder; sizes come from `tileArtSize`, ground art is 64x64).
**New decorations** (`DECOR_DEFS`, footprint [w,h] / drawn [dw,dh] / blocks / layer):
- Sheet `tiles-5` (nature, autumn and dead): `oak_autumn` Roble otoñal [1,1]/[2,2.5] blocks; `birch` Abedul [1,1]/[1.5,2.75] blocks; `birch_autumn` Abedul otoñal [1,1]/[1.5,2.75] blocks; `dead_tree` Árbol seco [1,1]/[2,2.5] blocks; `dead_bush` Matorral seco [1,1]/[1,1] blocks; `fallen_leaves` Hojas caídas [1,1]/[1,1] no, flat; `leaf_pile` Montón de hojas [1,1]/[1,1] no, cover; `pumpkins` Calabazas [1,1]/[1,1] blocks; `haystack` Pajar [2,1]/[2,1.75] blocks.
- Sheet `tiles-6` (dungeon, goblin camp): `spikes` Estacas [1,1]/[1,1.25] blocks, fill; `goblin_banner` Estandarte trasgo [1,1]/[1,2.25] blocks; `cage` Jaula [1,1]/[1,1.5] blocks; `bone_pile` Montón de huesos [1,1]/[1,1] no, flat; `skull_pole` Poste de calaveras [1,1]/[1,2] blocks; `weapon_rack` Armero [2,1]/[2,1.5] blocks; `war_drum` Tambor de guerra [1,1]/[1,1.25] blocks; `cooking_pot` Olla trasga [1,1]/[1,1.25] blocks; `palisade` Empalizada [1,1]/[1,1.5] blocks, fill.
**Ground pictures** (new art type folder `ground`, 64x64, sheets `ground-1` 3x3: grass, grass_light, grass_dark, grass_dry, path, dirt, sand, stone_floor, wood_floor; `ground-2` 2x2: water, wall, bridge, stairs). When a ground picture exists, the baked map uses it for every square of that type (drawn at TILE_SIZE, pixelated) instead of the code-drawn colour; keep the existing edges/blending between different ground types on top. To hide repetition, grass, dirt, sand, path and grass shades use a random 90° rotation and/or flip per square (seeded by x,y); wood_floor, bridge, stairs and wall never rotate. Water keeps its Phase 30 animation (if any) on top. Ground pictures fill the whole cell, so in the editor's Arte tab do not warn "casi no hay fondo magenta" for `ground` sheets, and cut them to the full cell minus the magenta gap without the transparent padding.
Add the new pieces to the editor's Decoración palette (with their code-drawn fallback, simple shapes are fine) and to ART_LIST.md.

## PHASE 28: VILLAGES (enterable houses, walking villagers, services)
- **Interiors:** a house's door square is a portal to a small interior map (e.g. 16x12) made in the editor like any map (new map type "interior": no fights, inside lighting, back door returns you to the door square + 1 down). Editor: "Nueva sala interior" button creates one and links the door.
- **Villagers:** NPCs placed in the editor (`npcs` in the map file): name, picture id, wander area (rectangle) or fixed, dialogue lines (Phase 18 text format), optional role. They walk slowly inside their area, never through blocking squares or players; stepping next to one and pressing E/tapping talks.
- **Services inside buildings** as NPC roles: Herrero (the Forja), Sanador (full heal for gold), Tabernero (tavern/rumours: gives a hint for the main quest), Maestro (talent respec, Phase 22), Tienda (current shop). The old outdoor shop/spring squares keep working.

## PHASE 29: VISIBLE ENEMIES THAT PATROL AND CHASE
Roaming monsters become visible enemies with their picture (Phase 25) and type shown on hover/tap. Editor (`patrols` in the map file): place an enemy group (1-3 names, elite?) and draw its route (list of squares, loops back and forth). Behaviour: walk the route at ~2 squares/s; if a player comes within 4 squares and has line of sight (no blocking decor), chase at 3 squares/s for up to 8 squares, then return to the route. Touching it starts that fight. Avoidable: players walk faster (8/s) and can sneak past; tall grass hides a player (no chase). After the fight it respawns after 3 minutes. The old random C-square fights stay.

## PHASE 30: LIVING MAPS (animation, critters, day/night, weather)
- **Animated ground:** water ripples, swaying tall grass/flowers, flickering torches and campfires (cheap: a few frames or tweens, paused off-screen; off on low quality).
- **Critters:** birds, butterflies, rabbits, fireflies at night, per map theme; they flee when a player comes within 2 squares. Max 8 per map, none on low quality.
- **Day/night:** full cycle every 20 minutes of real time, same for everyone in the room (server clock): dawn, day, dusk, night tint; lamps, torches and campfires glow at night. Interiors ignore it. Some events/critters only at night.
- **Weather per map** (set in the editor: none, rain, fog, falling leaves, snow, sparks): particles over the camera, light, off on low quality. Weather may change randomly between 2 options set in the editor.

## PHASE 31: MAIN STORY, QUEST LOG AND CHAPTERS
**Story.** Arc 1 (worlds tier 1-3): a fallen knight, **Sir Aldric el Caído**, former champion of Valderroble, now leads the monster armies to claim the power sealed under the old oak. Each world is a chapter that reveals more of his past. Arc 2 (tier 4+): defeating Aldric cracks the seals and wakes an ancient curse across the worlds (written later). Put the story data in `shared/src/story.ts`: chapters → steps (id, text, objective type: talk to NPC, beat fight/captain/boss, find item/secret, reach map; target; reward EXP from Phase 20 + gold/item), so new chapters are just data.
**Chapter 1 "La Invasión" (Valderroble), steps:** talk to the village elder (new NPC) → clear the Bosque and beat Colmillo Alfa → beat the Capataz in the Mina → find the 3 key pieces (existing) → beat Gruk → Gruk drops "Sello del Caballero Negro" → the elder recognises Aldric's seal (story scene) → open the next world (Solceniza: locked with "Próximamente" while disabled). Short story scenes (Phase 18 text format, with NPC pictures) at the start, after each captain and after Gruk.
**Quest log:** HUD button "Misiones": current chapter and step in big text, the next objective in one line with its map name, finished steps ticked, rewards shown. Side quests (Phase 32) in a second tab.
**Chapter screens:** when a chapter starts, a full-screen title card "Capítulo 1 · La Invasión" for 3 s with a one-line teaser.

## PHASE 32: SIDE QUESTS
All defined in the editor or as data (`shared/src/sidequests.ts`), shown in the quest log's second tab, shared by the room.
- **Villager requests:** from NPCs with a ❗ over their head: kill X of an enemy, bring an item, find a lost thing on a square, talk to another NPC. Reward gold + EXP (Phase 20) + sometimes an item. 6 for Valderroble (village, forest, mine).
- **Hunts:** a named rare monster (e.g. "Garrarroja, el huargo tuerto") on a hunt board in the village; it appears as a visible patrolling enemy (Phase 29) in one area with a stronger version and its own drop (a skill scroll, Phase 22). 2 for Valderroble.
- **Collectibles:** per map a set of hidden things (e.g. 6 "Bellotas doradas" in the Bosque) placed in the editor; counter in the quest log; full set gives a reward. One set per Valderroble area.

## PHASE 33: NEW VALDERROBLE ENEMIES AND BATTLES
Add 6 new enemy types for Valderroble using Phase 21 statuses and telegraphs (each with one clear "what to do"): e.g. Chamán Trasgo (gives Furia to goblins; kill first), Jabalí Acorazado (Escudo, break it with heavy hits), Araña de la Mina (Lento), Trasgo Lanzabombas (Aturdido area), Murciélago (Regeneración by biting), Caballero Hueco (Aldric's scout, Débil on hit, mini-boss). Put them in the area pools and give each a picture line in ART_LIST.md. Add battle variety: 1 in 6 fights in Valderroble has a goal (protect a villager NPC with its own HP bar, or survive 4 rounds) with bonus EXP.

# ROADMAP 3: PERFORMANCE AND ARC 1, TIER 2

## PHASE 34: PERFORMANCE (Chromebook first)
The game lags on Chromebooks since the tile art arrived: while walking, in dense maps (the Bosque has ~1,170 decorations, many drawn as 2 images each) and when changing maps. Measure first, fix, measure again.
**Measure.** Add a debug overlay (F3, also `?debug=1`): FPS, frame time, number of game objects, draw calls if available, number of textures, and map load time. Record the numbers for Aldea, Bosque, Mina and Campamento in Chrome with CPU throttling 4x and write them in the PR description before and after.
**Fixes (in this order, keep what helps):**
1. **One atlas per map.** Every decoration/ground/critter picture is its own texture now (up to 256 px). On map load, pack the pictures that map uses into one or a few texture atlases (canvas, max 2048x2048) and draw everything from it, so the GPU does not switch textures per sprite. Cache the atlas per map id.
2. **Bake what does not need sorting.** Flat and cover decorations, and the bottom half of tall pieces when nothing can walk behind it, go into the baked map chunks. Only pieces a player can walk behind stay as sprites.
3. **Culling by chunks.** Keep decoration sprites, critters, water animation and labels in 16x16-square chunks and only keep the chunks near the camera (camera view + 1 chunk) visible/active; nothing off-screen updates.
4. **Fewer per-frame jobs.** No layout reads (`getBoundingClientRect`, DOM label positions) every frame unless the camera moved; throttle the minimap and DOM labels to ~10 Hz; no array allocation in `update()` loops.
5. **Map changes.** Keep loaded textures between maps; bake chunks across several frames behind a short "Cargando…" veil instead of one long freeze; preload the destination map's pictures when a player stands near a portal.
6. **Auto quality.** For the first 5 s on each map, measure FPS; below 40 switch to low quality automatically (once, with a small toast "Calidad baja para ir más fluido", the player can switch back).
Target: 60 FPS walking in the Bosque on a Chromebook (or 4x throttled Chrome), map change under 1 s. Nothing may look different on high quality except where a baked piece used to animate.

## PHASE 35: DUNGEON SYSTEMS AND SOLCENIZA'S FLOORS
**World levels (set now in `WORLD_LEVELS`):** Solceniza 8-16, Pantano de Bruma 16-24, Ventisca 24-35 (this is the arc order: Valderroble → Solceniza → Pantano → Ventisca). Update tiers/labels, overlevel cuts and anything that depends on these ranges.
Solceniza becomes a fire dungeon: **5 floors + the dragon's chamber**, connected by **locked stairs**. The user draws the floors in the map editor; this phase makes the systems and empty floors to draw on.
**Maps.** `solceniza` (the existing id, so portals from elsewhere still work) becomes floor 1. New: `solceniza-2`, `solceniza-3`, `solceniza-4`, `solceniza-5`, `solceniza-dragon`. Floors 1-5: 80x60, created as rock ('#') with a small open start room and the stairs squares, so the user carves corridors and rooms in the editor. Dragon chamber: 40x30 arena. Each floor shows "Solceniza · Piso N" in the HUD and minimap. Levels 8-16 (tier 2), floor N enemies around level 8 + 1.6·(N-1) (floor 5 ≈ 14-15), dragon chamber 16.
**Stairs (new ground char `z` already exists for the look; add a stairs portal kind).** A stairs square is a portal with `stairs: 'down' | 'up'`. Down stairs are locked until the floor is cleared: floors 1, 3 and 5 by beating their captain (drops "Llave del piso"), floors 2 and 4 by solving the floor's switches (all switch triggers with `opensStairs: true` on that floor pressed). Locked stairs show 🔒 and say what is missing. Up stairs always work. Once a room has opened a floor's stairs, they stay open (saved). Add a "Volver a la entrada" shortcut stone on floor 3 and 5 that teleports to floor 1's start (and back once found).
**Rest floor.** Floor 3 is the rest floor: a survivor camp with a spring, a merchant (sells Agua fresca, new consumable) and a cool area; no patrols in its camp area (patrols cannot enter a rectangle marked `safeZone` in the editor).
**Heat meter (world mechanic, Solceniza only).** Each player has Calor 0-100 shown as a bar under the HP in the HUD while in Solceniza. +1 every 4 steps on floor 1, every 3 on floors 2-3, every 2 on floors 4-5 and the dragon chamber. Cools: −2 per second standing on a cool square (new ground char `i` "Roca fría", blue-grey, drawable in the editor) or within 2 squares of a spring; Agua fresca −40; leaving Solceniza resets it. Effects: ≥50 "Acalorado": −10% Defensa in fights; ≥80 "Sofocado": starts every fight with Quemadura (2 turns); 100: lose 2% max HP per step (never below 1) until it drops. Shown with colour, icon and a one-line warning at each threshold. Shared rules in constants.
**Fight rule: Suelo Ardiente** (map rule of all Solceniza maps, replaces the old one): each round one enemy position (left, centre or right) is marked 🔥 one round ahead in the intent area. Attacking the enemy standing there gives the attacker Quemadura (2 turns), unless the attack is a spell/ranged skill (flag `ranged` on skills). Enemies standing in the fire take +20% damage from Quemadura ticks. If only one enemy is left, the fire hits it instead (it takes Quemadura).
**Editor support:** the new char `i`, `stairs` and `opensStairs` fields in the portal/trigger forms, `safeZone` rectangles, and a "Piso" label on Solceniza maps.
**Access:** Solceniza is enabled on `gran-actualizacion` (no longer in `DISABLED_REGIONS`). A portal "→ Solceniza" appears at the south end of the Aldea road (40,56), unlocked when Chapter 1 is complete.

## PHASE 36: SOLCENIZA CONTENT AND CHAPTER 2
**Art ids already reserved (sheets exist in `ART_SHEETS`, the user is drawing them): use exactly these ids** — Phase 36: enemies `diablillo_de_brasa, golem_de_magma, sacerdotisa_de_la_llama, gusano_de_lava, espiritu_de_humo, caballero_calcinado`; NPC `garrick`; items `capa_ignifuga, guanteletes_de_forja, amuleto_obsidiana, brasa_eterna, scroll_muro_fuego, scroll_lluvia_ceniza, escama_del_dragon, bomba_ignea`. Phase 37: materials `mat_<id>` with the ids of CRAFTING.md (`mat_hierro`, `mat_cristal_azul`, ... `mat_polvo`); new crafted items `antidoto_bruma, bomba_lodo, coraza_sapo, daga_lodo, te_montana, bomba_escarcha, abrigo_yeti, pocion_sanadora, bomba_racimo`. Phase 38: gems `gem_rubi, gem_zafiro, gem_esmeralda, gem_topacio, gem_onix, gem_perla`. Keys (show these pictures wherever keys appear): `key_valderroble, key_solceniza, key_ventisca, key_astral, monster_key, camp_key_piece, camp_key, floor_key`.
**Enemies (6 new, with one clear telegraph each, Phase 21 statuses):**
- Diablillo de Brasa (fragile): "Se infla" → next turn explodes on everyone (Quemadura); kill it first.
- Gólem de Magma (tank): Escudo 30%; hitting it while the shield is up raises your Calor +5; break it with heavy hits.
- Sacerdotisa de la Llama (support): gives Regeneración to an ally each 2 rounds; telegraphs the target.
- Gusano de Lava: burrows (can't be hit) then emerges under a marked player for big damage; that player should Defender.
- Espíritu de Humo: makes a player Débil 2 turns; Defender clears it.
- Caballero Calcinado (elite): a burned soldier of the old royal army; Aturdido on his charged strike (telegraphed). Lines about "el rey" in the log.
Keep the existing Escorpión de Ceniza and Salamandra Ígnea in the pools.
**Captains (one per odd floor, each drops that floor's key):** Piso 1: Rey Escorpión (poison + armour); Piso 3: Capitán Brand el Calcinado (Aldric's old comrade, burned; his lines hint at a betrayal); Piso 5: Matriarca Salamandra (calls fire on the field each round).
**Floor puzzles (2 and 4)** are switches the user places in the editor; give 3 ready-made trigger presets in the editor: "Palanca", "Placa de presión", "Brasero" (light it).
**Items** (tier 2 drops up to **épico**, except boss drops): Agua fresca (consumable, −40 Calor), Capa Ignífuga (raro armour: Calor rises 50% slower, +2 Def), Guanteletes de Forja (épico weapon: +25% damage vs enemies with Escudo), Amuleto de Obsidiana (épico: immune to Quemadura from Suelo Ardiente), Brasa Eterna (épico amulet: your Quemadura lasts +1 turn). Scrolls from captains: "Muro de Fuego" (raro), "Lluvia de Ceniza" (épico). Dragon: Corazón de Ceniza (existing legendary, guaranteed first kill then 10%) and "Escama del Dragón" (story item, the 2nd seal).
**Boss: Dragón de Ceniza** in `solceniza-dragon`, reworked with 3 phases (100-60%: wing gusts, 60-30%: Suelo Ardiente on two positions, <30%: Calor of every player +20 per round).
**Chapter 2 "Ceniza y Traición" (story data, Phase 31 format):** steps: enter Solceniza → floor 1 key → floor 2 switches → reach the survivor camp (floor 3), meet the old soldier NPC Garrick who only says Aldric "was the best of us" → floor 3 key → floor 4 switches → floor 5 key → face the dragon. **Boss reveal** (story scenes before and after the fight, dragon speaks): Years ago Sir Aldric led the king's army against the dragon and won, but spared it when he learned it guarded one of the seals of the old oak. King Alberico wanted that power and ordered the dragon killed; Aldric refused. That night the king's men burned the town of Solceniza and blamed Aldric; he was stripped of his title and exiled. "Ahora quiere los sellos para vengarse de la corona... y yo ya no tengo fuerzas para detenerle." After the fight the dragon gives the Escama del Dragón and tells the group the next seal lies in the Pantano de Bruma (teaser, "Próximamente"). Chapter card "Capítulo 2 · Ceniza y Traición".
Add every new enemy, captain, NPC (Garrick, the dragon portrait), item and scroll to the art sheets (new sheets, never reorder old ones) and ART_LIST.md.

## PHASE 37: MYTHICS OFF + CRAFTING CORE (replaces the Forja)
**Use `CRAFTING.md` (repo root) as the exact data:** materials, sources, every recipe, upgrade costs, infusion and salvage. Do not invent other recipes. Where this phase text and CRAFTING.md differ, CRAFTING.md wins.
**Mythic skills off.** `MYTHICS_ENABLED = false`: Uriel and Raphael can't be won (slot machine, tavern, anything that unlocks them) or used (server refuses; hidden from loadout, combat menu, Grimorio, tooltips). Saves keep `unlockedMythics` untouched so they can return later. Slot jackpot "Estrella x3" now gives 3 rare materials + 1 Polvo de estrella + the Bote.
**Materials.** New stackable materials, per player (shown in the inventory under "Materiales", can be gifted with the existing gift menu, saved). At least these 22 (data in `shared/src/crafting.ts`, each with id, name, emoji, rarity, where it comes from):
- Valderroble: Mineral de hierro, Cristal azul, Cuero de lobo, Colmillo, Retal de tela, Pólvora trasga, Hierba curativa.
- Solceniza: Obsidiana, Escama ígnea, Brasa viva, Aguijón de escorpión, Flor de ceniza, Núcleo de magma.
- Pantano: Musgo de bruma, Piel de sapo, Lodo negro. Ventisca: Mineral de escarcha, Piel de yeti, Cristal de hielo.
- Rare: Esencia de capitán (captains), Polvo de estrella (catalyst: bosses, jackpot, salvaging legendaries), Escama de dragón (dragon).
**Where they come from:** every enemy type drops its material (25-40%, elites +1); captains: 2-3 of their world's materials + Esencia de capitán + a blueprint; bosses: rare materials + gems (Phase 38) + Polvo de estrella; chests and secrets: some materials. Gathering nodes come in Phase 38.
**The workbench (replaces the Forja).** Talking to Herrero Bruno in the Herrería opens it (the old Forja button/screen is removed and points there). One screen: inventory and materials on the left; in the middle an item slot and 4 material slots; on the right the recipe book (known blueprints; tapping one fills the slots if you have the materials). Buttons appear only when possible: **Fabricar**, **Mejorar**, **Desguazar** (and in Phase 38 Infundir and Engastar). Drag and drop on PC, tap-to-place on touch.
- **Recipes (~40 in total, ~28 in this phase for Valderroble and Solceniza):** weapons, armour, amulets, potions and bombs. Normal recipes are learnt from blueprints (dropped by captains and chests, some sold by Bruno). **6 secret recipes** can only be found by experimenting.
- **Experimenting:** put 2-4 materials in the slots and press Fabricar; if they match any recipe (order does not matter) you craft it and learn it; if not, you lose half of those materials (rounded down) and nothing is made.
- **Power order (must hold):** drop item upgraded > crafted item upgraded > drop item > crafted item. Crafted items have 85% of the base stats of a drop item of the same rarity and simpler traits; upgrades are worth more than that gap.
- **Crafting rarity cap** = the drop cap of the highest world tier the room has visited (Valderroble raro, tier 2 épico); legendary recipes need boss materials.
- **Mejorar (+1 to +5)** works on any item, dropped or crafted: costs gold + materials that grow with the level and the item's rarity. Success 100/85/70/55/40%, plus: Polvo de estrella +15% each (max 2), Bruno's friendship +1% per successful upgrade done with him (max +10%), Forjador +15% (keeps its perk). On failure you lose the gold and materials only; the item stays. Per level: weapons +5% damage, armour +1.5 Defensa, amulets +1 Suerte (replaces the old 3%/1/1). The world forge cap from Phase 21B stays (Valderroble max +2). Existing forge levels on items carry over as upgrade levels.
- **Desguazar:** breaks an item into materials by rarity (común 1-2 basic, raro 2-3 incl. one of its world, épico 3-4 incl. a rare one, legendario 4-5 + Polvo de estrella) plus 25% of its sell price in gold. Confirm first; never for equipped items.
Update the Grimorio (Taller: 3-line rules), the shop and ART_LIST.md (one icon per material, sheets `materials-1..3`).

## PHASE 38: ELEMENTS, GEMS, UPGRADE TRAITS AND GATHERING
**Random traits at +3 and +5.** Reaching +3 and +5 rolls one random trait from a pool that fits the slot (weapon: +5% crit, 3% lifesteal, +10% vs elites, +8% vs bosses...; armour: +4% damage reduction, 8% thorns, +6 max HP...; amulet: +1 Suerte, +10% gold, +10% material drops...). Shown in the item tooltip with a ✦.
**Elements (Infundir).** Weapons can be infused with one element using its material + gold (replaces any previous one): Fuego (12% Quemadura), Hielo (10% Lento, 3% Congelado), Veneno (12% Veneno), Rayo (5% Aturdido), Sombra (10% Débil), Luz (heals you 3% of the damage dealt). Armour infused with an element resists it (that status lasts 1 turn less, and Suelo Ardiente/heat effects are reduced for Fuego). Element shown as an icon on the item.
**Gems (Engastar).** Gems: Rubí (Fuego), Zafiro (Hielo), Esmeralda (Veneno), Topacio (Rayo), Ónix (Sombra), Perla (Luz); from bosses, captains (rare), the jackpot and salvaging épicos+. Sockets by rarity: común 0, raro 1, maldita 1, épico 2, legendario and exclusivo 3. In a weapon a gem adds +4% to its element's chance (or gives that element at 6% if the weapon has none); in armour it gives that element's resistance; in an amulet a small stat (+1 Suerte, +3% crit, +5 max HP, +5% gold, +5% EXP, +3% healing). Taking a gem out breaks the gem.
**Gathering nodes.** New editor section `nodes`: ore veins (hierro, cristal azul, obsidiana, escarcha) placed on rock walls next to floor, herb plants (hierba curativa, flor de ceniza, musgo de bruma) on grass. Press E/tap next to one: 1-2 materials to the player who gathers, with a short animation; the node looks empty and respawns after 5 minutes for that room. Add nodes to the Valderroble maps (Mina: 6 hierro + 3 cristal; Bosque and Aldea fields: 8 hierbas) and give the editor a "Recursos" palette. Node pictures in a new art sheet `nodes-1`.
**Remaining recipes (~12)** for Pantano and Ventisca materials (they unlock when those worlds open). Add everything new (materials, gems, nodes, element icons) to the art sheets and ART_LIST.md.

## PHASE 39: QUEST TRACKER ON SCREEN
Move the quest text out of the sidebar into a classic RPG quest tracker over the game, top right (below the HUD bar, not covering the minimap at the bottom right).
**Look:** no box; quest name in gold bold with a small icon (📜 main, ❗ side, 📌 notice board/HUD mission), objectives below in white with ☐ / ☑ and counters ("Lobos huargo 2/5"), text with a dark outline/shadow so it reads on any ground, max width ~300 px, slightly transparent.
**Shows:** the main story step always first; then up to 4 pinned quests (side quests from the quest log with a pin button, and the notice board / HUD mission). Each objective shows the map name and distance in squares when it is on another spot ("Mina Abandonada · 28 casillas", or "Aquí · 12 casillas"); the minimap star stays.
**Updates:** a counter that changes flashes and ticks up; a finished objective gets a checkmark animation then fades out after 2 s; a finished quest shows a big centre toast "¡Misión completada!" with the reward, and objective completions a smaller "¡Objetivo completado!".
**Interaction:** clicking a quest opens the quest log on that quest; L toggles the tracker (remembered); it fades to 25% while a player stands under it; hidden during fights, the big map and full-screen menus.
**Sidebar:** remove the quest text block from the sidebar (party cards and buttons stay). Boss keys move to a small key row under the minimap with the key pictures (Phase 25 art ids `key_*`, `monster_key`); the map rule moves into the existing map name banner/tooltip.

## PHASE 40: PODER INSTEAD OF DICE, STAT BARS, NICER WORKBENCH AND THE Q MENU
Dice text ("2d6+3") is messy. Weapons get a power number and every item shows its stats as bars.
**New damage rules.**
- Every weapon (and `DEFAULT_WEAPON_DICE`) gets `power` instead of `dice`: 1d8→5, 1d10→6, 2d6→7, 2d8→9, 3d6→11 (`POWER_BY_RARITY` replaces `weaponDice`; crafted items keep their 85%).
- The +1d6 every 5 levels becomes +0.7 Poder per level, smooth.
- Hit damage = (weapon Poder + 0.7 × level + class mod + 5% max HP) × (1 + ATK × 0.02) × bonuses × a random factor of **±10%** (0.9-1.1). Bombs and other dice items: 2d6+4→Poder 11, 2d6+2→9, 2d6→7, with the same ±10%.
- Update `combatGuide` previews, the simulations, saves (old `damageDice` ignored) and every text. Numbers stay at today's scale.
- The 2d6 attack roll (miss on 3 or less, crit on 11 or more) stays, but never shows dice: show "Fallo", "Golpe" or "¡Crítico!", and the attack tip says "8% de fallar · 8% de crítico" (with item bonuses added).
- Remove every "d6" and "dado" text from the UI and the Grimorio (the Dado Cargado item keeps its name).
**Stats as bars** on item cards in the inventory, shop, workbench, loot popups and the Grimorio: one row per stat with an icon, a bar and the number (⚔️ Poder, 🛡️ Defensa, ❤️ Vida, 🍀 Suerte, 🎯 Crítico). A full bar = the best value of that stat on any item in the game (computed from the item list). Next to each stat, compared with what you have equipped in that slot: green ▲ +4 or red ▼ −2.
**Workbench.**
- Mejorar shows Before → After for each bar with the gain highlighted, and the item level as stars ★★★☆☆ instead of +3.
- Upgrade animation (~1.2 s): hammer hits the item, sparks fly, then it glows in its rarity colour on success, or a crack and smoke on failure, then the result line.
- Fabricar shows the result preview card (picture, rarity border, bars, traits) before crafting. Crafting animation (~1.2 s): the materials fly into the anvil and the item pops out with its rarity glow.
- Low quality or `prefers-reduced-motion`: a short flash only.
**Q menu (Personaje).** **Q** opens one big screen (if Q is already used, move that action and tell the user):
- Your character in the middle: portrait, name, title, level and EXP bar.
- The 3 equipped slots around it, click to swap; all your stats as bars, including "Daño por golpe 22-26", Defensa with its damage reduction %, crit and Suerte.
- Talents (open the tree, points left) and the 4 loadout skills.
- Collection progress and titles (choose the title shown under your name).
- Your stats and buttons that are in the sidebar now (combat, boss, inventory and similar) move here. The sidebar keeps only the party cards.
**Talent balance (in `shared/src/skills.ts`):** Legendarios are worse than the skills before them (about 2.0-2.3x damage on a 7-8 turn cooldown vs 1.5-1.7x every 4 turns for a Raro).
- Every talent: damage, heal and shield numbers +15%.
- Legendarios: cooldown 5 (was 7-8). Single-target damage 2.6x / 2.85x / 3.1x by rank; hits on all enemies 1.2x / 1.35x / 1.5x; heals and shields x1.5 of today's numbers; status chances +15 points; status turns +1.
- Each Legendario also gets one signature extra that fits it. For example: Juicio Real also removes the target's Escudo; Meteorito's Quemadura lasts 3 turns; Último Bastión also removes negative statuses from the group; Premio Gordo on a win also refunds its cooldown once per fight.
- Rule to check with a script: in every path, damage (or healing/shield) per cooldown turn must go Común < Raro/Épico < Legendario, with the Legendario at least 1.3x the tier before it. Print the table in the PR.
- Then run the 2-player fight simulation at levels 5, 15 and 30 (as in Phase 24): no build may win fights alone, and fights must not get more than ~15% shorter on average. If they do, bring the +15% for non-Legendarios down first.

## PHASE 41: VOLCANIC GROUND AND LAVA
New ground for Solceniza (the user is drawing the pictures: art sheet `ground-4` = `basalt, cracked_glow, ash, volcanic_wall, lava`, 64x64 seamless, already in `ART_SHEETS`).
**New ground chars** (map files, editor palette, `GROUND_CHARS`, baked map, minimap colours, code-drawn fallback colours):
- `v` Basalto: black basalt rock floor, walkable.
- `g` Grieta ardiente: cracked floor with an orange glow, walkable.
- `a` Ceniza: grey ash ground, walkable.
- `r` Roca volcánica: wall, not walkable (like `#`, drawn with `volcanic_wall`).
- `j` Lava: walkable but hurts. Each step onto a lava square costs 5% max HP (never below 1 HP) and +10 Calor while in Solceniza. Floating red number and a 🔥 on the player. Patrols, critters and NPC wanderers never step on lava; click-to-move avoids lava when another path exists; the spawn, portals, triggers and secrets may not be on lava (editor check).
**Lava animation:** a slow glow pulse and small bubbles popping on lava squares near the camera (part of the Phase 34 chunk culling, off on low quality and with `prefers-reduced-motion`). Cracked floor (`g`) glows faintly in sync.
**Editor:** the 5 chars in the Casillas palette with their pictures; checks warn about lava under spawn/portals/triggers and about routes crossing lava. The map editor preview and the minimap draw lava bright orange.
Do not change any map file: the user's Claude chat updates the Solceniza maps to use these after this phase.

## PHASE 42: NEW ART — NAMED FACES, FURNITURE, VOLCANO PIECES, CRITTERS, SLOT SYMBOLS, SCENES
Sheets already in `ART_SHEETS` (the user is drawing them); use exactly these ids. Everything keeps its emoji/code-drawn fallback until the PNG exists.
- **Named NPC faces** (`npcs-6`, `npcs-7`): add to `NPC_PICS`: rosa_panadera, guardia_marta, lenador_ivan, minero_paco, lucia_prisionera, joaquin_prisionero, granjero_tomas, pablito, superviviente_solc, herido_solc, herrero_bruno, sanadora_elena, tabernero_gus, maestra_ofelia, anciano_bartolome. Do not edit map files: the user's Claude chat switches each NPC's `pic` to these after this phase.
- **Furniture decorations** (`tiles-7`, `tiles-8`, footprint [w,h] / drawn [dw,dh], all block except rug): anvil [1,1]/[1,1]; forge_furnace [2,1]/[2,2]; tool_rack [2,1]/[2,1.5]; quench_barrel [1,1]/[1,1]; bed [1,2]/[1,2]; herb_shelf [2,1]/[2,1.75]; cauldron [1,1]/[1,1.25]; potion_table [2,1]/[2,1.25]; bar_counter [3,1]/[3,1.25] (fill); tavern_table [2,1]/[2,1.25]; stool [1,1]/[1,1]; kegs [1,1]/[1,1.5]; fireplace [2,1]/[2,2]; bookshelf [2,1]/[2,2]; desk_books [2,1]/[2,1.25]; globe [1,1]/[1,1.5]; rug [3,2]/[3,2] flat, walkable. New palette group "Interior" in the editor.
- **Volcano decorations** (`tiles-9`): brazier_lit / brazier_unlit [1,1]/[1,1.5] block (the "Brasero" trigger preset swaps unlit → lit when pressed, saved per room); obsidian_spikes [1,1]/[1,1.25] block; obsidian_crystals [1,1]/[1,1.5] block; ember_vent [1,1]/[1,1] walkable, flat, small spark animation (off on low quality); lava_rock [1,1]/[1,1] block; burned_banner [1,1]/[1,2.25] block; broken_statue [1,1]/[1,2] block; knight_skeleton [1,1]/[1,1] walkable, flat. Palette group "Volcán".
- **Volcano critters** (`critters-2`): fire_bat (flies, Solceniza floors), ember_fly (glows at night or underground, replaces fireflies there), lava_lizard (runs on basalt/ash), ash_crow (hops on ash). Per-map critter sets: Solceniza floors use these instead of birds/rabbits/butterflies.
- **Slot symbols** (`items-19`): slot_moneda, slot_espada, slot_pocion, slot_gema, slot_estrella replace the emoji on the reels and in the prize table.
- **Scenes** (new art type `scenes`, wide 16:9 PNG, not cut from sheets): `scenes/chapter_1.png` (Capítulo 1), `scenes/chapter_2.png` (Capítulo 2), `scenes/title.png` (lobby). Shown behind the chapter cards (dimmed, title on top) and as the lobby background (with a dark gradient so the menu stays readable); pixelated scaling. Add an "Escena" upload to the editor's Arte tab: pick one of the 3 names, upload any 16:9 image, it is scaled to 960x540 with nearest-neighbour (no magenta removal) and saved to GitHub like the other art.

## PHASE 43: CLEAN SCREEN (no sidebar, message feed, party frames, help screen)
Do this after Phase 40-42 are on `main`.
**Remove:**
- The "Combate PvE" and "Jefe" buttons, for everyone. Fights only start from the map: patrols, fight squares, captains, boss squares and the GM panel.
- The "Registro" box in the Q menu, with no history anywhere.
- The whole sidebar. The game view takes the freed width.
**Message feed (bottom-left, over the game).**
- Server log entries get a `kind`: `loot` (items, gold, materials, chests, secrets), `reward` (level up, milestone, quest finished), `party` (friend joins/leaves, gifts, someone falls in a fight or is revived), `warn` (locked portal, Calor high, inventory full, not enough gold and similar refusals), or `info`.
- **Only loot, reward, party and warn are shown.** `info` is dropped and not sent: welcome text, movement hints, quest steps (the tracker shows them), gathering lines, step and walking info and anything else that is only flavour.
- Max 3 lines; each stays 8 s then fades.
- Messages of the same kind within 1.5 s are grouped into one line, for example "+3 Hierro · +1 Colmillo · +12 oro".
- Each line has an icon and a colour by kind: loot gold, warn red, party blue, reward purple. Dark outline or shadow, no box. Clicks go through.
- Hidden during fights; the combat screen keeps its own log.
- Gathering shows a small popup over the player instead ("+2 🌿" floats up and fades).
**Party frames (top-left, over the game).**
- One small frame per player: portrait, name, HP bar, level with a thin EXP bar, and an online/offline dot. Your own frame is first and highlighted.
- Clicking a friend's frame opens a small menu: **Duelo PvP** (moved here from the Q menu, same rules as before) and **Regalar objeto** (the existing gift menu, pre-selecting that friend).
- Hidden during fights.
**Help screen (H, and a "?" button in the HUD bar).** If H is already used, pick another free key and say so. One screen with:
- Every key: WASD/arrows/click to move, E interact, Q Personaje, M map, J quests, L quest tracker, G Grimorio, H help, Esc close, and in fights 1-4, Esc back and the confirm tap.
- The map symbols legend (move the "Mapa y teclas" box out of the Q menu into here).
- 5-6 short lines of how to play: explore, fights and dodging, quests, Calor in Solceniza, crafting with Bruno.
Esc or H closes it. The Q menu keeps the "Código de premio" box. Mention H in the tutorial's last step.

## BRANCH RULE UNTIL LAUNCH
Until the user launches the big update, every phase is done on the branch `gran-actualizacion` and pushed there, never to `main` (main is the live game at Phase 34). Prompt form: `git fetch origin && git checkout gran-actualizacion && git pull origin gran-actualizacion. Read RULES and PHASE N in UPGRADE.md. Do Phase N only, push to gran-actualizacion.`

## PHASE 44: ACTUALIZACIONES MENU
Tell the players what changed.
- **Data:** `client/public/updates/` holds one JSON per update (`v2.0.json` is already there, written by the user's Claude chat: version, title, date, banner, sections Nuevo / Cambios / Arreglos with an emoji and one line per item) plus its banner picture. An `index.json` lists the versions, newest first (create it with `["2.0"]`). New updates are just a new JSON + banner + one line in the index.
- **Menu:** an "Actualizaciones" button in the lobby and in the HUD bar (next to "?"). It opens a modal with the newest update first: the banner on top, "v2.0 · La Gran Actualización · <date>", then the 3 sections with the emoji and text per line; older updates below, collapsed.
- **NUEVO badge:** the button shows a red "NUEVO" badge while the newest version is not read (`localStorage` key with the last read version); opening the menu marks it read.
- On launch day the `date` of v2.0 becomes the real date (the user's Claude chat does it).

## PHASE 45: VOLCANIC BLENDING, ALDRIC IN VALDERROBLE, VISIBLE WORLD RULES, LOADOUT IN Q
**1. Volcanic ground blends like Valderroble.**
- Basalt, ash, cracked glow and stone get the same soft edges and blending between different ground types that grass/path/dirt have in Valderroble (`ground.ts` / baked chunks). No hard square borders.
- `volcanic_wall` (`r`) gets the same 3D treatment as Valderroble's walls: a darker front face on the side facing the floor, a top rim, and a shadow on the floor below.
- Lava gets a glowing orange rim where it meets rock or floor, a soft glow onto the neighbouring squares, and smooth rounded edges. Bridges over lava get a dark edge.
- Check it on the 6 Solceniza maps that are already on this branch.

**2. Sir Aldric appears in Valderroble** (Chapter 1 ending, story data):
- After Gruk is beaten, the first time the group returns to the Aldea plaza, a short scene plays. Sir Aldric (NPC picture `sir_aldric`, a dark armoured sprite on the map) walks in from the north road, the music or ambience drops, and he says 3-4 lines in the dialogue box. For example: he thanks Gruk for "his service", says the old oak's seal is his by right, and warns the group not to follow him to Solceniza. Then he vanishes in black smoke.
- The elder reacts with one line ("Ese emblema... era nuestro campeón").
- Plays once per room (saved). Players can't move during the scene; tap or Enter advances. Then the Chapter 2 teaser and the Solceniza portal unlock as now.

**3. Claro Secreto stays hard but says so:** its portal label and its banner on entering show "⚠ Zona peligrosa · Nivel 15-26". Its map name in the minimap is red.

**4. World rules you can see** (Trampas Trasgas, Suelo Ardiente, every `regionTraits` rule):
- **Entering a world:** a banner with the world name and its rule in one line (icon from `traits/`), 3 s.
- **Fight start:** a card with the rule's icon, name and one line, for 2 s.
- **During the fight:** the rule's icon stays in a corner; tap or hover shows the line, then "Ver más" for the details.
- **When it triggers:** a short flash and a floating text in the rule's colour, for example "🪤 ¡Trampa! −10% vida" or "🔥 ¡Suelo Ardiente! Quemadura".
- **Minimap and big map:** the rule's icon next to the map name, tap for the line.
- Every rule needs `short` (one line, max 70 chars) and `details` (max 3 lines) in its data.

**5. Skills in the Q menu.**
- The Q menu's loadout section becomes editable: tap a slot to choose from all learned skills (tree, scrolls, class special, race skill), max 4. Same rules as the pre-fight screen.
- The pre-fight loadout screen starts with the Q-menu selection. If its timer runs out, it uses exactly the skills equipped in the Q menu (not a random or empty set).

---
# ROADMAP 3: LONGER, HARDER, MORE DIFFERENT FIGHTS (Phases 46-54, with 48B)
Goal: Valderroble + Solceniza take a new player **3-4 h** (now a speedrun is ~1 h). Levelling speed stays as it is: fights get longer and maps get more required steps. Do the phases in order. After each one: build, run the checks it names, push to `gran-actualizacion`, add its lines to `client/public/updates/v2.0.json`.

**Tuning tool (do it first, in Phase 46):** `server/scripts/sim.ts` (`npm run sim`). For a world, a level and 1-4 players it builds a typical player (rare weapon and armour of that level, average talents, Defensa) and prints, for every enemy, captain, hunt and boss: HP, hit, heavy hit, and **the average number of rounds to win** with a simple AI (Atacar + best skill when ready, potion under 35%). Every phase that changes numbers prints this table in its commit message.

## PHASE 46: NUMBERS — ENEMY PROFILES, VALDERROBLE→SOLCENIZA GAP, GRUK, DRAGON, SENTENCIA
**1. Fight length.** Normal fight, solo, right level, with the simulator's player: **4-5 rounds**. Tune `normalEnemyHp` (start with ×1.4) until it is. Damage stays as now, except where this phase says.

**2. Each enemy its own stat profile.** Add `hp`, `dmg`, `def` multipliers (on top of the role) and keep `initiativeMod` to `EnemyTemplateDef`. Start values:

| Enemy | HP | Golpe | Defensa | Inic. | Idea |
|---|---|---|---|---|---|
| Trasgo Saqueador | 0.85 | 1.0 | 0.9 | +3 | fast thief |
| Lobo Huargo | 0.8 | 1.15 | 0.8 | +4 | fast, fragile, bites hard |
| Bandido del Robledal | 1.3 | 0.9 | 1.2 | +1 | wall |
| Trasgo Arquero | 0.75 | 1.25 | 0.8 | +3 | glass cannon |
| Chamán Trasgo | 0.8 | 0.8 | 0.9 | +3 | support |
| Jabalí Acorazado | 1.4 | 1.1 | 1.3 | 0 | slow tank |
| Trasgo Minero | 1.0 | 1.0 | 1.1 | +1 | average |
| Araña de la Mina | 0.9 | 0.9 | 0.9 | +3 | control |
| Trasgo Lanzabombas | 0.85 | 1.15 | 0.9 | +1 | back-row bomber |
| Murciélago Vampiro | 0.7 | 1.0 | 0.7 | +5 | fastest, weakest |
| Caballero Hueco ⭐ | 1.8 | 1.2 | 1.4 | +2 | mini-boss |
| Escorpión de Ceniza | 0.9 | 1.15 | 1.1 | +2 | armoured stinger |
| Salamandra Ígnea | 1.25 | 1.0 | 1.0 | +3 | solid |
| Diablillo de Brasa | 0.7 | 1.1 | 0.7 | +5 | kill it fast |
| Gólem de Magma | 1.5 | 1.1 | 1.5 | 0 | slow tank |
| Sacerdotisa de la Llama | 0.85 | 0.8 | 0.9 | +2 | healer |
| Gusano de Lava | 1.1 | 1.25 | 1.0 | +1 | ambusher |
| Espíritu de Humo | 0.75 | 0.9 | 0.6 | +5 | debuffer |
| Caballero Calcinado ⭐ | 1.8 | 1.25 | 1.4 | +2 | mini-boss |

The Grimorio shows each enemy's profile as 3 small bars (Vida, Daño, Defensa).

**3. Mina bat fix:** the `murcielagos` patrol in `server/maps/valderroble-mina.json` uses `Murciélago Vampiro` (not Sombrío). Check every patrol and trigger name against its map's enemy list; the server logs `[maps]` for an unknown name.

**4. Big gap Valderroble → Solceniza.** Solceniza floor 1 at its levels must be **≈50% tougher** (HP and damage) than a Valderroble enemy at level 10 for the same player. Do it with the tier 2 multipliers and floor 1's levels (suggested: floor 1 becomes 10-12, the floors after it +2 each, dragon 18; tune the tier 2 `hp`/`dmg` until the simulator shows ×1.5). Update `DUNGEON_FLOORS`, `WORLD_LEVELS`, the portal label and the Actualizaciones text with the new levels.

**5. Captains:** keep about 2× a normal enemy of their map (HP), 1.15× damage.

**6. Gruk is clearly the hardest fight of Valderroble.** Solo at level 10: **8-10 rounds**, HP ≈ 2× the strongest Valderroble captain or hunt, normal hit ≈ a heavy goblin hit. With more players it scales the same way as now. Phase 50 gives him his phase 2 move.

**7. The dragon is a bit harder than Gruk** (≈1.5× Gruk at its own level, same round count ±2), and harder mostly through its mechanics (Phase 50).

**8. Ejecución becomes Sentencia (Pícaro, tier 3 Sombra, Legendario).**
- Hit: x1.0 / x1.2 / x1.4 by rank, and the target is **Sentenciado** (new status 💀, shown with a countdown 4→1 over its head).
- At the end of the 4th round after it (the round it was used counts as 0), a normal enemy **dies**. A boss, captain, hunt monster or mini-boss instead **loses 50% of its max HP** (never below 1 HP).
- Only **once per fight**. If the Pícaro is knocked out before it fires, it is cancelled.
- The old "+25% under 30% HP" and the refund on kill go away. Mana cost: Legendario (Phase 47).

**Check:** `npm run sim` table for Valderroble 1/5/10 and every Solceniza floor, solo and 2 players, in the commit message.

## PHASE 47: MANA (from level 5)
- From the level where you pick a subclass (5), skills have **no cooldowns**: they cost **Mana**. Below level 5 everything stays as now (cooldowns).
- **Max 100. Every fight starts at 50.** **Atacar gives +25.** Nothing else gives mana unless a skill, combo or item says so.
- Costs: **Común 25, Raro 35, Épico 45, Legendario 60**. Class special 40, race skill 30, old tree skills (Golpe Seguro, Escudo de Grupo, Descarga Certera) 30, scrolls by their rarity.
- Skills that cut cooldowns (Tiempo Robado, Gran Función, Runa Ancestral) give the group **+15 mana per turn they used to cut** instead.
- UI: a blue mana bar under the HP bar in the party frames and in the fight; each skill button shows its cost and greys out when you can't pay; Atacar shows "+25 💧". The pre-fight loadout and the Q menu show costs instead of cooldowns (Phase 48B replaces both screens: keep this change small).
- PvP uses mana the same way.
- Help screen (H) and a first-time tip at level 5: "Desde ahora tus habilidades gastan Maná. Atacar lo recarga."
- **Check:** a level 5 Pícaro can't use Sentencia on turn 1 (50 < 60), can after one Atacar.

## PHASE 48: ROWS AND ENEMY ROLES
**Rows (players and enemies).**
- **Front (Delante):** +15% damage dealt, +15% damage taken, enemies aim at the front row 2 times out of 3 when there is someone in it.
- **Back (Detrás):** melee hits from the back row do −15%; it takes −25%. Spells and ranged skills (`ranged`, Mago and Invocador skills, scrolls marked ranged) do full damage from the back.
- Each player has a saved row (`row: 'front' | 'back'`). Default: Mago and Elfo back, everyone else front; if class and race disagree, the class decides for Guerrero (front) and Mago (back), the race for Pícaro. It can't change during a fight. Players choose it in the **Combate menu of Phase 48B**: do 48B right after this phase, and don't build a row picker in the Q menu. Shown in the fight: two lines of portraits.
- Enemies get their row from their role (below). The fight screen draws enemies in two lines too.

**Enemy roles that act** (new field `act` on the template):
- **Healer** (Chamán Trasgo, Sacerdotisa de la Llama) — back row. Every 2 rounds heals the most hurt ally 15% (boss 5%) instead of attacking. Telegraphed one round before like a tell.
- **Guard** (Bandido del Robledal, Gólem de Magma, Jabalí Acorazado) — front row. While alive, takes 50% of the damage aimed at the most hurt ally next to it.
- **Archer** (Trasgo Arquero, Trasgo Lanzabombas) — back row. Always hits the player with the lowest HP %, ignoring the front-row rule.
- **Bruiser** (Caballero Hueco, Caballero Calcinado, Gusano de Lava, Salamandra Ígnea) — front row. Heavy hit every 3 attacks instead of 4, acts last.
- The rest: front row, no special act.
- Their tells and statuses stay. The Grimorio and the tap-on-enemy card show the role with an icon and one line.

## PHASE 48B: COMBATE MENU (skills, row, builds) — do it right after Phase 48
Why: choosing skills is a small corner of the Q menu plus a rushed 10 s list before every fight. There is not enough time to read, skills are hard to compare, it is hidden, and it is not clear what is equipped. One calm menu replaces both.

**1. The pre-fight screen goes away.** Remove `renderPrepHtml`, `combat.prep`, `LOADOUT_MS` and their timers, server and client. Every fight (normal, boss, PvP) starts at once with the saved skills and row. The prep screen also preloaded the fight's pictures: do that when the fight starts, without holding the first turn.
- PvP uses the same skills. The race skill is not allowed in duels: its slot stays empty there and the menu says so in small text under that skill.

**2. Opening it.** Key **C** ("Combate"), full screen, closes with C or Esc. The "Habilidades de combate" section of the Q menu becomes one button, "Combate (C)", which is also how phones open it. Add C to the help screen (H). During a fight it can't be opened.

**3. Layout** (one screen on a Chromebook, 1366×768; on a phone the blocks stack and only the skill list scrolls):
- **Top: "Llevas"** — 4 big slots with picture, name, cost and rarity colour, always visible. Empty slots say "Hueco libre". Next to them, the 2 build tabs.
- **Left: all learned skills** as cards in a grid: picture, name, one line of what it does with the real numbers of its rank, cost, target (1 enemigo, todos, tú, grupo) and a "a distancia" mark when it is ranged. Equipped cards have a thick border and "✓ Equipada".
- **Right: the battlefield** (point 5).

**4. Equipping.** Tap a skill: it goes to the first free slot. Tap an equipped skill (card or slot): it comes out. Dragging a card to a slot, or a slot onto another, also works. With 4 equipped, tapping a fifth makes the slots shake with "Quita una primero o arrástrala a un hueco". At least 1 skill stays equipped. Everything saves by itself; no "Listo" button.
- **Filters** above the list: Todas, Daño, Curar, Escudo, Estados. A skill can be in several (Meteorito: Daño and Estados). Work it out from the skill's data, not from a list by hand.
- A newly learned skill still fills a free slot by itself; with no free slot, the card shows "NUEVA" until the menu is opened once.

**5. Row: a small battlefield.** The enemy side at the top (grey shapes), below it two lines, **Delante** and **Detrás**, with the whole group's portraits where they really stand. Tap a line to move your own portrait there (it walks to it). Each line shows its rule in one line: "Haces +15% y recibes +15%. Te atacan más." / "Recibes −25%. Tus golpes de cerca hacen −15%."
- Next to each skill card, a small note only when the row changes it: "−15% desde atrás" on melee skills while you are in the back.

**6. The group.** Tap a friend's portrait on the battlefield: a card with their 4 skills (tap one to read it), class and level. It updates live when they change something. View only.

**7. Two saved builds.** Tabs "1" and "2", which the player can rename (12 characters). Each keeps 4 skills **and** the row. Changing tab equips it at once. Build 1 starts with what the player has today; build 2 starts as a copy. Saved in the player's save and in the exported code; old saves and codes load into build 1. After a respec, skills no longer learned leave both builds.

**8. Combos and chains** (the data comes in Phase 49; leave the place ready): see Phase 49.

**9. First time.** The first time a player has more than 4 skills, a tip: "Pulsa C para elegir tus habilidades y tu sitio en el combate."

**Changelog:** in `client/public/updates/v2.0.json`, replace the line about choosing skills in the Q menu with one about the Combate menu.

**Check:** a fight starts with no waiting screen; skills and row survive leaving and coming back; both builds survive export and import; an old save loads; a friend sees the change live; server refuses skill, row and build changes during a fight; PvP with the race skill equipped works; everything fits at 1366×768 and works by touch at 390×844.

## PHASE 49: STATUS COMBOS AND SKILL CHAINS
**Status combos** — when a hit puts the second status on an enemy (or player) that already has the first:
- **💨 Vapor** = Quemadura + (Helado or Congelado): removes both, deals 15% of its max HP (bosses 5%) and Lento 2 turns.
- **☣️ Toxina** = Veneno + Quemadura: removes both and deals at once all the damage they still had left, ×1.5.
- **🎯 Expuesto** = Débil + Lento: keeps both and adds Expuesto (takes +25% from everything, 2 turns).
- Big floating name in the combo's colour + a short screen shake. Grimorio has a Combos page. Each first discovery gives a Grimorio entry.

**Skill chains** — the same player uses skill A and then skill B on their next turn: B gets the bonus. Shown as a glowing chain icon on B's button when A was your last action. **In the Combate menu (48B):** two equipped skills that chain are joined by a glowing 🔗 line between their slots, with the bonus written under it; when you touch or hover a skill, the ones that chain with it light up; skills that help make a status combo (yours or with a friend's equipped skills) show the combo's icon, tap for one line. Data table `SKILL_CHAINS` (the owner will edit these; start with them):

| Subclase | A → B | Bonus de B |
|---|---|---|
| Caballero | Guardia Firme → Castigo | +30% daño |
| Caballero | ¡A Formar! → Grito de Carga | Furia 1 turno más |
| Pícaro | Daga Venenosa → Por la Espalda | +40% daño |
| Pícaro | Moneda Trucada → Doble o Nada | +10% de ganar |
| Mago | Chispa → Detonar | +40% daño |
| Mago | Esquirla → Prisión de Hielo | Congelar 100% (jefes 40%) |
| Explorador | Lazo de Caza → Presa Marcada | +30% daño |
| Explorador | Paso de Viento → Flecha Precisa | Crítico seguro |
| Invocador | Raíces → Llamar al Espíritu | El espíritu golpea 1 vez más |
| Invocador | Rayo de Luna → Luna Llena | Aturdir +20% |
| Bailarín | Compás → Paso Mortal | Cuenta como 3 perfectas |
| Bailarín | Giro Cortante → Abanico Cegador | Débil 1 turno más |
| Guardián | Golpe de Escudo → Embestida | +40% daño |
| Guardián | Desafío → Rey de la Montaña | Devuelve 60% |
| Forjador | Martillazo → Hierro al Rojo | Quemadura 2 turnos más |
| Forjador | Armadura Templada → Placas con Púas | Escudo +10% |
| Berserker | Hachazo → Hacha del Fin | +30% daño |
| Berserker | Pacto de Sangre → Festín de Batalla | Cura el doble |

## PHASE 50: BOSS FIGHTS — NEW VIEW, BOSS BAR, NEW MOVES
**New view for bosses (Gruk, dragon):** instead of the side-on screen, the camera looks down from above: the **boss big at the top** of the screen (2.5× a normal enemy picture, slow idle breathing), its adds small next to it, **the party small at the bottom** in its two rows, backs to the camera. Attacks fly up the screen; boss attacks come down. Normal fights keep the current view.

**Boss bar:** wide HP bar across the top with the boss name and a title ("Rey Trasgo Gruk · Señor del Robledal", "Dragón de Ceniza · El que quema el cielo"). **Captains** get a thinner one with their name. **Intro card:** at the start, the name and title slam in for 1.5 s with a short shake.

**Phase banners:** big text when a phase starts ("¡Gruk está furioso!", "¡El dragón alza el vuelo!", "¡El aire arde!").

**Gruk phase 2 (under 50%) — Garrotazo:** telegraphed one round before ("Va a aplastar a la primera fila"). Hits **everyone in the front row** x2.2 and leaves them Aturdido 1 turn. The back row is safe. Every 3 rounds in phase 2.

**Dragon:**
- **Calor is the threat:** in phase 3 Calor rises +20 every round as now, and 2 **cool springs** (cool rock squares) appear at the bottom of the arena; a player standing in the back row there loses 15 Calor per round instead.
- **New phase 3 move — Aliento del Fin:** telegraphed one round before. Hits everyone for 90% of their max HP; **Defender or being in the back row** halves it (both: a quarter). Every 3 rounds in phase 3.
- Phase banners on 60% and 30%.

## PHASE 51: MORE REQUIRED STEPS AND OPTIONAL CONTENT
**Valderroble:** the Bosque portal opens only after the **elder's quest**: talk to the elder, then finish **2 small requests** in the Aldea (two of the named villagers ask for one thing each: find something in the Aldea, beat 2 goblins at the edge). Quest tracker and the portal label show what's missing.

**Solceniza floors:** to open the stairs down, besides the captain or the levers, **rescue a survivor** on every floor: a trapped NPC somewhere off the main path (behind lava, in a side room, under rubble). Talk to them → a short fight or a small task → they walk back to the floor's start (or the floor 3 camp) and the stairs open. 5 different survivors with names, each with 2-3 lines about Sir Aldric's army. They later stand in the floor 3 camp.

**Optional Solceniza:**
- **2 hunts** on a hunt board in the floor 3 camp (one on floor 2, one on floor 4; a big named monster with 2 friends, like Garrarroja).
- **Villager requests** from Garrick and the rescued survivors (3-4, rewards gold + materials).
- **1 secret room** (hidden wall on floor 4 or 5) with a rare reward and a lore note.

## PHASE 52: ITEMS — EXCLUSIVOS UP, LEGENDARIOS OUT, 3 AMULETS, BOSS SETS
**Legendarios off:** legendary items stop dropping and are hidden from shops, chests, the slot and the Grimorio. Items players already have are **refunded** on load: removed, and they get gold + materials (the value of the item: its sell price ×2 + 3 materials of its world) with a message.

**Exclusivos (exotic, gold) become as strong as the old legendarios:** base stats = the old legendario numbers, and their traits get stronger (about +50%). Their traits can use the new systems (examples to add: "+10 maná por Atacar", "Desde atrás haces +15%", "Tus combos de estado hacen +30%").

**3 amulet slots,** unlocked at level 1, 10 and 20. Two kinds of amulets:
- **Pasivo:** one clear rule, always on (all existing amulets).
- **Activo:** a button in the fight, once per fight (new ones: "Recupera 50 de maná", "Te cambia de fila sin gastar turno", "Quita tus estados malos"…). At least 4 new active amulets from Valderroble and Solceniza drops/recipes.

**Boss sets (new, separate from gear):**
- Each boss has a 3-piece set (Gruk: Corona, Garrote, Cuerno; Dragón: Escama, Garra, Corazón). They **don't use the weapon, armour or amulet slots**: a new **"Trofeos de jefe"** sub-menu in the Q menu holds them, and they all count at once.
- **Getting them:** beating the boss unlocks the set's **blueprint** in the Herrería; each piece is crafted from that boss's material (Gruk needs a new one: `diente_gruk`) + materials of its world.
- **Bonuses:** 2 pieces = a stat bonus (+8% Vida / +8% daño); 3 pieces = a big effect tied to the boss:
  - **Gruk:** your Atacar steals 2 gold per hit and gives +5 extra mana.
  - **Dragón:** you don't gain Calor during fights and your Quemaduras last 1 more turn.
- Sets stack: a player with both full sets has both effects.

## PHASE 53: MAP PICTURES FOR BOSSES, CAPTAINS AND HUNTS (done)
Sheet `bosses-mapa`: full-body pictures for the map squares of bosses, captains and hunts. All 9 pictures are in the game.

## PHASE 54: BATTLE BACKGROUNDS (pictures)
The two-colour gradient behind the fights becomes a detailed pixel-art picture for each place. It can be done at any time after Phase 46; the two `_arriba` pictures are only used once Phase 50 (boss view) exists.

**1. Pictures.** They use the existing `scenes` art type: `client/public/art/scenes/<id>.png`, 16:9, 960×540, saved with the editor (Arte → Escena) or committed. **The 17 pictures are already in `client/public/art/scenes/` and their ids are in `SCENE_ART`. What is left is showing them (points 1, last line, to 4).** The ids:

| Id | Place | Used in |
|---|---|---|
| `fight_aldea`, `fight_aldea_noche` | Aldea | `valderroble` and its interiors |
| `fight_bosque`, `fight_bosque_noche` | Bosque | `valderroble-bosque` |
| `fight_mina` | Mina | `valderroble-mina` |
| `fight_campamento`, `fight_campamento_noche` | Campamento trasgo | `valderroble-campamento` |
| `fight_claro`, `fight_claro_noche` | Claro Secreto | `santuario-roble` |
| `fight_solceniza_1` … `fight_solceniza_5` | Solceniza floors 1-5 | `solceniza`, `solceniza-2` … `solceniza-5` |
| `fight_duelo` | Duel arena | every PvP fight |
| `fight_gruk_arriba` | Gruk's throne, seen from above | the fight with Gruk (Phase 50 view) |
| `fight_dragon_arriba` | Dragon's chamber, seen from above | the fight with the dragon (Phase 50 view) |

One table in `shared/` maps the map id (and PvP / boss) to its picture. Before Phase 50, Gruk uses `fight_campamento` and the dragon `fight_solceniza_5`.

**2. Day and night.** Use `dayPhase()`: `night` shows the `_noche` picture when there is one. Decide it when the fight starts and keep it until it ends. Dawn and dusk use the day picture with a light orange tint.

**3. Drawing it.**
- A layer inside `.bt-scene`, behind everything, `object-fit: cover`, anchored to the bottom so the ground is always under the fighters. No `image-rendering: pixelated` when it is enlarged by a size that is not whole; check which looks better.
- If a picture is missing or fails to load, today's gradient stays (also under the picture while it loads). Never delay the fight for it.
- Preload the picture of the current map when the group enters it, not every picture. Serve WebP if it is simple to do in the build; otherwise PNG.
- **Readable:** name plates, HP, intents and the rule card keep a solid or dark see-through background. Each fighter has a soft dark ellipse under it. Check white text over the bright pictures (Aldea, duelo) and dark pictures (Solceniza).
- **Phone sideways and upright:** the picture is cropped at the sides, never stretched.

**4. Movement** (only these two):
- **Slow drift:** the picture is about 4% bigger than its box and moves slowly side to side (20-30 s each way), with `transform` only.
- **Lava and fire glow:** a soft orange light that pulses (3-4 s) over the lava or fire, as 1-3 radial gradients per picture, only changing `opacity`. Positions in the same table as the pictures, in %. For Solceniza 1-5, the dragon, the camp at night, Gruk's torches and the mine's lanterns.
- Both are off with `fxReduced()` / `prefers-reduced-motion`. Check with the F3 overlay that a fight doesn't lose FPS on a Chromebook.

**Changelog:** add a line to `client/public/updates/v2.0.json` ("Nuevo"): every place has its own battle background, with day and night.

**Check:** one fight on each map, by day and by night; PvP; a missing picture shows the gradient; 1366×768, 390×844 and 844×390.

## PHASE 55: SHADERS AND CHROMEBOOK SPEED (done, client only)
- The map is drawn with WebGL when there is a real graphics card; without one, or after it fails once, the plain canvas is used (`?render=canvas` / `?render=webgl` compares them).
- `view.ts`: the game thinks in view pixels and the canvas has the pixels of the screen. `crispCamera.ts` scales the drawing, so use `cam.scrollX/Y` with `VIEW_WIDTH/HEIGHT` as always.
- `shaders.ts`: ground shader (water, lava, wind, clouds) on every quality with no extra pass; screen shader (glow, sun rays, colour) on Media and Alta. `sunShadows.ts`: baked shadows, never for the houses.
- `pace.ts`: when a map runs under 48 FPS it takes away pixels, then the screen shader, then lowers the quality.
- Solceniza has no day and night: it is inside the volcano, so its light is fixed (`VOLCANO` in `living.ts`) and the night events do not happen there. No dusk or dawn tint in its fights either (Phase 54).

## PHASE 56: NEW LOOK, PART 1 (DONE)
Wood, iron and parchment instead of blue boxes. Done: start screen, waiting room, map (icons instead of the top bar), Ajustes, Personaje, Mochila, Misiones, Combate menu. **Use its pieces, do not make new ones** (the list is at the top of `client/src/skin.css`):
- `skin.css` + `client/src/skin/`: `.frame` `.parch` `.leather` `.cork` `.ribbon` `.wb` (`.gold` `.iron` `.red` `.big`) `.slot` `.hole` `.bar` `.pin` `.mi mi-<icon>`. Fonts: `--title-font` for titles and buttons, `--text-font` for text.
- `ui/menuTabs.ts`: `menuTabsHtml`, `closeHtml`, `menuIcon`, badges. `ui/heroSprite.ts`: the whole hero. `ui/uiSound.ts`: `paper`, `leather`, `wood`, `metal`, `tap` (any `.wb` already sounds).
- `openMenu(id)` in `main.ts` opens a menu and closes the one before. Keys: Q, I (new), J, C, G.
- "Código de premio" and "Llaves" have no button for now (the user's choice); the server part and the row of keys under the minimap are still there.

## PHASE 57: NEW LOOK, PART 2
Put the rest of the windows in the look of Phase 56. Read first: the comment at the top of `client/src/skin.css`, and `inventoryModal.ts` as the example. Only the look changes: no rules, numbers, texts or server code. Keep every id, `data-*`, key, hint and callback.

**How**
- New styles go in `skin.css`. When a screen is finished, delete its old rules from `style.css` (check with grep that nobody uses them).
- Each window is an object, not a box with text:
| Window | File | Object |
|---|---|---|
| Habilidades, Talentos | `skillTreeModal`, `talentModal` | Carved wooden board; skills are `.slot` joined by golden lines; the one chosen is read on a `.parch` beside it |
| Grimorio | `guideModal` | An open book: two parchment pages with a leather edge; the types are ribbons at the side. It keeps opening over a fight and does not pause it. From the map it shows `menuTabsHtml('guide')` |
| Tienda | `shopModal` | A stall: striped cloth on top, shelves with the items in `.slot`, price on a small tag; details on a `.parch` |
| Taller | `workshopModal` | Bruno's bench: thick wood, iron tools, the recipe book as a `.parch`. Keep the hammer animation |
| Taberna, slot, minijuegos | `tavernModal`, `slotModal`, `minigameModal`, `arenaModal` | Tavern table; the slot machine in wood and brass |
| Cofres | `chestModal` | An open chest; the prize comes out of it |
| Eventos, diálogos, letreros | `eventModal`, `dialogueBox` | Long `.parch` at the bottom with the portrait in a `.hole`; the options are `.wb` |
| Subclase | `subclassModal` | Three heroes standing (`heroSprite`) as in the start screen; the chosen one steps forward |
| Ayuda, tutorial, guardar, tablón, llaves, riesgo, secretos, GM | the rest in `client/src/ui` | `.frame` with a `.ribbon` and `.parch` inside |
| Avisos | `.story-done`, `.hint-card`, `.feed`, `.map-banner-dom`, `.quality-toast`, level up, chapter cards | Ribbon or small `.parch`; `.wb` buttons |

**The fight** (`combatModal.ts`, `.bt-*`, `.cc-*`): the most important and the most delicate. Do it last and in its own commit.
- The command menu at the bottom is a wooden table (`.frame`); the 4 big buttons are `.wb` with a strong colour each (red, gold, purple, blue) and pixel pictures instead of line icons. Skills inside are like the cards of the Combate menu.
- Name plates are small wooden signs with the square bars of `.party-frames`. The messages are on a thin `.parch`.
- Do not change sizes that the dodge bar, the QTE or the boss view depend on. The pictures of Phase 54 stay as they are.

**Everywhere**
- No emoji where there is a picture (`artHtml`, `menuIcon`). If a picture is missing, leave the emoji and list it at the end.
- Text at least 16px on a computer and 14px on a phone; dark ink on parchment, cream on wood (contrast 4.5:1).
- Short opening animation like `.mn`, off with `prefers-reduced-motion`. Nothing animated all the time except what already was. No blur or big shadows: it must be smooth on a Chromebook.
- Buttons 44px or more on a phone; windows scroll inside, never the page.

**Changelog:** the line of the new look is already in `client/public/updates/v2.0.json`.

**Check:** open every window at 1366×650, 1920×950, 390×780 and 780×390; a whole fight with dodge, objects, duo and boss; a duel; keyboard only; build and typecheck.
