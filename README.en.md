# Lány

[Čeština](README.md) | **English**

### One number. One rectangle. And suddenly it's midnight.

You'll learn the rules in ten seconds. Stopping takes longer. Split the field into rectangles so that each holds exactly one number, and that number matches its squares. No guessing, no luck, just you and your brain.

**Four games in one. Almost 120,000 levels. Zero ads.**

**[Download the latest Android version (APK)](https://github.com/tomoxdesign/lany-game/releases/latest/download/lany-latest.apk)**

**[Play in your browser](https://tomoxdesign.github.io/lany-game/)**, where you can also install the game as an app

*Lány* is Czech for "fields", the kind you plough.

![Level map, a field in progress and the result on a phone](docs/en/preview.png)

## Why play

- **Start right away.** No sign-up, no ads, nothing to buy with real money. Works on a plane and in the subway.
- **It can always be solved.** Every level has a single solution you can reach by logic. If you're stuck, it's not the game's fault.
- **Five minutes or a whole evening.** From tiny 4×4 fields to 13×20 giants.
- **A new field every day.** How long can you keep the streak going?
- **Plenty to collect.** Trophies, diamonds, medals and a hall of fame that starts out painfully empty.

## Features

- **9,999 levels** in each of the four games, each with one solution and no guessing
- **Three difficulties:** easy, medium and hard, each with its own levels
- **Rated by time**, with personal bests and crowns for full points
- **Chapters of 25 levels**, each with its own colour and a big field at the end
- **Daily field** with a calendar, so you can go back to the days you missed
- **Random field** in the size you choose
- **You can lose:** moves and time are limited; on easy or with the timer off, only moves are
- **Locked squares:** every fifth level of Lány has dark squares you have to go around
- **Your own farm:** place fields, buildings, paths and decorations anywhere on a big meadow; animals roam their pens, tractors drive along the paths, the house can be upgraded and spare things wait in storage; finished chapters add crops, buildings and land, and everything keeps growing while you are away
- **Games unlock one by one:** Hidden after 25 completed levels, Snakes after 50 and Dots after 75
- **Daily tasks and winning streaks** that earn coins
- **Coins and a shop:** points and daily fields earn coins, which buy hints, extra moves, extra time and level skips
- **Fields in shades of the chapter colour and music:** three tunes to choose from
- **Hints are precious:** you earn them over time and for every third new level, with at most three per level
- **Share** results and trophies as a picture that never shows the solution
- Dark mode, play without a timer, vibration and saving your progress to a file
- Tutorial, undo and automatic saving
- **8 languages:** English, Czech, Slovak, German, Polish, Spanish, French and Italian
- Touch, mouse and keyboard controls

![A farm with fields, animals in pens, machines and houses](docs/farma.webp)

## Special rounds

### Think you've got it figured out? Try these.

![Hidden numbers, snakes and their map on a phone](docs/en/special-rounds.png)

- **Hidden:** plays like Lány, but some numbers are replaced by a question mark and you have to work out the size yourself.
- **Snakes:** a number is a snake's head. Drag from it across as many squares as it says. Snakes of the same length must not touch side by side, and together they fill the whole board.
- **Dots:** a grid full of coloured dots. Connect all dots of one colour in a single stroke, once you work out where to start.

All three games have their own levels, trophies and medals.

## Hall of fame and dark mode

### Empty shelves won't fill themselves.

![Shelves with trophies for Lány, Hidden and Snakes](docs/en/trophies.png)

![Trophy detail, medals and the game in dark mode on a phone](docs/en/hall-of-fame.png)

| Reward | How to get it |
| --- | --- |
| Classic trophy | every 25 levels played |
| Diamond trophy | every 25 levels with full points |
| Medals | 1, 10 and 50 levels, and 25 levels with full points, separately for Hidden, Snakes and Dots |
| Badges | 12 challenges, such as 10 crowns in a row or 7 days without a hint |

## So, just one level?

That's what they all say.

## Getting started

Open `index.html` in a browser. No server or internet connection is needed. The game follows your browser's language and you can change it in the settings.

### Installing from the browser

The [game's website](https://tomoxdesign.github.io/lany-game/) has an **Install as an app** button on the map and in the settings. In Chrome and Edge it starts the installation; on iPhone, iPad and Firefox for Android it shows instructions. Browsers that cannot install apps don't show it. The installed game works offline and updates itself.

### Android

Run `node android/build.mjs` to build the app for Android 8 and newer. It needs the Android SDK and Android Studio, and saves the finished APK to the `android` folder.

On start, the app checks GitHub for a newer release and offers to download and install it. A release needs a higher `VERSION` in `game.js`, a tag like `v1.7.0`, and `lany-latest.apk` signed with the same key attached.

## Controls

| Action | Touch and mouse | Keyboard |
| --- | --- | --- |
| Mark a field | drag from corner to corner | arrows, Space starts and finishes |
| Draw a snake | drag from the number | Space, arrows, Space |
| Delete a field | tap it | Delete |
| Undo | Undo button | Ctrl+Z |

## Privacy

Your progress and settings stay on your device. The game sends nothing about you anywhere. The Android app only asks GitHub for the latest version number on start.

## Author and licence

The main game is based on the Japanese puzzle **Shikaku**, and Snakes on **Fillomino**.

Made by [tomoxdesign](https://github.com/tomoxdesign).

All rights reserved, see [LICENSE](LICENSE). The Outfit typeface has its own SIL Open Font License, see [assets/outfit-LICENSE.txt](assets/outfit-LICENSE.txt).
