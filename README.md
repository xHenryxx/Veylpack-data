# Veylpack data

Independent, free fan project. The signed data feed contains no installers, user profiles or signing secrets. The GPL-3.0-only license applies to the publisher. Third-party data and images remain subject to their own terms. Yu-Gi-Oh! and its artwork belong to the respective rights holders.

See the [regional history and effect text ledger](HISTORY.md) for the optional historical stream, its sources and its release rules.

GitHub Actions checks prices and EUR/USD/JPY/KRW every twelve hours and catalog data every week. Extra scheduled checks catch missed runs. A manual workflow dispatch refreshes all domains. A failure keeps the last good stream and opens a tracking issue. Schedules are best effort and depend on GitHub Actions availability.

The latest release contains head.json. Verify its exact UTF-8 body with data.pub (Ed25519) before processing any data. Each stream lists compressed record changes with size and SHA-256. Replay only missing steps. Catalogue deletions require two valid snapshots. Pricing is a coherent snapshot across prices, units and valuation. After the completeness checks pass, removed observations yield to current estimates and incoming observations replace estimates in the same signed release. A failed attempt retains the preceding pricing snapshot. The valuation chain is periodically compacted to cap replay costs.

- [European Central Bank](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) EUR reference rates for information only. The client handles conversion.
- [TCGCSV](https://tcgcsv.com/docs) supplies daily USD market prices for category 2. The publisher checks the timestamp before refreshing the cache. Only changed groups need a product refresh. The client never queries TCGCSV. Market prices require matching code, rarity and card name. Explicit editions have separate keys. For an unspecified edition the reference is Unlimited where available, then Normal or the sole available edition. Conflicting artwork or sets require an exact label and group. Separate sealed product keys distinguish pack, box, deck and bundle. No listings, images or card descriptions are sourced from this feed.
- [Cardmarket](https://news.cardmarket.com/en/YuGiOh/adding-non-singles-and-accessories-to-the-price-guide) public product catalog and price guide averages in EUR. Only unique matches are retained.
- [YGOPRODeck](https://ygoprodeck.com/api-guide/) card database, banlist fields, artwork references and individual print references in USD. These references can supply calibrated estimates. Card-wide lowest offers are excluded. No access to private marketplace APIs.
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON) data including upstream contributions from Yugipedia, Yaml Yugi and YGOPRODeck. See YGOJSON-LICENSE.txt. The desktop app validates supported distribution rules before making new items playable.

Market data is provided for informational use. No affiliation or endorsement by Konami, Cardmarket, TCGplayer or YGOPRODeck.

Regional codes require matching YGOJSON print, card, rarity and locale records. Translation fingerprints represent the launch snapshot. Only additions and changes to those translations enter the feed. Keep this baseline immutable for compatible clients.

## Valuation stream

The optional schema 1 stream keeps the original eight streams readable by earlier clients. Keys under q and u carry source references for observed print and sealed prices. Keys under b store adjusted comparables with any original inputs. The h keys are ambiguous market medians. Keys under c and y carry card profiles and issue years. The e, i and p records cover inferred print prices, issue medians and sealed references, while m and d express digital acquisition in gems. The model record stores dated coefficients, grouped edition, display and unit comparisons and validation scores.

Every pricing refresh trains a regularized log-price model with robust residual weights. It accounts for grade, region, release age, reprint interval, comparable sets, card identity, supply and demand proxies. A separate sealed model learns from matching units. The publisher evaluates available distributions and child products before estimating the rest of the public catalogue. The client integrates its local recipe, printing choices and rarity odds. On refresh, direct matches take precedence over previous estimates. No user inventories are sent to the publisher.

A deterministic holdout of roughly one fifth of identified prints measures errors separately for each physical market. The diagnostics also test dated sealed units without their local recipes. A median error factor of 1.5 means half of predictions fall between the observation divided by 1.5 and the observation multiplied by 1.5. Sparse items can be much further off. A production sample with at least 500 held-out prints fails validation if its median error factor reaches three or its median prediction ratio leaves the open interval from 0.5 to 2. Run `node --test *.test.mjs` locally. See [sources and methods](SOURCES.md) for limitations and the manually reviewed references.
