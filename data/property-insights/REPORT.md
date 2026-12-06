# Property Insights: data processing summary

Rebuilt Dec 6, 2026 by `tools/property-insights/ingest.py` after adding the full City of Ottawa files for 2014, 2015, 2024, 2025 and January to October 2026. Re-run it any time a file is added to `data/property-insights/raw/` (local only, not in git). Full numbers: `manifest.json`. Aggregate research counts: `aggregates.json`.

## Files processed

| File | Used as | Rows |
|---|---|---|
| 2011PermitsJuly-December.xlsx | City of Ottawa, Jul to Dec 2011 | 5,920 |
| 2012permits.xlsx, Permits2013.xlsx | City of Ottawa, 2012, 2013 | 10,170 / 10,406 |
| ottawa_permits_2014_2015_2024_2026_combined.xlsx | City of Ottawa, full 2014, 2015, 2024, 2025, Jan to Oct 2026 (sheet "Permits"; README sheet skipped) | 45,590 permit rows = 51,160 address rows after splitting multi-address permits |
| jan-dec.xlsx, jan-dec17.xlsx, jan-dec18.xlsx | City of Ottawa, 2016, 2017, 2018 | 10,279 / 10,844 / 11,006 |
| permits-2019.xlsx, permits-2020.xls, permits_2021_EN.xls | City of Ottawa, 2019, 2020, 2021 | 11,898 / 12,549 / 14,077 |
| Permits2022EN.xls, Permits2023EN.xlsx | City of Ottawa, 2022, 2023 | 11,828 / 8,818 |
| odp_permits_gatineau_cantley.numbers | Quebec: Gatineau 2006 to 2016 + selected months 2019 to 2022 and 2025; Cantley selected months of 2026 | 53,773 (+16,340 Aylmer rows not read: duplicate of the Gatineau sheet) |
| ODP_aging_decks_2597_homes.xlsx, ODP_Ottawa_direct_mail_address_list.xlsx | Supplements, now fully superseded (see below) | 2,597 / 2,407 |

From September 2024 the City publishes one combined "Street Address" field instead of number and street, sometimes listing several addresses in one cell, with builder ids ("Unit/Lot 52 - Block 3 - 903 GOSLING POND CRES"), unit suffixes ("#3") and bilingual directions ("OUEST/WEST"). The ingest splits each listed address into its own row, drops the builder Unit/Lot and Block ids, keeps "#" units, and converts the metric floor area used from that date.

## Supplements replaced

The two owner lists now only fill months that no full City file covers (a month is covered when the City files hold 100+ residential rows for it). Every one of their 5,004 rows falls in a covered month, so none are used. All 5,004 have a City record at the same address in the same month. The full files also add what the lists filtered out: for example 430 deck permits in 2014 (the aging list had 334) and every permit type for 2024 to 2026.

## Results

| Measure | Count |
|---|---|
| Rows read (Ottawa files, after address splitting) | 173,946 |
| Quebec rows read | 53,773 |
| Excluded: non-residential (office, retail, institutional, apartment buildings...) | 34,330 |
| Excluded: plumbing-only permits | 5,475 |
| Excluded: temporary, sign or cancelled | 47 |
| Excluded: unusable address or no description | 191 |
| Excluded (Quebec): tree cutting, wells | 805 |
| Supplement rows superseded by full City files | 5,004 |
| **Duplicates removed** | **22,644** (749 repeated permit numbers at the same address, mostly permits listed again in a later monthly sheet; 307 identical rows; 216 same address, day and project across files; 28 revisions of a listed permit; 16,340 duplicate Aylmer sheet rows; plus the 5,004 superseded supplement rows) |
| **Residential permit records kept** | **181,833** (127,765 Ottawa, 54,068 Gatineau/Cantley) |
| **Unique properties** | **144,960** (109,283 Ottawa, 35,677 Gatineau/Cantley) |
| Deck-related permits | 9,082 |
| Pool and hot tub permits | 20,093 |
| Addition permits | 6,884 |
| Other categories | new home 81,488 · garage 24,239 · interior 20,847 · exterior 11,870 · accessory building 10,801 · basement 9,360 · secondary unit 5,438 · structural 4,429 · porch 4,240 · balcony 3,489 · sunroom 1,615 · fireplace 1,466 · covered structure 1,097 · repair after damage 902 · gazebo 329 · pool house 178 · pergola 89 · cabana 46 · outdoor kitchen 6 |
| Ambiguous records for review | 807 (`processed/review_ambiguous.csv`) + 1,693 "other" with low confidence |
| Earliest / latest permit | January 2006 (Gatineau) / October 30, 2026 (Ottawa) |

Ottawa deck permits by year: 2011 (Jul to Dec) 242 · 2012 435 · 2013 648 · 2014 430 · 2015 437 · 2016 460 · 2017 503 · 2018 380 · 2019 352 · 2020 420 · 2021 522 · 2022 433 · 2023 354 · 2024 415 · 2025 381 · 2026 (Jan to Oct) 388.

Address round-trip check on 3,000 random properties: 99.6% found by typing the address back in.

## Coverage and limitations

- **Ottawa:** complete City files from July 2011 to October 2026. **January to June 2011 is not published by the City** and stays a gap. November and December 2026 are not published yet. Nothing before July 2011.
- **Gatineau:** 2017, 2018, most of 2019 to 2022, 2023, 2024 and most of 2025 and 2026 are missing. Dates are month only.
- **Cantley:** 5 months of 2026 only (100 rows).
- The City lists cancelled and revised permits. Cancellations are excluded; revisions of a permit already listed for the same address are merged.
- Quebec "Balcon/galerie/perron" permits are shown as porch or balcony, not as decks.
- Multi-address permits (Gatineau "29..31 Rue X", Ottawa combined address cells) are split to each civic number.
- Ottawa descriptions are free text: categories come from keyword rules. Medium confidence is shown on screen as "description may be ambiguous".
- A permit is not proof the work was built. Low ground-level decks often need no permit.

## Privacy

The combined extract keeps every published City field, including contractor names and values. None of that is kept: no contractor, applicant or owner names, plan and lot numbers, values or builder lot ids in any output. The customer database (`server/data/property-insights.json.gz`) also has no permit numbers and no raw descriptions. Raw files and the internal CSV stay local (gitignored).
