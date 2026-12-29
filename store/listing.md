# Chrome Web Store form texts

Upload `discord-link-webstore.zip`. Attached to every release from 1.5.0 on.

## Store listing

**Description**

```
Stagehand Discord Link is the companion extension for the Stagehand module for Foundry VTT. While you run a game, the characters on stage glow when their player speaks in your Discord voice channel.

Only the Game Master needs it. Players install nothing, and no Discord bot is needed.

You need:
• Foundry VTT on The Forge or localhost, with the Stagehand and Exalted Scenes modules
• The Discord desktop app
• The voice widget address from Discord StreamKit

Setup guide: https://github.com/V3rotti/es-stagehand#discord-speaking-highlight

The extension reads who is in the voice channel and who is speaking. It never reads audio or messages, and the developer receives no data.

Unofficial hobby project, not affiliated with Discord, Foundry Gaming, The Forge or Wand & Widgets.
```

- **Category:** Games
- **Language:** English
- **Store icon:** `chrome-extension/icons/icon128.png`
- **Screenshots:** `store/screenshot-1.png`, `store/screenshot-2.png`
- **Small promo tile (optional):** `store/promo-small.png`
- **Homepage URL:** https://github.com/V3rotti/es-stagehand
- **Support URL:** https://github.com/V3rotti/es-stagehand/issues

## Privacy

**Single purpose**

```
Tells the user's Foundry VTT game who is speaking in their Discord voice channel, so that the matching characters can be highlighted.
```

**storage justification**

```
Remembers the address of the chosen StreamKit voice overlay and that the user agreed to the data use.
```

**declarativeNetRequestWithHostAccess justification**

```
Removes the X-Frame-Options response header from one page only, https://streamkit.discord.com/overlay/voice/, and only when it is loaded as a frame by forge-vtt.com or localhost. This lets the read-only voice overlay run hidden inside the user's game tab, so no extra tab has to stay open.
```

**Host permission justification**

```
streamkit.discord.com: read the voice overlay (who is in the channel and who is speaking). forge-vtt.com and localhost: the two places where the user's Foundry VTT game runs; the speaking state is handed to that tab and the hidden overlay frame is added there.
```

- **Remote code:** No
- **Data usage:** tick *Personally identifiable information* (Discord names and user IDs) and *Website content* (read from the overlay page). Tick all three certifications.
- **Privacy policy URL:** https://github.com/V3rotti/es-stagehand/blob/main/PRIVACY.md

## Distribution

- **Visibility:** Unlisted
- **Payments:** Free
- **Regions:** all

## Test instructions

No login is needed for the extension itself. The field takes about 500 characters.

```
1. After install a page opens. Click "Agree and turn on".
2. Full test needs the Discord desktop app: at streamkit.discord.com/overlay choose Install for OBS, Voice Widget, pick a voice channel, open that URL in a tab and join the channel.
3. Serve any HTML file at http://localhost:8000/game/ and open it. A hidden frame with the overlay is added. In its console run addEventListener("message",e=>console.log(e.data)) and speak: the speaking state is logged.
```
