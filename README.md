# Stagehand for Exalted Scenes

An unofficial add-on for [Exalted Scenes](https://foundryvtt.com/packages/exalted-scenes) by Wand & Widgets, for Foundry VTT v14. It runs beside Exalted Scenes and contains none of its code. You need your own copy of Exalted Scenes.

## Features

- **Resizable Directing Desk.** Drag the lines between Scenes, Characters and Controls. Double-click a line to reset it. Each browser remembers its own layout.
- **Control buttons at the character.** Brings the drag, scale and flip buttons back from the top left corner.
- **Sprite-sized characters.** The clickable area of a half sprite follows the size of the sprite.
- **Movable portraits.** In a live scene or a preview, the GM drags portraits anywhere, resizes them and hides them from the players. Half-body sprites stay at the bottom. The placement is saved for each scene. Free composition keeps the controls of Exalted Scenes, and only gets the hide button.
- **Who's here tonight.** Untick absent characters once, and they are left out of every scene. The remaining half-body sprites close the gaps.
- **Points of interest.** Click a spot on the scene picture and give it a short label. Players see it once the GM clicks it. The GM drags points to move them and right-clicks to edit or delete them.
- **Conditions.** A light filter shows conditions such as poisoned, frightened, unconscious, contaminated or below half hit points.
- **To battle.** Opens the linked battlemap and shows the players a short description. The scene waits underneath and comes back exactly as it was.
- **Day and night.** Shows a linked night picture with the same cast, or darkens the picture.
- **Shop button.** A character whose linked actor is the merchant of a [Stockpile](https://foundryvtt.com/packages/the-stockpile) shop gets a shop button. Players only see it while the shop is open.
- **Speaking highlight.** Characters glow while their player talks on Discord, and can switch to a speaking pose.

The GM's bar on the left holds the tools for the scene on stage. It can be dragged anywhere. The link button sets the night picture, the battlemap and the description of a scene.

Most features can be turned off in the module settings.

## Install

In Foundry or The Forge, install the module with this manifest URL:

```
https://github.com/V3rotti/es-stagehand/releases/latest/download/module.json
```

## Discord speaking highlight

Only the GM needs this setup. It needs the Discord desktop app and a Chromium browser such as Chrome or Edge.

1. Download `discord-link-extension.zip` from the latest release and unpack it.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick the `chrome-extension` folder.
3. Open [Discord StreamKit](https://streamkit.discord.com/overlay), choose **Install for OBS**, allow it in Discord, and open the **Voice Widget** tab. Pick your server and voice channel, then open the URL shown there in its own browser window.
4. Reload Foundry, join the voice channel, and open **Module Settings > Stagehand > Link Players**. Pick a character for each person.

Keep the StreamKit window open during the session. The extension reads who is in the channel and who is speaking, and passes that only to your Foundry tab. It never handles the audio.

For a speaking pose, add a pose named `Speaking` to a character in Exalted Scenes. It replaces the neutral pose while the player talks. Poses such as Furious stay as they are.

If you host Foundry somewhere other than The Forge or `localhost`, add your address to `chrome-extension/manifest.json` and `chrome-extension/background.js`.

## Development

`node test/stage.test.cjs`, `node test/tools.test.cjs` and `node test/extension.test.cjs` run the checks. They need Playwright with Chromium.

To release, publish a GitHub release with a tag such as `v1.1.0`. The workflow attaches the files.
