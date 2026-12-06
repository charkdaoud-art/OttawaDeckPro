#!/usr/bin/env python3
"""Synthetic City-format permit workbooks for the Property Insights tests. Every address is invented (streets end in TEST...).
Run: python3 -I tests/property-insights/make_fixture.py  -> tests/property-insights/raw/*.xlsx, then ingest.py builds fixture.json.gz"""
import os, pandas as pd
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
os.makedirs(D, exist_ok=True)
H = ['ST #', 'ROAD', 'PC', 'WARD', 'PLAN', 'LOT', 'CONTRACTOR', 'BLG TYPE', 'MUNICIPALITY', 'DESCRIPTION', 'D.U.', 'VALUE', 'FT2', 'PERMIT#', 'APPL. TYPE', 'ISSUED DATE']
def r(no, road, desc, date, permit, blg='Single', app='Construction', pc='K2S1A1', muni='Goulbourn'):
    return [no, road, pc, 'Ward 6', '', '', 'TEST CONTRACTOR NAME', blg, muni, desc, 0, 12345, 100, permit, app, date]
A = [
    r('10  ', 'TESTDECK CRES', 'Construct a deck (rear yard)', '2012-06-01 10:00:00', '1200001'),
    r('20  ', 'TESTMULTI AVE', 'Construct a deck (rear yard)', '2012-07-01 10:00:00', '1200002'),
    r('30  ', 'TESTADDITION ST', 'Construct a 1 storey addition and a deck at the rear of a 2 storey detached dwelling', '2013-05-01 10:00:00', '1300003'),
    r('40  ', 'TESTPOOL DR', 'Install an enclosure for an inground pool (rear yard)', '2013-06-01 10:00:00', '1300004', app='Pool Enclosure'),
    r('50  ', 'TESTRENO WAY', 'Construct a 2 storey detached dwelling with attached garage', '2012-03-01 10:00:00', '1200005'),
    r('60  ', 'TESTLOOP CIRC', 'Construct a covered deck (rear yard)', '2013-08-01 10:00:00', '1300006'),
    r('70  -1', 'TESTROW PRIV', 'Remove and replace a deck (rear yard)', '2013-09-01 10:00:00', '1300007', blg='Rowhouse'),
    r('70  -2', 'TESTROW PRIV', 'Construct a deck (rear yard)', '2013-09-02 10:00:00', '1300008', blg='Rowhouse'),
    r('80  ', 'TESTDUP ST', 'Construct a deck (rear yard)', '2013-10-01 10:00:00', '1300009'),
    r('90  ', 'TESTREBUILD AVE', 'Construct a deck (rear yard)', '2012-04-01 10:00:00', '1200010'),
    r('100  ', 'TESTNODATE ST', 'Construct a deck (rear yard)', '', '1300011'),
    r('110  ', 'TESTBALC LANE', 'Exterior alterations to replace the balcony/deck at the rear of a 2 storey detached dwelling', '2013-11-01 10:00:00', '1300012'),
    r('120  ', 'TESTTWIN ST', 'Construct a deck (rear yard)', '2012-05-01 10:00:00', '1200013'),
    r('120  ', 'TESTTWIN AVE', 'Construct a gazebo (rear yard)', '2012-05-02 10:00:00', '1200014'),
    r('130  ', 'TESTOFFICE RD', 'Interior alterations on the 2nd floor of a 3 storey office building', '2012-05-03 10:00:00', '1200015', blg='Office'),
    r('140  ', 'TESTPLUMB ST', 'PLUMBING ONLY - Install a backwater valve', '2012-05-04 10:00:00', '1200016'),
]
B = [
    r('20  ', 'TESTMULTI AVE', 'Remove and replace a deck (rear yard)', '2019-06-01 10:00:00', '1900001'),
    r('20  ', 'TESTMULTI AVE', 'Construct an addition to a deck (rear yard)', '2022-06-01 10:00:00', '2200001'),
    r('50  ', 'TESTRENO WAY', 'Finish the basement in a 2 storey detached dwelling', '2016-03-01 10:00:00', '1600005'),
    r('50  ', 'TESTRENO WAY', 'Construct a detached garage (rear yard)', '2018-03-01 10:00:00', '1800005', blg='Detached Garage/Shed'),
    r('50  ', 'TESTRENO WAY', 'Exterior alterations to replace windows and siding on a 2 storey detached dwelling', '2021-03-01 10:00:00', '2100005'),
    r('80  ', 'TESTDUP ST', 'Construct a deck (rear yard)', '2013-10-01 10:00:00', '1300009'),  # same permit again in another file
    r('90  ', 'TESTREBUILD AVE', 'Demolish a 1 storey detached dwelling', '2016-04-01 10:00:00', '1600010', blg='Demolition', app='Demolition'),
    r('90  ', 'TESTREBUILD AVE', 'Construct a 2 storey detached dwelling', '2017-04-01 10:00:00', '1700010'),
]
def write(name, rows, header_row=0):
    df = pd.DataFrame(rows, columns=H)
    with pd.ExcelWriter(os.path.join(D, name)) as w:
        df.to_excel(w, sheet_name='Permits', index=False, startrow=header_row)
        pd.DataFrame([['Summary sheet', 'not permits']]).to_excel(w, sheet_name='Jan Summary', index=False, header=False)
write('test-permits-2012-2013.xlsx', A)
write('test-permits-2016-2022.xlsx', B, header_row=5)  # header lower down, like the 2017 and 2018 City files
print('fixture workbooks in', D)

# Quebec: a tiny synthetic Gatineau/Cantley workbook in the owner's .numbers layout (needs numbers-parser)
try:
    from numbers_parser import Document
    doc = Document()
    QH = ['Address', 'Municipality', 'Sector', 'Year issued', 'Month issued', 'Category', 'Work type (English)', 'Work type (French, as published)', 'Declared permit value (CAD)', 'Value range', 'Latest deck permit year', 'Deck age (years)', 'Source file']
    QR = [
        ['12 Rue de la Testerie', 'Gatineau', 'Aylmer', 2008, 6, 'deck', 'Deck / terrace', 'Construction neuve Terrasse Attenant bât. princ', 9000, '', 2008, 18, 'test'],
        ['12 Rue de la Testerie', 'Gatineau', 'Aylmer', 2014, 5, 'pool', 'Above-ground pool or hot tub', 'Construction neuve Piscine HT desservie Ronde', 3000, '', 2008, 18, 'test'],
        ['12 Rue de la Testerie', 'Gatineau', 'Hull', 2010, 3, 'renovation', 'Basement finishing', 'Rénovation Aménagement Sous-sol', 5000, '', None, None, 'test'],
        ['29..31 Rue Testduplex', 'Gatineau', 'Hull', 2012, 7, 'deck', 'Porch / balcony / deck', 'Construction neuve Balcon/galerie/perro', 4000, '', 2012, 14, 'test'],
        ['8 Boulevard Testé', 'Gatineau', 'Gatineau', 2011, 4, 'other', 'Other', "Abattage d'arbres Hors boisé", 0, '', None, None, 'test'],
    ]
    t = doc.sheets[0].tables[0]; doc.sheets[0].name = 'Summary'; t.write(0, 0, 'Summary')
    def sheet(name, header, rows):
        doc.add_sheet(name)
        tb = doc.sheets[name].tables[0]
        for j, h in enumerate(header): tb.write(0, j, h)
        for i, r in enumerate(rows, 1):
            for j, v in enumerate(r):
                if v is not None: tb.write(i, j, v)
    sheet('Gatineau', QH, QR)
    sheet('Aylmer', QH, QR[:2])
    sheet('Cantley', [h for h in QH if h != 'Sector'], [['5 Montée Test-Amour', 'Cantley', 2026, 2, 'deck', 'Deck / terrace / porch / balcony', 'Galerie/ Terrasse/ Perron/ Balcon/ Escalier/Tonnelle', 8000, '', 2026, 0, 'test']])
    doc.save(os.path.join(D, 'test_gatineau_cantley.numbers'))
    print('quebec fixture written')
except ImportError:
    print('numbers-parser not installed: Quebec fixture skipped')
