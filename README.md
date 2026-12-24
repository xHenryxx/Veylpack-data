# Veylpack data

Independent, free fan project. The signed data feed contains no installers, user profiles or signing secrets. The GPL-3.0-only license applies to the publisher. Third-party data and images remain subject to their own terms. Yu-Gi-Oh! and its artwork belong to the respective rights holders.

GitHub Actions checks prices and EUR/USD every twelve hours and catalog data every week. Extra scheduled checks catch missed runs. A manual workflow dispatch refreshes all domains. A failure keeps the last good stream and opens a tracking issue. Schedules are best effort and depend on GitHub Actions availability.

The latest release contains head.json. Verify its exact UTF-8 body with data.pub (Ed25519) before processing any data. Each stream lists compressed record changes with size and SHA-256. Replay only missing steps. Absent IDs need two valid snapshots before removal. Image records refer to source URLs. Cached, verified artwork and the separate Veylpack resource library stay on the client.

- [European Central Bank](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) EUR reference rates for information only. The client handles conversion.
- [Cardmarket](https://news.cardmarket.com/en/YuGiOh/adding-non-singles-and-accessories-to-the-price-guide) public product catalog and price guide averages in EUR. Only unique matches are retained.
- [YGOPRODeck](https://ygoprodeck.com/api-guide/) card database, banlist fields, artwork references and individual print values in USD. Card-wide lowest offers are excluded. No access to private marketplace APIs.
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON) data including upstream contributions from Yugipedia, Yaml Yugi and YGOPRODeck. See YGOJSON-LICENSE.txt. The desktop app validates supported distribution rules before making new items playable.

Market data is provided for informational use. No affiliation or endorsement by Konami, Cardmarket, TCGplayer or YGOPRODeck.

Regional codes require matching YGOJSON print, card, rarity and locale records. Translation fingerprints represent the launch snapshot. Only additions and changes to those translations enter the feed. Keep this baseline immutable for compatible clients.
