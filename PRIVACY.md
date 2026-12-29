# Privacy policy: Stagehand Discord Link

Last updated: 29 December 2026

Stagehand Discord Link is a browser extension that lets the [Stagehand](README.md) module for Foundry VTT show who is talking in a Discord voice channel. It is an unofficial hobby project and is not affiliated with Discord, Foundry Gaming or The Forge.

## What it handles

The extension does nothing until you choose **Agree and turn on** on its settings page. After that:

| Data | Source | Use | Stored |
| --- | --- | --- | --- |
| Discord user ID, display name and speaking state of each person in the voice channel | Discord's StreamKit voice overlay page | Handed to your Foundry tab to highlight characters | Not stored by the extension |
| Address of the voice overlay page (contains server and channel IDs) | The overlay page you opened | Reopening the overlay inside your Foundry tab | In your browser, on this device |
| That you agreed | Your click | Remembering your choice | In your browser, on this device |

It does not read or record audio, chat messages, passwords or browsing history.

## Who receives it

- The developer receives nothing. There is no developer server, analytics or advertising.
- The extension hands the data to the Foundry page in your browser, on `forge-vtt.com` or `localhost`. Other scripts running on that page, such as other Foundry modules, can see it.
- The Stagehand module stores, in your Foundry world, which Discord user ID you linked to which character, and tells the connected players which characters are talking.
- The overlay page itself is run by Discord and is covered by [Discord's privacy policy](https://discord.com/privacy).

## Limited Use

The use of information received by this extension adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements. Data is used only for the speaking highlight. It is not sold, not used for advertising or creditworthiness, and not read by the developer.

## Removing your data

**Turn off** on the settings page stops all reading. Removing the extension deletes everything it saved in the browser. The links between Discord users and characters are removed under **Link Players** in Foundry.

## Contact

Open an issue at <https://github.com/V3rotti/es-stagehand/issues>.
