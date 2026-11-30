# Top Backrooms games on Google Play (with iOS/Steam context): metrics benchmark, late 2026

Method and data date: all Google Play figures were collected on **2026-11-29** directly from the US English store pages (`https://play.google.com/store/apps/details?id=<package>&hl=en&gl=US`). I found candidates by scraping Play search results for 22 queries ("backrooms", "backrooms multiplayer", "backrooms online", "escape the backrooms", "backrooms vhs", "backrooms found footage", "backrooms level 0", "poolrooms", "liminal horror", "backrooms nextbot", "backrooms obby", "exit the backrooms", etc.). Then I parsed each detail page. Which fields mean what:
- **Exact installs** is the raw integer that Google Play embeds in the page data next to the public bracket (for example `["5,000,000+",5000000,6938539,"5M+"]`). This is the same "real installs" figure that Play scraper libraries expose. Google never states it publicly as a metric, so treat it as indicative rather than audited.
- **Ratings** is the count Play shows ("35.1K reviews"). The histogram embedded in the page sometimes gives a slightly lower total (for example Backrooms Descent shows 30,584 in the histogram and 35.1K on display), so I used the displayed number.
- **Released** is the earliest date embedded in the page data. When only one date was present, the release date is marked "n/v" (not verifiable).
- **Content rating** uses the US (ESRB-style) labels Play shows.
- **Ads/IAP** comes from the "Contains ads" and "In-app purchases" badges. The IAP range is the one in the app's own offer block.
- All the games listed are free to install unless marked paid.

Source URL pattern for every Play row: `https://play.google.com/store/apps/details?id=<package id>` (accessed 2026-11-29).

## Q1. Master table: most successful Backrooms-themed games on Google Play (exact title, developer, package, installs, rating, dates, monetization, content rating)

### Takeaway
The installs leaderboard is led by **Backrooms x Nextbot/meme hybrids** and the hide-and-seek title from Azur Games. Five titles have more than 20M installs: Hide in The Backrooms ~68M, Nextbots backroom Meme Hunters ~63M, Nextbots In Backrooms: Shooter ~49M, Backrooms Brainrot Chase Rooms ~33M and Noclip ~22M. Among "pure" atmospheric Backrooms games, the best performer is **Sushi Studios' Backrooms Descent** (6.9M installs, 4.6★, 35.1K ratings). Its sibling **Backrooms Company Multiplayer** (2.8M, 4.7★) has the best rating of any game with real volume. Nearly every game uses the free-to-play model with ads.

### Cited Findings
Ranked by the exact install figure. All Play data is from 2026-11-29. Mode and aesthetic come from each store description.

| # | Exact Play title | Developer | Package id | Bracket | Exact installs | Rating | Ratings (shown) | Released | Last update | Ads / IAP (range) | Content | Mode (per description) | Type |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Hide in The Backrooms: Horror | CASUAL AZUR GAMES | hide.seek.room | 50M+ | 68,057,312 | 4.1 | 43.9K | Nov 23, 2022 | Oct 22, 2026 | No ads badge / IAP $2.99–$99.99 | Teen | Not stated (hide/escape vs nextbots) | Nextbot hybrid |
| 2 | Nextbots backroom Meme Hunters | playducky.com | com.CreaTeamMobile.NextbotsinBackrooms | 50M+ | 63,136,403 | 4.4 | 272K | Aug 30, 2022 | Jul 28, 2026 | Ads / IAP $0.99–$5.49 | Teen | Not stated | Nextbot/meme |
| 3 | Nextbots In Backrooms: Shooter | HOOKAH GAMES IT SERVICE L.L.C | com.rimashev.nextbot | 10M+ | 48,630,882 | 4.4 | 93.7K | Mar 11, 2023 | Sep 15, 2026 | Ads / IAP $0.99–$99.99 | Teen | Online multiplayer, PvP, hide-and-seek | Nextbot/shooter |
| 4 | Backrooms Brainrot Chase Rooms | M4P Media | com.m4pmedia.nextbotevade | 10M+ | 32,890,721 | 4.2 | 41.5K | Sep 12, 2022 | Jul 22, 2026 | Ads / IAP $0.99–$13.99 | Everyone 10+ | Mentions "online"; mainly chase. The description now brands it "Meme Bots" | Brainrot/meme |
| 5 | Noclip : Backrooms Multiplayer | superfps - fzco | com.noclip.multiplayer | 10M+ | 22,183,556 | 3.8 | 49.4K | Oct 31, 2022 | Dec 13, 2025 | Ads / no IAP badge | Teen | **Online co-op with friends, proximity voice chat**, plus single-player | Pure Backrooms |
| 6 | Backrooms Descent: Horror Game | Sushi Studios | com.SushiStudios.BackroomsDescent | 5M+ | 6,938,539 | 4.6 | 35.1K | Feb 22, 2022 | Nov 22, 2026 | Ads / IAP $0.99–$99.99 | Teen | Single-player, multi-level descent | Pure Backrooms |
| 7 | Nextbots in Backrooms Hunter | Mirai Studio PTE. LTD | com.mirai.nextbots.shooter.backrooms | 5M+ | 5,900,894 | 3.1 | 1.71K | May 16, 2024 | Jan 10, 2026 | Ads / no IAP badge | Everyone | Multiplayer with friends | Nextbot/shooter |
| 8 | Nextbots Backroom: Meme Hunter | TOMATO Studio | com.w.play.nextbotfps.survival | 1M+ | 3,590,251 | 4.2 | n/v | n/v | Nov 26, 2026 | Ads | Everyone 10+ | Mentions friends | Nextbot/meme |
| 9 | Backrooms Company Multiplayer | Sushi Studios | com.SushiStudios.BackroomsCompany | 1M+ | 2,804,068 | **4.7** | 25.3K | Oct 4, 2024 | Nov 12, 2026 | Ads / IAP $0.99–$89.99 | Teen | **Co-op, solo or with friends; scavenge scrap as a company** (Lethal Company-style loop) | Pure Backrooms |
| 10 | Backrooms | Esyverse | com.IEP.Backrooms | 1M+ | 2,766,207 | 3.6 | 9.83K | Dec 4, 2021 | Nov 1, 2025 | No ads or IAP badges | Teen | Single-player | Pure Backrooms (early creepypasta adaptation) |
| 11 | Backrooms Online: Coop Escape | IndieFist Horror Games | com.IndieFist.Backrooms.Anomaly | 1M+ | 1,897,111 | 4.3 | 5.58K | Jun 15, 2022 | Oct 19, 2026 | Ads / IAP $1.59–$3.49 | Everyone | **Online co-op for up to 4 players, proximity voice**, single-player and multiplayer modes, puzzles | Pure Backrooms |
| 12 | Infinite Backrooms Escape | LazySoft Studios | com.LazySoftStudios.InfiniteBackroomsEscape | 1M+ | 1,624,698 | 3.4 | 1.88K | Mar 28, 2023 | Aug 20, 2026 | Ads | Teen | Single-player | Pure Backrooms |
| 13 | Backrooms: Lost in Level 0 | Apache Gunner Games | com.ApacheGunnerGames.BackroomsLostinLevel0 | 1M+ | 1,323,115 | 4.0 | 3.19K | Aug 15, 2024 | Oct 13, 2025 | Ads | Everyone | Single-player ("lone explorer") | Pure Backrooms |
| 14 | Escape from Backrooms - Horror | RedboxSoft | com.plexygame.horror | 1M+ | 1,187,672 | 4.2 | 2.89K | Sep 24, 2022 | Sep 19, 2026 | Ads | Teen | Single-player, hide-and-seek and puzzles | Backrooms-lite |
| 15 | Backrooms Buff Doge Horror | Moustache Banana | com.MoustacheBanana.BackroomsBuffDoge | 1M+ | 1,012,769 | 4.3 | 3.5K | Apr 26, 2022 | Nov 24, 2025 | Ads | Everyone 10+ | Single-player | Meme |
| 16 | Backrooms Brainrot: hide&seek | Hapix Games | brainrot.backroom.hapix | 500K+ | 818,243 | 3.9 | 695 | **Apr 30, 2026** | Nov 24, 2026 | No ads badge / IAP $2.29–$11.99 | Teen | Offline hide-and-seek | Brainrot |
| 17 | Parkour Escape: The Backrooms | Blox Global | com.Parkour.Escape.The.Backrooms | 500K+ | 593,948 | 3.7 | 331 | **Aug 28, 2026** | Sep 10, 2026 | Ads | Everyone | Offline, 3 modes (escape, obby, parkour) | Obby hybrid |
| 18 | Backrooms Horror Game | ART-KAR, LLC | com.backrooms.horrorgame | 100K+ | 468,797 | 3.4 | 808 | Jan 7, 2025 | Aug 2, 2025 | Ads / IAP $0.99 | Teen | Single-player | Pure Backrooms |
| 19 | Nextbots Backrooms: Meme Chase | TOMATO Studio | com.t2t.nextbotfps.survival.play | 100K+ | 371,793 | 4.2 | n/v | n/v | Nov 20, 2026 | Ads | Everyone 10+ | Mentions friends | Nextbot/meme |
| 20 | Still Motion: Backrooms Lvl 94 | Davilkus Games | com.DavilkusGames.ExitTheBackrooms_94 | 100K+ | 355,454 | **4.7** | 2.16K | **Dec 12, 2025** | Jul 9, 2026 | Ads | Teen | Single-player (Level 94 / animation-styled level) | Pure Backrooms |
| 21 | Nextbot Chase Backrooms Game | Gamersmind Studio | com.gms.nextbot.chase.backrooms.horror.face.game | 100K+ | 353,400 | 3.5 | 527 | Jan 27, 2023 | Aug 31, 2026 | Ads / IAP | Teen | Chase | Nextbot |
| 22 | Backroom Chase: Meme Nextbot | Audrey89 | com.meme.shooter.sandbox.mod2024 | 100K+ | 347,436 | 2.7 | 209 | Jun 18, 2025 | Aug 19, 2026 | Ads | Teen | Chase | Nextbot |
| 23 | Backrooms Multiplayer: Liminal | Redour | com.redour.BackroomsMultiplayer | 100K+ | 289,584 | 3.8 | 763 | **Jun 21, 2026** | Sep 9, 2026 | Ads / IAP $0.49–$11.99 | Teen | **Online co-op with friends**, or solo | Pure Backrooms |
| 24 | Backrooms Found Footages | Games Core Studios | com.GamesCoreStudios.BackroomsFoundFootages | 100K+ | 272,442 | 3.6 | 764 | Oct 13, 2022 | Oct 30, 2026 | Ads | Teen | Single-player; **found footage**, explicitly references Kane Pixels | Found footage |

More Backrooms titles with fewer than 270K installs (same source and date):
- Backrooms : Movie (Backrooms LLC, com.backrooms.extract): 100K+ / 161,344 installs, 4.6★ (980 ratings). Released **Feb 26, 2026**, updated Nov 18, 2026. Has ads, Teen. Described as a found-footage, offline horror runner.
- Backrooms: Thalassophobia (Apache Gunner Games): 100K+ / 152,599 installs, 3.8★ (745). Released May 14, 2025.
- Backrooms: Run To Survive! (Apache Gunner Games): 100K+ / 132,166 installs, 4.4★ (1.24K). Released Nov 27, 2024.
- Backrooms: Level Fun (Apache Gunner Games): 100K+ / 131,007 installs, 4.1★ (673).
- The Backrooms: ACU (Mobile) (benfont, com.mothcade.acu): 50K+ / 99,482 installs, 4.4★ (669). Released Nov 4, 2025. **Bodycam** first-person view, procedural maze.
- Backrooms (Manja Studio, com.sarangkoding.backrooms): **paid at $0.49**, 50K+ / 88,493 installs, 3.4★ (1.02K).
- Retro Backrooms (SfantasticGames): 50K+ / 85,444 installs, 3.6★.
- Backrooms 97 - Retro Descent (MOTHCADE, com.itxapps.backrooms): 50K+ / 78,210 installs, 2.9★ (186).
- Obby In Backrooms (LazySoft): 116,132 installs, 2.2★.
- Backrooms Nextbot Chase (BekoCan): 170,433 installs, 2.8★.
- Backrooms Level 0: The Lobby (star-moon games): 12,740 installs, 4.2★, no ads. Released May 14, 2026.
- Survive In Backrooms - Eerie (賽西爾cecill): 36,468 installs, 3.6★, VHS/camera.
- Backrooms Observer: Anomaly (IceMoon): 15,147 installs, 1.9★.

Source for all of the above: Play detail pages, pattern `https://play.google.com/store/apps/details?id=<package>` (for example [Backrooms Descent](https://play.google.com/store/apps/details?id=com.SushiStudios.BackroomsDescent), [Backrooms Company Multiplayer](https://play.google.com/store/apps/details?id=com.SushiStudios.BackroomsCompany), [Noclip](https://play.google.com/store/apps/details?id=com.noclip.multiplayer), [Hide in The Backrooms](https://play.google.com/store/apps/details?id=hide.seek.room), [Nextbots backroom Meme Hunters](https://play.google.com/store/apps/details?id=com.CreaTeamMobile.NextbotsinBackrooms), [Nextbots In Backrooms: Shooter](https://play.google.com/store/apps/details?id=com.rimashev.nextbot), [Backrooms Online: Coop Escape](https://play.google.com/store/apps/details?id=com.IndieFist.Backrooms.Anomaly), [Still Motion: Backrooms Lvl 94](https://play.google.com/store/apps/details?id=com.DavilkusGames.ExitTheBackrooms_94)), accessed 2026-11-29.

### Inferences
- If the leaderboard is limited to "pure" Backrooms games (liminal exploration and escape, no meme or nextbot gimmick), the top 5 by installs are Noclip (22.2M), Backrooms Descent (6.9M), Backrooms Company Multiplayer (2.8M), Esyverse Backrooms (2.8M) and IndieFist Backrooms Online (1.9M). These are realistic upper benchmarks for an indie. Most of them launched in 2022, when the meme peaked.
- Sushi Studios is the clear quality leader: two titles with 4.6–4.7★ and about 60K ratings combined. A ratings-to-installs ratio of about 0.5–0.9% is typical of the healthy titles (Descent 35.1K/6.9M ≈ 0.5%; Company 25.3K/2.8M ≈ 0.9%).
- Monetization is almost universally ads + IAP with a large IAP ceiling ($89.99–$99.99 at Sushi, HOOKAH and Azur). Paid titles (Manja $0.49, ART-KAR "Backrooms Nightmare" $0.99) stay small.
- Content rating is mostly **Teen**. A few of the largest titles use Everyone / Everyone 10+ (IndieFist, M4P, Mirai), which may widen the reachable audience.

### Gaps
- The Play page does not show an exact release date for TOMATO Studio's two titles. Its 3.59M installs may be either a fast-growing new app or an older app republished, and I could not verify which.
- No AppMagic or Sensor Tower revenue or download estimates were gathered, because they are behind paywalls or need a login. The Play "exact installs" integer is lifetime and cumulative, not monthly.
- The rating and ratings count are for the US locale. Ratings on Play can vary by country and device.
- "Hide in The Backrooms" shows no "Contains ads" badge on its US page, even though Azur Games titles usually carry ads. I am reporting the badge as shown, without verifying in-game ads.

## Q2. Single-player vs multiplayer/co-op/online, and found-footage/VHS/camcorder aesthetics

### Takeaway
Online multiplayer is a proven driver. Noclip, Backrooms Company, IndieFist and HOOKAH's PvP shooter all have more than 1.8M installs, and proximity voice chat is advertised by the co-op leaders. **Found-footage/VHS/bodycam is underexploited on Play**: no title with that aesthetic exceeds roughly 300K installs, which leaves a clear gap given Kane Pixels and The Backrooms 1998 on PC.

### Cited Findings
- Multiplayer/co-op advertised in the description (all from Play pages, 2026-11-29):
  - Noclip: "Escape from backrooms with your friends by playing online. There is proximity voice chat", 22.2M installs ([Play](https://play.google.com/store/apps/details?id=com.noclip.multiplayer)).
  - Backrooms Company Multiplayer: "explore various levels of the Backrooms, either alone or with friends, scavenging for crucial scraps", 2.8M installs ([Play](https://play.google.com/store/apps/details?id=com.SushiStudios.BackroomsCompany)).
  - Backrooms Online: Coop Escape: "Coop horror gameplay with up to 4 players • Voice chat proximity system • Single-player and multiplayer modes", 1.9M installs ([Play](https://play.google.com/store/apps/details?id=com.IndieFist.Backrooms.Anomaly)).
  - Nextbots In Backrooms: Shooter: multiplayer/online/PvP/hide-and-seek, 48.6M installs ([Play](https://play.google.com/store/apps/details?id=com.rimashev.nextbot)).
  - Nextbots in Backrooms Hunter: multiplayer with friends, 5.9M installs ([Play](https://play.google.com/store/apps/details?id=com.mirai.nextbots.shooter.backrooms)).
  - Backrooms Multiplayer: Liminal: online co-op or solo, 289.6K installs ([Play](https://play.google.com/store/apps/details?id=com.redour.BackroomsMultiplayer)).
  - Backrooms Multiplayer : Lost (GOODSKY, com.goodsky.backrooms): online team-up, 12,491 installs, 4.6★. Released Aug 18, 2026 ([Play](https://play.google.com/store/apps/details?id=com.goodsky.backrooms)).
  - Backrooms: Multiplayer Horror (All Out Games, game.allout.backrooms): asymmetric play where "One player becomes the Backrooms monster", 21,168 installs, 3.6★ (50 ratings). Released Jun 8, 2026 ([Play](https://play.google.com/store/apps/details?id=game.allout.backrooms)).
  - Lamp Room: Backrooms Co-op (Autofract, com.autofract.lamproom): online co-op with voice, 353 installs. Released Nov 28, 2026 ([Play](https://play.google.com/store/apps/details?id=com.autofract.lamproom)).
  - LEVELS (Open World Backrooms) (Ripperwing Mobile Warsaw, levels.backrooms): online, proximity voice, procedural, 12 installs. Released Nov 17, 2026 ([Play](https://play.google.com/store/apps/details?id=levels.backrooms)).
- Single-player (no online mode advertised): Backrooms Descent, Esyverse Backrooms, Infinite Backrooms Escape, Backrooms: Lost in Level 0 ("lone explorer"), Escape from Backrooms - Horror, Buff Doge, Still Motion: Backrooms Lvl 94, plus the Apache Gunner series (Play pages above).
- Found-footage / VHS / camcorder / bodycam / retro titles:
  - Backrooms Found Footages (272K installs, 3.6★; description cites Kane Pixels) ([Play](https://play.google.com/store/apps/details?id=com.GamesCoreStudios.BackroomsFoundFootages)).
  - Backrooms : Movie (161K, 4.6★, found footage) ([Play](https://play.google.com/store/apps/details?id=com.backrooms.extract)).
  - The Backrooms: ACU (Mobile) (99K, 4.4★, bodycam) ([Play](https://play.google.com/store/apps/details?id=com.mothcade.acu)).
  - Backrooms Liminality (MORPH, com.MORPH.BackroomsLiminality): 16,393 installs, 4.2★. Released Oct 7, 2026, "found footage" and bodycam ([Play](https://play.google.com/store/apps/details?id=com.MORPH.BackroomsLiminality)).
  - Survive In Backrooms - Eerie (36K, VHS/camera) ([Play](https://play.google.com/store/apps/details?id=com.YourCompany.Surviveinbackrooms)).
  - Backrooms & Poolrooms: Horror (DidOne, com.DidOne.Backrooms): VHS and found-footage, 1,742 installs, 4.6★. Released Nov 23, 2026 ([Play](https://play.google.com/store/apps/details?id=com.DidOne.Backrooms)).
  - Backrooms: HM-7 Horror Escape (JunSoft AI, com.junsoft.backroomshm7): VHS, found-footage and camcorder, 5 installs. Released Nov 27, 2026 ([Play](https://play.google.com/store/apps/details?id=com.junsoft.backroomshm7)).
  - Retro / 90s aesthetic: Backrooms 97 - Retro Descent (78K), Retro Backrooms (85K), Liminal Backrooms: Retro (Tedi Games, 4,388 installs, released Nov 19, 2026).
- Hybrid mode: no title on Play was found that advertises *both* online co-op *and* a found-footage/VHS presentation (keyword scan of the descriptions of all ~75 Backrooms-related listings fetched).

### Inferences
- Co-op with proximity voice is table stakes for the multiplayer niche. It is crowded, with several 2026 entrants (Redour, GOODSKY, All Out, Lamp Room, LEVELS), but only Redour has broken 100K.
- A co-op + VHS/camcorder game (an "Escape the Backrooms meets Backrooms 1998" positioning on mobile) appears to be an uncontested slot on Play as of Nov 2026, based on the keyword scan. Several brand-new VHS titles appeared in November 2026 (DidOne, JunSoft), which suggests the trend is starting to arrive.

### Gaps
- Modes were classified from store descriptions only; the games were not played. Some "single-player" games may have unadvertised modes.
- The keyword scan covers the English descriptions only.

## Q3. Rankings by installs and by rating; recent fast growers

### Takeaway
By installs, the hybrids dominate. By rating, among games with at least 1K ratings, the leaders are Backrooms Company Multiplayer and Still Motion: Backrooms Lvl 94 (both 4.7), then Backrooms Descent (4.6). The fastest 2025–2026 launches are Parkour Escape: The Backrooms (about 594K in about 3 months), Backrooms Brainrot: hide&seek (about 818K in 7 months), Still Motion Lvl 94 (about 355K in about 11.5 months at 4.7★) and Backrooms Multiplayer: Liminal (about 290K in about 5 months).

### Cited Findings
- **By installs (exact Play integer, 2026-11-29):**

  | Rank | Title | Installs |
  |---|---|---|
  | 1 | Hide in The Backrooms: Horror | 68.06M |
  | 2 | Nextbots backroom Meme Hunters | 63.14M |
  | 3 | Nextbots In Backrooms: Shooter | 48.63M |
  | 4 | Backrooms Brainrot Chase Rooms | 32.89M |
  | 5 | Noclip : Backrooms Multiplayer | 22.18M |
  | 6 | Backrooms Descent | 6.94M |
  | 7 | Nextbots in Backrooms Hunter | 5.90M |
  | 8 | Nextbots Backroom: Meme Hunter | 3.59M |
  | 9 | Backrooms Company Multiplayer | 2.80M |
  | 10 | Backrooms (Esyverse) | 2.77M |
  | 11 | Backrooms Online: Coop Escape | 1.90M |
  | 12 | Infinite Backrooms Escape | 1.62M |
  | 13 | Backrooms: Lost in Level 0 | 1.32M |
  | 14 | Escape from Backrooms - Horror | 1.19M |
  | 15 | Backrooms Buff Doge Horror | 1.01M |

  Source: the Play pages in Q1.
- **By rating (only titles with at least 1K displayed ratings):**

  | Rank | Title | Rating | Ratings |
  |---|---|---|---|
  | 1 | Backrooms Company Multiplayer | 4.7 | 25.3K |
  | 1 | Still Motion: Backrooms Lvl 94 | 4.7 | 2.16K |
  | 3 | Backrooms Descent | 4.6 | 35.1K |
  | 4 | Nextbots backroom Meme Hunters | 4.4 | 272K |
  | 4 | Nextbots In Backrooms: Shooter | 4.4 | 93.7K |
  | 4 | Backrooms: Run To Survive! | 4.4 | 1.24K |
  | 7 | Backrooms Online: Coop Escape | 4.3 | 5.58K |
  | 7 | Buff Doge | 4.3 | 3.5K |
  | 9 | Backrooms Brainrot Chase Rooms | 4.2 | 41.5K |
  | 9 | Escape from Backrooms - Horror | 4.2 | 2.89K |
  | 11 | Hide in The Backrooms | 4.1 | 43.9K |
  | 12 | Lost in Level 0 | 4.0 | 3.19K |
  | 13 | Noclip | 3.8 | 49.4K |
  | 14 | Esyverse Backrooms | 3.6 | 9.83K |
  | 15 | Infinite Backrooms Escape | 3.4 | 1.88K |
  | 15 | Manja Backrooms | 3.4 | 1.02K |
  | 17 | Nextbots in Backrooms Hunter | 3.1 | 1.71K |

  Source: the Play pages in Q1.
- **Recent launches (release dated 2025-12 or later) and their install pace**, calculated as cumulative installs since release up to 2026-11-29:

  | Title | Released | Installs | Pace | Rating |
  |---|---|---|---|---|
  | Parkour Escape: The Backrooms | Aug 28, 2026 | 593,948 | ~200K/month | 3.7 |
  | Backrooms Brainrot: hide&seek | Apr 30, 2026 | 818,243 | ~117K/month | 3.9 |
  | Backrooms Multiplayer: Liminal | Jun 21, 2026 | 289,584 | ~55K/month | 3.8 |
  | Still Motion: Backrooms Lvl 94 | Dec 12, 2025 | 355,454 | ~31K/month | 4.7 |
  | Backrooms : Movie | Feb 26, 2026 | 161,344 | ~18K/month | 4.6 |
  | Backrooms: Multiplayer Horror (All Out Games) | Jun 8, 2026 | 21,168 | — | 3.6 |
  | Backrooms Liminality | Oct 7, 2026 | 16,393 | — | 4.2 |
  | BACKROOMS: Level 0 (Grizzi) | Jul 6, 2026 | 13,692 | — | — |
  | Backrooms Multiplayer : Lost | Aug 18, 2026 | 12,491 | — | 4.6 |
  | Backrooms Level 0: The Lobby | May 14, 2026 | 12,740 | — | — |

  Source: the Play pages in Q1.
- Older leaders are still being updated: Backrooms Descent (Nov 22, 2026), Backrooms Company (Nov 12, 2026) and IndieFist (Oct 19, 2026). Noclip's last update was Dec 13, 2025, and Esyverse's was Nov 1, 2025 (Play pages).

### Inferences
- The 2026 fast growers rely on hooks that work on short-form video (brainrot/Italian Brainrot memes, obby/parkour). A quality-focused indie should compare itself with Still Motion Lvl 94 and Backrooms : Movie: high rating, about 150–350K installs in under a year. Comparing against the 50M+ hybrids is not realistic.
- Several leaders have stalled updates (Noclip: about 12 months; Apache Gunner series: about 13 months), so there is room for a well-supported multiplayer competitor.

### Gaps
- Growth velocity is based only on cumulative installs and release date. No time series (AppMagic, Sensor Tower, AppBrain history) was accessible to confirm current monthly downloads.
- The TOMATO Studio titles could not be dated.

## Q4. iOS App Store and Steam context (brief)

### Takeaway
On iOS, the same studios lead: Azur/"AI Games FZ" Hide in The Backroom, Sushi Studios (Pedro Crispim) Descent and Union, and Noclip. Rating counts are far lower than on Play. On Steam, **Escape the Backrooms** is the category king (47.7K English reviews, 88% positive, 1.0 released Oct 23, 2025, now on PS5, Xbox and Switch 2, **no official mobile version found**). It is followed by Backrooms: Escape Together and Inside the Backrooms. The Backrooms 1998 (found footage) is smaller in review volume.

### Cited Findings
- **iOS (iTunes Search API, US, queried 2026-11-29)** ([API query](https://itunes.apple.com/search?term=backrooms&entity=software&country=us)):

  | iOS title | Seller | Rating | Ratings | Released | Note |
  |---|---|---|---|---|---|
  | Hide in The Backroom: Nextbots | AI Games FZ | 4.62 | 26,307 | 2023-05-17 | |
  | Backrooms Descent: Horror Game | Pedro Crispim | 4.50 | 6,646 | 2022-05-21 | |
  | Backrooms Union Multiplayer | Pedro Crispim | 4.60 | 3,501 | 2024-10-07 | iOS name of Backrooms Company, same bundle id `com.SushiStudios.BackroomsCompany` |
  | Backrooms 97 - Retro Descent | Benfont Limited | 4.46 | 3,524 | | Much stronger on iOS than on Play (186 ratings) |
  | POOLS™ | Tensori | 4.53 | 1,905 | 2025-11-06 | Liminal pool-rooms walking sim |
  | Noclip : Backrooms Multiplayer | Sibi Chakravarthy | 3.94 | 1,438 | | Last update 2025-01-31 |
  | Backrooms: Coop Explore | IndieFist SRL | 4.37 | 500 | | |
  | Backrooms: Lost in Level 0 | JEAN MICKAEL DARIE (Apache Gunner) | 3.84 | 137 | | |

  Apple does not publish download counts.
- **Steam (store pages fetched 2026-11-29; review counts are "in your language" = English):**

  | Steam title | Reviews (English) | Positive | Price | Dates | Modes |
  |---|---|---|---|---|---|
  | Escape the Backrooms ([app 1943950](https://store.steampowered.com/app/1943950/)) | 47,675 | 88% (85% of the last 30 days' 2,634) | $9.99 | 1.0 release Oct 23, 2025 | Single-player and online co-op |
  | Backrooms: Escape Together ([app 2141730](https://store.steampowered.com/app/2141730/)) | 15,620 | 89% | $9.99 | Released Oct 18, 2022 | Online co-op |
  | Inside the Backrooms ([app 1987080](https://store.steampowered.com/app/1987080/)) | 10,316 | 78% (recent 30 days: 46% of 163) | $6.99 | Released Jun 20, 2022 | Online co-op |
  | The Backrooms 1998 - Found Footage Survival Horror Game ([app 1985930](https://store.steampowered.com/app/1985930/)) | 592 | 80% | $9.99 | Released Feb 20, 2025 | Single-player, found-footage VHS presentation |
  | Backrooms: Extractions ([app 2835530](https://store.steampowered.com/app/2835530/)) | 732 | 72% | | | |

  Other Escape the Backrooms facts: Early Access began Aug 11, 2022. PS5 and Xbox Series followed on May 28, 2026, and Switch 2 on Jul 7, 2026 ([Gematsu](https://www.gematsu.com/2025/10/escape-the-backrooms-coming-to-ps5-xbox-series-in-2026), [Gematsu Switch 2](https://www.gematsu.com/2026/07/escape-the-backrooms-now-available-for-switch-2), [Gamespress](https://www.gamespress.com/Escape-the-Backrooms-available-now-on-Xbox-Series-XS-and-PS5)). A spin-off, "Escape the Backrooms Bodycam" (app 4457360, single-player), is listed as "Coming soon" ([Steam](https://store.steampowered.com/app/4457360/)). An APKPure page shows an "Escape the Backrooms" Android listing marked "Coming soon", which is unofficial and unverified ([APKPure](https://apkpure.net/escape-the-backrooms/com.escapethebackrooms)).

### Inferences
- The strongest PC formula, online co-op Backrooms at about $7–10 (Escape the Backrooms, Escape Together, Inside the Backrooms), has no official mobile port. The mobile co-op titles (Noclip, IndieFist, Sushi) are effectively filling that demand.
- The Backrooms 1998's modest Steam review count (592) suggests that found footage alone is a niche hook even on PC. Its value is as an aesthetic differentiator combined with a broader loop such as co-op.

### Gaps
- The Steam figures are English-review counts only. All-language totals and owner estimates (SteamDB/Gamalytic) were not retrieved, because the appreviews JSON endpoint returned non-JSON during this session.
- iOS download estimates are not public. Only rating counts are available as a proxy.
