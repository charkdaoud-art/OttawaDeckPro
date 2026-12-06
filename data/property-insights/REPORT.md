# Property Insights: data processing summary

Built Dec 6, 2026 by `tools/property-insights/ingest.py`. Re-run it any time a new file is added to `data/property-insights/raw/` (local only, not in git). Full numbers: `manifest.json`. Aggregate research counts: `aggregates.json`.

## Files processed

| File | Used as | Rows |
|---|---|---|
| 2011PermitsJuly-December.xlsx | City of Ottawa, Jul to Dec 2011 | 5,920 |
| 2012permits.xlsx, Permits2013.xlsx | City of Ottawa, 2012, 2013 | 10,170 / 10,406 |
| jan-dec.xlsx, jan-dec17.xlsx, jan-dec18.xlsx | City of Ottawa, 2016, 2017, 2018 | 10,279 / 10,844 / 11,006 |
| permits-2019.xlsx, permits-2020.xls, permits_2021_EN.xls | City of Ottawa, 2019, 2020, 2021 | 11,898 / 12,549 / 14,077 |
| Permits2022EN.xls, Permits2023EN.xlsx | City of Ottawa, 2022, 2023 | 11,828 / 8,818 |
| ODP_aging_decks_2597_homes.xlsx | Supplement: adds 2014 and 2015 deck permits (the rest repeat City rows and were removed) | 2,597 |
| ODP_Ottawa_direct_mail_address_list.xlsx, sheet "Permits (filtered)" | Supplement: Dec 2023 to Oct 2026, pre-filtered types | 2,407 |
| odp_permits_gatineau_cantley.numbers | Quebec: Gatineau 2006 to 2016 + selected months 2019 to 2022 and 2025; Cantley selected months of 2026 | 53,773 (+16,340 Aylmer rows not read: duplicate of the Gatineau sheet) |
| ODP_aging_decks_2597_homes.numbers | Same content as the .xlsx: not read twice | |

Every monthly "Summary" worksheet and empty sheet was detected and skipped (header detection, not sheet names).

## Results

| Measure | Count |
|---|---|
| Raw permit rows read (Ottawa files + supplements) | 122,786 |
| Quebec rows read | 53,773 |
| Excluded: non-residential (office, retail, institutional, apartment buildings...) | 22,871 |
| Excluded: plumbing-only permits | 2,860 |
| Excluded: temporary, sign or cancelled | 9 |
| Excluded: unusable address | 5 |
| Excluded (Quebec): tree cutting, wells | 805 |
| **Duplicates removed** | **18,725** (2,172 identical rows, 178 same address + day + project across files, 33 repeated permit numbers, 2 revisions of a listed permit, 16,340 duplicate Aylmer sheet rows) |
| **Residential permit records kept** | **148,890** (94,822 Ottawa, 54,068 Gatineau/Cantley) |
| **Unique properties** | **118,488** (82,811 Ottawa, 35,677 Gatineau/Cantley) |
| Deck-related permits | 8,690 |
| Pool and hot tub permits | 17,832 |
| Addition permits | 5,811 |
| Other categories | new home 63,241 · garage 20,505 · interior 15,832 · accessory building 10,283 · exterior 9,991 · basement 6,295 · porch 3,834 · secondary unit 3,506 · structural 3,333 · balcony 3,199 · sunroom 1,460 · fireplace 1,131 · covered structure 823 · repair after damage 700 · gazebo 259 · pool house 145 · pergola 76 · cabana 42 · outdoor kitchen 5 |
| Ambiguous records for review | 285 Ottawa (`processed/review_ambiguous.csv`) + 1,465 "other" with low confidence |
| Earliest / latest permit | January 2006 (Gatineau) / October 30, 2026 (Ottawa) |

Deck recall check: every one of the 1,928 aging-list deck permits from 2011 to 2018 that falls in a City year we have was classified as a deck permit (100%). Address round-trip check on 3,000 random properties: 99.2% found by typing the address back in.

## Coverage gaps and limitations

- **Ottawa missing:** Jan to Jun 2011; full 2014 and 2015 (deck permits only, from your aging list); 2024 to Oct 2026 only the types in your direct-mail filter (decks all values; additions, renovations, porches and new homes above value thresholds; detached and semi-detached only). Nov and Dec 2026 not yet published. Nothing before July 2011.
- **Gatineau missing:** 2017, 2018, most of 2019 to 2022, 2023, 2024, most of 2025 and 2026. Dates are month only.
- **Cantley:** 5 months of 2026 only (100 rows).
- Quebec "Balcon/galerie/perron" permits are shown as porch or balcony, not as decks (your workbook counted them as decks, so its deck totals are higher).
- Gatineau multi-address permits ("29..31 Rue X") were expanded to each civic number.
- Ottawa descriptions are free text: categories come from keyword rules. Medium confidence is shown on screen as "description may be ambiguous".
- A permit is not proof the work was built. Low ground-level decks often need no permit.
- Collisions: 6 Ottawa addresses appear under two former municipalities (same property on a boundary). Same street name in two Gatineau sectors asks the visitor for the sector.

## Privacy

Not kept anywhere (internal or customer database): contractor, applicant or owner names, plan and lot numbers, declared values, square footage. The customer database (`server/data/property-insights.json.gz`) also has no permit numbers and no raw descriptions: only sanitized summaries built from the categories. Raw files and the internal CSV stay local (gitignored).
