# 📜 Dragonwilds Quest Guides

**Every quest and activity in _RuneScape: Dragonwilds_, in one place: where to start, what to bring, every step, with maps and pictures.**

👉 **https://joaopmsilva.github.io/dragonwilds-quests/**

[![Support me on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20me-ff5e5b?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/paradoxjs)
[![Penguin map](https://img.shields.io/badge/Penguin%20map-KGP%20Field%20Guide-c9431a?style=for-the-badge)](https://joaopmsilva.github.io/dragonwilds-penguins/)
[![Server mod](https://img.shields.io/badge/Server%20mod-RSDWServerAPI-5865F2?style=for-the-badge&logo=github&logoColor=white)](https://joaopmsilva.github.io/RSDWServerAPI/)

- 🗺️ **Every quest and activity** (44 quests and 8 activities after the Luminance update): the main story in order, side quests by region (Penguin Hunting included), and activities such as X Marks The Spot and The Rug Pull
- ✦ **New and updated guides are marked**, and the newest update has its own row at the top
- ▶️ **Follow along step by step**: tick off each walkthrough step, see what's next, and jump back to it from the floating progress bar
- 🎒 **Items to bring** as a checklist, with a copyable list and a bag you can open from anywhere in the guide
- 🎉 **Finish the last step** and the quest is marked done
- 🔗 **Marking a quest done marks the quests it needs too**: done Withering Heights means Dragon Slayer and First Steps are done, and The Rug Pull brings X Marks The Spot with it. It follows each guide's requirements on the wiki, and skips the ones you only need to have started
- ✅ **Your progress on the front page**: quests done, the ones you've started ("Pick up where you left off") and what's next in the story. It all stays in your browser, kept between visits
- 💾 **Backup and restore**: download your progress as a small file and restore it after clearing your browser, or on another device
- 🔎 **Search and filters** by type and region
- 📍 **Interactive maps** of quest locations, on the game's world map
- 🧭 **See where everyone and everything is**: on a wide screen, a map beside the guide follows along as you read, showing the NPCs, monsters, resources and places in the step you're on (hover over a name to see just that one). On smaller screens, a pin after each name opens the map
- 📱 Works on phones, light and dark mode

## Where the guides come from

The guides are the [RuneScape: Dragonwilds Wiki](https://dragonwilds.runescape.wiki/)'s quest articles, reformatted for this site. Found a mistake or a missing step? Fix it on the wiki: it shows up here the next time the site is rebuilt. Each guide links back to its wiki article and its editors.

## Rebuilding

```bash
npm install
npm run build               # uses the pages cached in .cache/
npm run build -- --refresh  # fetches every page again, after a game update
```

`tools/build.mjs` reads the wiki's [List of quests](https://dragonwilds.runescape.wiki/w/List_of_quests), so new quests are picked up on their own. Activities are listed at the top of the script, along with the release dates and requirements the wiki doesn't give. It fetches each article through the wiki's API, removes the wiki's navigation and notices, turns the wiki's maps into Leaflet maps and saves every picture as WebP in `img/`.

It also rebuilds on its own: every hour, [a GitHub Action](.github/workflows/update.yml) runs `tools/check.mjs`, which asks the wiki in one request whether the quest list or any guide has changed since the last build (`revisions.json`). If one has, it rebuilds and pushes. A new quest joins the site once the wiki has an article for it. New activities still need adding to the list at the top of `tools/build.mjs`.

Each guide keeps its address when the wiki renames the article: `slugs.json` pins each wiki page id to its folder. When a folder does have to change, list the old name in `MOVED` in `tools/build.mjs`. The old address then redirects, and the site moves any ticks saved under it.

When the wiki has an article for a quest but no walkthrough yet, `tools/from-game/<slug>.html` can fill in: an overview, map and walkthrough read from the game's files, written in the wiki's own markup. The build adds it only while the article has no Walkthrough section, labels it on the page, and warns when it can go. True Devotee has one, from [RSDWArchive](https://github.com/RSDWArchive/RSDWArchive).

The pins after names come from the page each name links to: the map on its wiki page; failing that, where the game's own map writes the place's name (`tools/places.json`, from the game's files, plus a few places it has no label for); failing that, the place its infobox says it's in, when that place is on the map. `tools/where.json` keeps what each page had, with the page's revision, so a rebuild reads only the pages that changed.

The maps use the world-map tiles from the [penguin map](https://github.com/joaopmsilva/dragonwilds-penguins).

## Credits and licence

- Guide text, maps and pictures: the [RuneScape: Dragonwilds Wiki](https://dragonwilds.runescape.wiki/) and its editors, under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Every guide links to the wiki article it was made from, and to its editors.
- Icons (`img/icons/`): [Quests journal icon](https://dragonwilds.runescape.wiki/w/File:Quests_journal_icon.png), [Primary quest marker icon](https://dragonwilds.runescape.wiki/w/File:Primary_quest_marker_icon.png), [Secondary quest marker icon](https://dragonwilds.runescape.wiki/w/File:Secondary_quest_marker_icon.png), [Scroll icon](https://dragonwilds.runescape.wiki/w/File:Scroll_icon.png), [Chest Icon](https://dragonwilds.runescape.wiki/w/File:Chest_Icon.png), [Lodestone](https://dragonwilds.runescape.wiki/w/File:Lodestone.png), [Penguin Coin](https://dragonwilds.runescape.wiki/w/File:Penguin_Coin.png), from the wiki, under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). The pages built from them (the guide folders, `index.html` and `img/`) are shared under the same licence.
- _RuneScape: Dragonwilds_ and its art © Jagex Ltd. This is a fan site, not affiliated with Jagex.
- The site's own code (`tools/`, `site.js`, `style.css`) is MIT licensed: see [LICENSE](LICENSE).
- Visits are counted with [GoatCounter](https://www.goatcounter.com/): no cookies, nothing personal.

## Also by me

- 🐧 **[KGP Field Guide](https://joaopmsilva.github.io/dragonwilds-penguins/)**: all 223 Killer Gentoo Penguin spots on an interactive map.
- 🐉 **[RSDWServerAPI](https://joaopmsilva.github.io/RSDWServerAPI/)**: a free server mod and Discord bot for Dragonwilds dedicated servers.

Made by Paradox. ☕ **[Support me on Ko-fi](https://ko-fi.com/paradoxjs)** if this helped.
