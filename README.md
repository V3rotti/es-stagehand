# Stagehand for Exalted Scenes

[![Latest release](https://img.shields.io/github/v/release/V3rotti/es-stagehand)](https://github.com/V3rotti/es-stagehand/releases/latest) ![Foundry VTT v14](https://img.shields.io/badge/Foundry%20VTT-v14-orange) [![License: MIT](https://img.shields.io/github/license/V3rotti/es-stagehand)](LICENSE)

Stagehand is an unofficial add-on for [Exalted Scenes](https://foundryvtt.com/packages/exalted-scenes) by Wand & Widgets. It gives the GM more control while a scene is live: place and hide NPCs, leave out absent players, reveal points of interest, switch to a battlemap and back, and light up whoever is talking on Discord.

It is made for theater of the mind games that use Exalted Scenes as their main view and battlemaps only for fights.

**Contents:** [Overview](#overview) · [Features](#features) · [Requirements](#requirements) · [Install](#install) · [Settings](#settings) · [Discord speaking highlight](#discord-speaking-highlight) · [Scope and limits](#scope-and-limits) · [Development](#development)

## Overview

| Feature | What it does | Where you find it |
| --- | --- | --- |
| [Movable portraits](#portraits-and-sprites) | Drag, resize and hide NPC portraits | On the portrait |
| [Sprite fixes](#portraits-and-sprites) | Clickable area and buttons stay at the sprite, and the sidebar covers nobody | Automatic |
| [Condition symbols](#condition-symbols) | Shows poisoned, frightened and more above the head | Automatic |
| [Speaking highlight](#speaking-highlight) | Characters glow while their player talks on Discord | Automatic after setup |
| [Shop button](#shop-button) | Opens a merchant's Stockpile shop | On the character |
| [Who's here tonight](#whos-here-tonight) | Leaves out absent characters in every scene and adds missing ones | Sidebar |
| [Prepared scenes](#prepared-scenes) | Lists the scenes prepared in the Directing Desk, without going through folders | Sidebar, scene list |
| [Atmosphere](#atmosphere) | Edits the atmosphere of the live scene | Sidebar |
| [Alternate picture](#alternate-picture) | Switches to a second picture, such as the same place at night | Sidebar and scene editor |
| [To battle](#to-battle) | Goes to the battlemap and back to the scene | Sidebar |
| [Points of interest](#points-of-interest) | Labels on the picture that you reveal one by one | Sidebar |
| [Resizable Directing Desk](#resizable-directing-desk) | Movable lines between the columns | Directing Desk |

"Sidebar" is the **Stagehand** section at the end of the Exalted Scenes sidebar tab. Only the GM sees it. The tools for a scene appear there while a scene is live or in the preview.

## Features

### On the stage

#### Portraits and sprites

- **Move:** drag a portrait anywhere on the stage.
- **Resize:** turn the mouse wheel over a portrait, or use its plus and minus buttons.
- **Hide:** the eye button hides a portrait from the players. The GM still sees it faded.
- **Reset:** one button puts a portrait back to its usual place and size.
- The placement is saved for each scene, and players see the changes live.
- Half-body sprites stay at the bottom of the stage. Their clickable area follows the size of the sprite, and their drag, scale and flip buttons sit under the character instead of in the top left corner.

While the sidebar would cover characters, they move aside and return to their place when it closes. Every screen does this for its own sidebar, so the saved places stay the same.

In the Free composition layout, Exalted Scenes keeps its own controls and Stagehand only adds the hide button.

#### Condition symbols

Up to three symbols above a character's head show the conditions of the linked actor, for example poisoned, frightened, charmed, stunned, burning or below half hit points. Contamination from Dungeons of Drakkenheim is recognized too.

With [Sequencer](https://foundryvtt.com/packages/sequencer) and a JB2A module installed, many symbols are animated. The others use the condition icons of Foundry. Dead, unconscious, petrified and invisible characters also change their look.

You choose whether this applies to player characters, to all characters with a linked actor, or to nobody.

#### Speaking highlight

A character glows softly in their player's Foundry color while that player talks on Discord. A character with a pose named `Speaking` also switches to it while talking, and returns to the chosen emotion afterwards. This needs a [one-time setup](#discord-speaking-highlight) by the GM. Players install nothing.

#### Shop button

A character whose linked actor is the merchant of a [Stockpile](https://foundryvtt.com/packages/the-stockpile) shop gets a button that opens the shop. Players only see it while the shop is open.

### In the sidebar

#### Who's here tonight

Untick absent characters once, and they are left out of every scene. The remaining half-body sprites spread out to close the gaps. One button ticks the players who are online.

If someone who is here tonight is missing from the live scene, **Add the party to this scene** brings them in. New half-body sprites take the size of the others and their usual place, or a free spot beside them. The button is not there in a preview, because Exalted Scenes does not allow changes to it.

#### Prepared scenes

The **Prepared** button beside **Root** in the scene list shows every scene that is prepared in the Directing Desk, whatever folder it is in. Preview or play it from there. The search field filters the list by name, tag or folder. **Root** brings the folders back.

#### Atmosphere

Opens the atmosphere options of Exalted Scenes for the current scene. Saving applies them at once and keeps them with the scene.

#### Alternate picture

Give a scene a second picture or video in the Exalted Scenes scene editor, for example the same place at night or after a fire. The sidebar then shows a button that switches between the two, and the cast stays where it is. Each scene remembers which picture it shows.

#### To battle

Use **Battle setup** to link a battlemap to a scene and write a short description of where the fight happens. **To battle** then activates the map for everyone, shows the description on a card and posts it to the chat. **Back to the scene** brings the scene back exactly as it was.

#### Points of interest

Click a spot on the picture and give it a short label, such as "locked chest". Points stay secret until you reveal them in the sidebar. While editing, drag a point to move it.

### In the left toolbar

#### Wand & Widgets category

The buttons of the Wand & Widgets modules, such as Exalted Scenes, SessionFlow, The Stockpile and Worldfolio, move out of the token controls into a category of their own.

### In the Directing Desk

#### Resizable Directing Desk

Drag the lines between Scenes, Characters and Controls. Double-click a line to reset it. Each browser remembers its own layout.

## Requirements

| | |
| --- | --- |
| Foundry VTT | v14 |
| [Exalted Scenes](https://foundryvtt.com/packages/exalted-scenes) | Required, and you need your own copy. Tested with 8.1.1. |
| [The Stockpile](https://foundryvtt.com/packages/the-stockpile) | Optional, for the shop button |
| [Sequencer](https://foundryvtt.com/packages/sequencer) and JB2A | Optional, for animated condition symbols |
| Discord desktop app, Chrome or Edge, and the Stagehand browser extension | Optional, for the speaking highlight. Only the GM needs them. See the [setup guide](#discord-speaking-highlight). |

## Install

1. In Foundry or The Forge, install the module with this manifest URL:

   ```
   https://github.com/V3rotti/es-stagehand/releases/latest/download/module.json
   ```

2. Turn on **Stagehand for Exalted Scenes** in your world, next to Exalted Scenes.
3. Open the Exalted Scenes tab in the sidebar. The Stagehand section is at the end.

Everything except the speaking highlight works right away. For that one, follow the [Discord setup](#discord-speaking-highlight).

## Settings

| Setting | Default | Applies to |
| --- | --- | --- |
| Keep control buttons at the character | On | This browser |
| Keep characters clear of the sidebar | On | This browser |
| Fit the character area to the sprite | On | Everyone |
| Portrait size | 2.4 | Everyone |
| Group Wand & Widgets buttons | On | Everyone |
| Shop button on characters | On | Everyone |
| Condition symbols | Player characters only | Everyone |
| Highlight speaking characters | On | Everyone |
| Fallback highlight color, for characters without a player | Gold | Everyone |
| Speaking pose | `speaking` | Everyone |
| Link Players | | GM only |

## Discord speaking highlight

Characters glow while their player talks. Only the GM sets this up, once on each computer they run the game from. Players install nothing, and no Discord bot is needed.

### What you need

- **Stagehand**, installed and turned on in your world as described under [Install](#install).
- **The [Discord desktop app](https://discord.com/download)**, running and signed in. Discord in the browser is not enough.
- **Chrome, Edge or another Chromium browser**, with Foundry open in it as GM. Firefox, Safari and the Foundry desktop app cannot use the extension.
- **The Stagehand Discord Link extension**, which comes with every Stagehand release. Step 1 installs it.
- **Discord StreamKit**, Discord's own free overlay page. Step 2 connects it. You do not need OBS.

The extension works with Foundry on The Forge and on `http://localhost`. For any other address, see [Other Foundry addresses](#other-foundry-addresses) first.

### 1. Install the browser extension

**From the Chrome Web Store:** if you have the store link, open it and choose **Add to Chrome**. The browser then keeps the extension up to date, and you can skip the list below. The entry is unlisted, so searching the store does not find it.

**By hand:**

1. Download [discord-link-extension.zip](https://github.com/V3rotti/es-stagehand/releases/latest/download/discord-link-extension.zip).
2. Unpack it into a folder that you will keep. The browser loads the extension from there, so it stops working if you delete or move the folder.
3. Open `chrome://extensions`, or `edge://extensions` in Edge.
4. Turn on **Developer mode**.
5. Choose **Load unpacked** and pick the `chrome-extension` folder. **Stagehand Discord Link** appears in the list.

Either way, a page opens that says what the extension reads. Choose **Agree and turn on**. It does nothing before that. You can open the page again with the extension's icon.

Use only one of the two: remove a hand-loaded copy when you install from the store.

### 2. Connect Discord StreamKit

1. Start the Discord desktop app.
2. In the same browser, open [Discord StreamKit](https://streamkit.discord.com/overlay) and choose **Install for OBS**.
3. Discord asks whether StreamKit may connect. Allow it there.
4. Open the **Voice Widget** tab and pick your server and voice channel.
5. Copy the URL shown there and open it in a new tab. Join the voice channel in Discord and wait until your name appears on the page.
6. Close the tab. The extension remembers the channel.

### 3. Link the players in Foundry

1. Reload Foundry. The browser asks once whether the site may access your local network. Allow it, because that is how the overlay reaches the Discord app.
2. Open Foundry's settings, find **Stagehand for Exalted Scenes** and choose **Link Players**.
3. Pick a character for each person in the voice channel and save. Only characters whose linked actor belongs to a player are listed. Someone who is not there yet can be added with their Discord user ID, or later.
4. Show a scene with your character and talk. The character should glow.

Before a session you only need Discord and Foundry open. The overlay loads out of sight inside your Foundry tab.

### Optional: a speaking pose

Add a pose named `Speaking` to a character in Exalted Scenes. It replaces the current pose or emotion while the player talks, and that one comes back afterwards. You can choose another name in the settings.

### Changing the channel and updating

- **Another voice channel:** open its StreamKit URL once, as in step 2.
- **Updating the extension:** the store version updates by itself. For a hand-loaded copy, Foundry updates the module but not the extension. Download the new zip, replace the files in your folder and press the reload button of the extension on the extensions page. Then reload Foundry.

### If nothing glows

- **Link Players shows nobody:** check that the Discord desktop app is running and that you are in the voice channel. Then open the StreamKit URL again. If your name does not appear there either, repeat step 2.
- **Your name appears on the StreamKit page, but not in Foundry:** reload Foundry and check that the site may access your local network. You find this in the site settings, next to the address bar.
- **People are listed, but nobody glows:** check that each person has a character in **Link Players**, that the character is in the scene, and that **Highlight speaking characters** is on.

### Other Foundry addresses

If you host Foundry somewhere other than The Forge or `http://localhost`, add your address to `manifest.json`, `background.js` and `rules.json` in the `chrome-extension` folder. Then reload the extension. Browsers only allow access to the local network from a secure address, so use `https`.

### What the extension can see

See the [privacy policy](PRIVACY.md). The extension reads who is in the channel and who is speaking, and passes that only to your Foundry tab. Foundry then tells the players which characters to highlight. The extension never handles the audio. StreamKit normally refuses to load inside another page. The extension lifts that for its voice overlay on The Forge and `localhost` only.

## Scope and limits

- Stagehand runs beside Exalted Scenes. It is not a fork, contains none of its code and is not affiliated with Wand & Widgets. Please report problems with Stagehand [here](https://github.com/V3rotti/es-stagehand/issues) and not to them.
- Some features rely on parts of Exalted Scenes that are not a documented interface, so an update of Exalted Scenes can break them until Stagehand catches up.
- The interface is in English.
- Hit points are read the way the D&D 5e system stores them. Other game systems are untested.

## Development

`node test/stage.test.cjs`, `node test/tools.test.cjs`, `node test/extension.test.cjs` and `node test/overlay.test.cjs` run the checks. They need Playwright with Chromium, and the last one also needs OpenSSL and the free port 6463.

To release, publish a GitHub release with a tag such as `v1.4.0`. The workflow attaches the files.

The store version of the extension is updated by hand: raise `version` in `chrome-extension/manifest.json` when the extension changes, and upload `discord-link-webstore.zip` in the developer dashboard. The form texts are in [store/listing.md](store/listing.md).
