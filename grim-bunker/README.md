# Grim Bunker

A tiny first-person shooter for Brick 1100, raycast in 3D and drawn on the phone's 96 x 65 LCD pixels
with `bridge.lcd`. Fight your way down through a monster-filled bunker and reach the exit on each floor.

## Modes

- **Campaign**: 10 floors. The first 3 are handmade, the rest are generated and get bigger and
  tougher. They are the same every time you play.
- **Endless**: new random floors forever, each deeper one harder than the last. Your score is the
  deepest floor you reach.

## Difficulty

Pick it in the menu, like the level in Sudoku. It is saved for next time.

- **Easy**: monsters hit softer, have less health and move slower. More ammo and bigger medkits.
- **Normal**: the standard game.
- **Hard**: monsters hit much harder, take an extra hit, move and attack faster. Less ammo.

## How to play

- Hold `2` / `8` (or up / down) to walk, `4` / `6` to turn, `1` / `3` to strafe.
- Hold `5` or `OK` to shoot. Ammo is limited, so grab the ammo boxes.
- Hold `0` to see a map of the walls you have seen so far.
- Find the blinking arrow doorway on each floor to go down to the next one.
- `C` pauses the game, where you can restart the floor or go back to the menu.

## Monsters and pickups

- **Grunt**: a horned brute that runs at you and bites. 2 hits.
- **Orb**: a floating eye that keeps its distance and spits energy balls. 2 hits.
- **Brute**: a huge grunt that shows up on deeper floors. Slow, but it takes 5 hits and hits hard.
- **Medkit** and **ammo box**: health and ammo, more on Easy and less on Hard.

The bottom bar shows health, ammo, monsters left and the floor number. **High scores** in the menu
shows the deepest Endless floor on each difficulty, and a `*` once you beat the Campaign on it.
