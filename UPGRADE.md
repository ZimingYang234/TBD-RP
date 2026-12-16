# UPGRADE SPEC (TBD RPG)

## RULES
- Do ONLY the phase you are asked for. Read only: RULES, CORE and that phase's section.
- `server/src/roomManager.ts` is ~3800 lines: never read it whole. Grep the method name, read that range.
- Never read `node_modules`, `dist`, `events.json`, `package-lock.json`.
- All rules run on the server. New tuning numbers go in `shared/src/constants.ts`, types in `shared/src/types.ts`. UI text in Spanish.
- Must work with 1, 2 and 3 players, and with a player disconnected. PvP uses the same damage formula.
- Do not change map layouts, minigame gameplay, mythics (still 1 per fight), events or the AI DM unless listed.
- Finish with `npm run build`, fix errors, then reply in max 8 lines: what changed, what to test. No other docs.

## CORE (phase 1; later phases build on this)
**Rolls.** Every attack rolls 2d6 (replaces d20 to-hit; CA no longer causes misses). Total 3 or less = miss, for players and enemies. Players: 11+ = crit x1.75; extra `critBonus` is a separate chance when the roll was not a crit. Remove "roce".
**Defense.** `dr = min(0.5, DEF/(DEF+60))`. UI shows "Defensa X (-Y%)". Defender: damage taken x0.8 on top of DEF until your next turn. Replaces every "+2 CA" effect, Escudo de Grupo included.
**Player damage.** `(weaponDice + floor(level/5)d6 + classMod + 5% maxHP) * (1 + ATK*0.02) * (1 + bonuses) * (1 - targetDr)`. No weapon = 1d8. classMod: Rogue 4, others 3. Remove `scaleDamageByDefense`.
**Level 1 stats.** Human 24 HP, 15 DEF, 4 ATK. Elf 22/13/6. Dwarf 28/17/4. Per level: +4 HP, +1 ATK, +1 DEF every 2 levels. Keep the other race perks. Classes no longer own damage dice, so Mago and Invocador work correctly.
**Skills use cooldowns (own turns), not once per fight.** Special 3, Golpe Seguro 4, Descarga Certera 4, Escudo de Grupo 5. Multiples of one player-damage roll, never miss, quick-time bonus +5% per point:
- Guerrero: x1.0 to every enemy (x1.6 if only one is left). Pícaro: x1.8. Mago: x1.6 + burn. Golpe Seguro x1.5. Descarga x1.4, ignores DEF.
**Suerte = streak.** Always 50%. Wins in a row deal x2, x3, x4, x5 (stays at 5), +2% per Luck point. A fail resets the streak and costs 5% max HP (not lethal in PvE). Show streak and next multiplier on the button. Streak ends with the fight. Nothing else uses Luck.
**Dodge** stays: perfect -30%, medium -15%.
**Status.** Burn 4% and poison 3% of the victim's max HP per turn, 2 turns; on bosses 1.5% and 1%.
**Enemies.** x = average party level - 1. DEF = 10 + 0.6*level.
- Normal: one per player. HP = 42 + 6.8x + 0.023x². DMG = 6.2 + 1.33x + 0.011x². DMG factor by party size 1/2/3: 0.9 / 1 / 1.2.
- Boss: HP = (79 + 12.78x + 0.044x²) * (1 + 0.75*(players-1)). DMG = 4.8 + 1.04x + 0.008x². Factor 0.9 / 1 / 0.97. Attacks once per player each round. Phase 2 at 50% HP: DMG x1.2, no other stat change; its area attack replaces one attack and deals 0.7 DMG to all.
- Each hit = DMG * random(0.7-1.3). Every 3rd attack of an enemy is a heavy one: x1.6, announced in the telegraph.
- Region templates keep only name, initiative and role: normal, tank (HP x1.15, DMG x0.9), glass (HP x0.88, DMG x1.1).
- Criatura Celeste tiers 1/2/3: boss formulas with HP x1.1/1.2/1.3. Emperador: boss formulas.
**Healing.** No heal after normal wins. After a boss win, raise each player below 50% HP to 50%. Potion (2 free per fight + bought) = 30% max HP. Fuente = 20% max HP to the whole group, 60 s cooldown. Defeat still returns you at 50%.
**EXP** as a share of what the player needs for the next level: normal fight 40%, boss 120%, quest 35%, event 20%, chest/minigame by rarity 5/8/12/18%. Keep the existing level curve.
**Gold per player:** normal fight 20 + 4*level, boss 5x that. Tavern: total 8-11 pays x2, 12 pays x4.
**Fresh start.** Saved rooms get `v: 2`; ignore older ones when loading (do not delete the file). Save codes become `TBD2-` and must also include race, subclass, mythics and, from phase 2, amulet and upgrades; reject `TBD1-`.

## PHASE 2: ITEMS
`ItemDef`: add kind `amulet`, rarity `maldita` (color #b91c1c), `dice`, `set`, `trait`. Add `equippedAmuletId`. Replace the 8 old items (keep the ids of those marked *). Bag = 12 slots. Put all trait effects in one new file `server/src/traits.ts` with hooks (onAttack, onHitTaken, onTurnStart, onHeal, onKill) called from roomManager; do not scatter item ids through roomManager.

Base stats by rarity (the trait is added on top):
| | weapon | armor | amulet |
|---|---|---|---|
| comun | 1d10, +1 ATK | +2 DEF, +4 HP | +1 Luck |
| raro | 2d6, +3 ATK | +5 DEF, +8 HP | +2 Luck |
| epico, maldita | 2d8, +5 ATK | +8 DEF, +14 HP | +4 Luck |
| legendario | 3d6, +8 ATK | +12 DEF, +22 HP | +6 Luck |

Común
- Weapons: Espada Oxidada* +5% dmg | Garrote +15% dmg to full-HP enemies | Daga Mellada 10% poison
- Armor: Cota de Cuero* +2 DEF | Chaleco Remendado +6 HP | Escudo de Madera first hit taken each fight -25%
- Amulets: Trébol Seco +2 Luck | Diente de Lobo +5% crit | Bolsa Rota +15% gold

Raro
- Weapons: Hoja Élfica* +12% crit | Daga Sangrienta 8% lifesteal | Ballesta Pesada +25% dmg, +10% dmg taken
- Armor: Malla de Acero* +5 DEF +8 HP | Cota de Espinas reflects 15% | Túnica Ligera perfect dodge -50%, -3 DEF
- Amulets: Dado Cargado Suerte +20% dmg | Frasco Eterno potions +30% | Silbato once per fight, an ally falling under 30% HP takes -50% from the next hit

Épico (sets of 3; the bonus needs all 3)
- Ígneo: Mandoble Ígneo* 30% burn | Coraza de Brasas burns attackers 30% | Ascua Viva +20% dmg to burning. SET: special burns all enemies
- Glacial: Hacha de Hielo 25% target's next hit -30% | Coraza Glacial* first hit each fight -50% | Copo Negro +30% dmg on the attack after Defender. SET: Defender also covers allies
- Hermandad: Lanza Hermana next ally hit +15% | Escudo Gemelo takes 20% of allies' damage | Vínculo your healing also gives allies 40% of it. SET: Duo bar fills 30% faster

Legendario (boss drop; solo players get the co-op part themselves)
- valderroble: Corona Trasga (amulet) first Suerte fail each fight keeps the streak
- solceniza: Corazón de Ceniza (amulet) your burns deal double, spread when the target dies
- ventisca: Manto Helado (armor) 20% chance an attacker loses its next turn (bosses: 10%)
- plano-astral: Martillo del Titán (weapon) every 3rd attack hits all enemies
- pantano-bruma: Colmillo de Hidra (weapon) attacks hit twice at 60%
- ruinas-olvido: Égida Eterna* (armor) once per fight survive a deadly hit with 1 HP
- archipielago-coral: Escamas del Leviatán (armor) 25% of damage taken heals the weakest ally
- abismo-cristal: Matadragones* (weapon) +25% dmg to bosses
- camara-final: Ojo del Emperador (amulet) cooldowns -1 (min 2)

Maldita
- Segadora (weapon) +60% dmg, each attack costs 6% max HP
- Piel del Condenado (armor) -35% dmg taken, cannot be healed in fights
- Pacto de Sangre (amulet) x2 dmg under 40% HP, -30% max HP
- They cannot be removed or replaced until the player pays 150 + 10*level gold. Warn and confirm before equipping.

**Drops.** Each player rolls separately: normal fight 35%. Rarity comun/raro/epico/maldita by level: 1-9 80/20/0/0, 10-19 30/60/10/0, 20+ 10/47/40/3. Boss: first win gives its legendary to every player, later wins 25%. Chests and minigames use the same item pool by rarity; their "legendario" result gives an épico item + 100 gold. Leave the slot machine for phase 6; only keep it compiling.
**Forge** (new tab in the shop). Upgrade an equipped item +1 to +5, stored per item id per player. Cost = base * next level; base comun 20, raro 40, epico 80, legendario and maldita 150. Success 100/85/70/55/40%. A fail loses the gold, never the item or its level. Each +: weapon +3% dmg, armor +1 DEF, amulet +1 Luck.
**Shop.** Remove Filo rúnico, Armadura templada and Amuleto de la Suerte (replaced by the Forge). Add selling for half of the Forge base cost.
**UI.** 3 equipment slots, rarity color, trait text, set progress (2/3), and a loot card after a win.

## PHASE 3: PLAYING TOGETHER
- **Duo bar** (shared, 0-100, resets each fight, hidden solo): +12 per player hit, +8 per perfect dodge. At 100 the active player can press "Dúo": a connected, living ally gets a 6 s prompt. Accept = combined attack, bar to 0, uses only the active player's turn. No answer or decline = nothing is spent.
- Damage x2.5 of the active player's roll to the target, plus by class pair: Guerrero+Pícaro: that hit crits (total x3). Guerrero+Mago: x1.5 to all enemies + burn instead. Pícaro+Mago: removes burn and poison from the target, +40% for each. Same class: x2.8.
- **Relevo:** give your turn to a living ally, who acts now with +30% dmg and still keeps their own turn. 3-turn cooldown per giver. No Relevo during a Relevo.
- **Rescate:** use your turn to revive a fallen ally at 30% HP. Once per ally per fight.
- Remove the old +3/+6 combo bonus. Give the Duo attack a short full-screen animation.

## PHASE 4: ENEMIES AND BOSSES
- **Special moves.** The every-3rd heavy attack gets an effect by enemy: wolves, scorpion, toad, bat: poison. Fire types: burn. Ice, siren, witch: target's next hit -30%. Stone, crab, golem, skeleton: instead of x1.6, shield itself (-40% next hit). Bandit, goblin, sentinel, devourer: plain x1.6.
- **Elites.** 15% of normal fights, max one per fight, NO stat increase. Gold name + one trait: Vampírico (heals 30% of damage dealt), Espinoso (reflects 10%), Explosivo (on death 0.8 DMG to all), Veloz (always acts first), Protector (others take -20% while it lives), Maldito (its hits reduce your healing by half for 2 turns). Guaranteed drop for everyone, one rarity step better (max épico).
- **Boss mechanics** (one each, announced in the log one turn before):
  - Rey Trasgo: steals 5% gold per hit, returned double if you win.
  - Dragón de Ceniza: charges every 4th round (1.5 DMG to all); cancel it by dealing 12% of its max HP that round.
  - Señor de la Escarcha: freezes one player (skips a turn) unless an ally hits it first; solo: Defender prevents it.
  - Titán del Vacío: swaps the HP % of the healthiest and weakest player once; solo: blocks one random skill for 2 turns.
  - Hidra: regrows 5% HP per round unless burning or poisoned.
  - Coloso: takes -50% until hit by 2 different action types in the same round.
  - Leviatán: every 3rd round a wave; only Defender halves it.
  - Dragón de Cristal: reflects 20% of Suerte and skill damage every other round.
  - Emperador: every 25% HP lost it switches to another boss's mechanic.

## PHASE 5: MAPS
Replace the old region modifiers (`modifierLabel` and their code) with these. Show the rule in a small banner at the start of combat. Put the logic in one new file `server/src/regionTraits.ts`.
- valderroble: from round 2, every 2 rounds a flower appears: the next player or enemy to act heals 12% max HP (bosses 4%).
- solceniza: each round everyone deals +5% damage (max +30%).
- ventisca: a player using the same action twice in a row deals -30% on the second.
- plano-astral: turn order reverses every 3 rounds.
- pantano-bruma: poison stacks up to 3, on players and enemies.
- ruinas-olvido: each normal enemy revives once at 25% HP unless killed by a Duo attack or a skill.
- archipielago-coral: odd rounds +15% dmg for all, even rounds -15% damage taken for all.
- abismo-cristal: crystals store 15% of all damage dealt; every 3rd round they explode, split between everyone (max 10% of each target's max HP).

## PHASE 6: SLOT MACHINE
Replace the rules of `spinSlot` and the UI of `client/src/ui/slotModal.ts`. Remove SLOT_ODDS and SLOT_COST_GOLD.
- **Cost:** 10 + 2*level gold. No boss key: those also open secret doors. The machine never takes keys again.
- **3 independent reels**, rolled on the server. Weights out of 20: Moneda 6, Espada 5, Poción 4, Gema 3, Estrella 2.
- **Retener:** after the first stop, the player holds any reels and re-spins the rest once for free, or keeps the result. The server stores the pending spin per player; closing, disconnecting or 20 s without an answer pays the current result.
- **Prizes** (bet = cost; best match only):
  - 2 equal: Moneda or Estrella x1 bet; Espada, Poción or Gema x0.5.
  - 3 Moneda: x4 bet. 3 Espada: item from the normal drop table for the player's level. 3 Poción: whole group healed 50% + 1 potion each. 3 Gema: épico item.
  - 3 Estrella = JACKPOT: a mythic the player lacks (a random legendary if they own both) + the whole Bote.
- **Bote:** shared per room, starts at 200, grows by 10% of every bet, resets to 200 after a jackpot. Always visible.
- **Guarantee:** 60 spins by a player without a jackpot = the next one is a jackpot. Show the counter "Jackpot asegurado en N". Include it in save codes.
- **Ficha Dorada:** every boss win gives 1 to each player. Free spin with a guarantee: if the result is nothing or a pair, the player gets an item from the normal drop table instead. Include it in save codes.
- **Fever:** 3 spins in a row with no prize = the next spin has Moneda weight doubled.
- The existing redeemed-code mythic boost keeps working: 50% jackpot chance per paid spin.
- Bag full: offer to sell the new item or swap it.
- **Feel:** reels stop one by one, the third slows down when the first two match, glow by prize, screen shake and gold rain on JACKPOT, message to the whole room on 3 equal. Prize table visible at the side. Short sounds made with Web Audio, with a mute button; no audio files.
- Update the texts of region `sala-fortuna`.

## PHASE 7: TUTORIAL AND GUIDE BOOK (always last)
**Golden rule: one source of truth.** Numbers and item, set, boss and map texts come from `shared` constants, never retyped in the client. Where a later phase left a text only on the server, move it to `shared`.

**Tutorial** (rewrite `client/src/ui/tutorialModal.ts`)
- First game: a solo practice fight run fully in the client against a dummy, max 2 minutes, always skippable. One highlighted button per step, one sentence each: Atacar, dodge, special + cooldown, Defender, Suerte streak, potion. It gives no rewards and does not touch server state. The "? Tutorial" button replays it.
- After that, **one-time hints**: one generic function `hintOnce(id, text, targetSelector?)`, a small card that does not block the game. Show the first time each appears: shop, Forge, chest, fountain, quest board, event, boss, elite, burn/poison, item drop, set piece, cursed item, Duo bar full, fallen ally, entering each map, slot machine, level-up with skill points.
- Max 1 hint at a time, max 20 words. Seen ids in localStorage (wrap in try/catch). "Desactivar pistas" option.

**Grimorio** (guide book, new file `client/src/ui/guideModal.ts`)
- Opens with key G or a HUD button, also during combat without pausing it. Search box on top, tabs at the side, short lines and tables, no long paragraphs.
- Tabs: Básico | Combate | Clases y habilidades | Objetos | Sets y Forja | Equipo (Duo, Relevo, Rescate) | Enemigos y jefes | Mapas | Slot y Taberna | Glosario.
- **Collection:** items, elites and bosses show as "???" until the group finds or beats them; show "Objetos 12/39". Store discovered ids per player on the server and in save codes. Reward at 25/50/75/100% of items: 100/200/400 gold, then 1 Ficha Dorada + 500 gold.
- Combat "i" button: opens the Grimorio on the current map or boss page.
- Keep secrets: do not list redeem codes, the secret room or how to open it.
- Replace `GUIA_DE_JUEGO.md` with a one-page quick start that points to the Grimorio.
