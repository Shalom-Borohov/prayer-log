import { describe, expect, it } from 'vitest'
import { hasParallels } from '../../src/data/parallels/loadParallels'
import { amudGroups, amudLabel, type TractateParallels } from '../../src/domain/parallels'
import { gemara, mishna } from '../helpers/learning'

const TEMURAH: TractateParallels = {
  segments: {
    '5b:9': 'סוף עמוד קודם',
    '6a:1': 'תחילת עמוד',
    '6a:13': 'דתניא המפקיר כרמו והשכים לשחר',
    '6b:2': 'אמר רבא',
    '7a:1': 'דף אחר',
  },
  links: [
    { here: ['5b:9', '6a:1'], there: { tractate: 'chullin', segments: ['2a:1'] } },
    { here: ['6a:13'], there: { tractate: 'bavaKamma', segments: ['28a:29'] } },
    { here: ['6a:13'], there: { tractate: 'chullin', segments: ['2a:1', '2a:2'] } },
    { here: ['6b:2'], there: { tractate: 'bavaKamma', segments: ['28a:29'] } },
    { here: ['6b:2'], there: { tractate: 'yoma', segments: ['63b:2'] }, isFound: true },
    { here: ['7a:1'], there: { tractate: 'bavaKamma', segments: ['28a:29'] } },
  ],
}

const PARTNERS = {
  bavaKamma: { segments: { '28a:29': 'כדתניא המפקיר את כרמו' }, links: [] },
  chullin: { segments: { '2a:1': 'הכל שוחטין', '2a:2': 'ושחיטתן כשרה' }, links: [] },
  yoma: { segments: { '63b:2': 'אמר ליה רבא' }, links: [] },
}

const DAF_VAV = gemara('temurah', 6)

describe('which entries offer parallels', () => {
  it('offers them for a גמרא daf that has some', () => {
    expect(hasParallels(gemara('temurah', 6))).toBe(true)
  })

  it.each([
    ['משנה', mishna('temurah', 1)],
    ['a tractate with no Bavli text', gemara('shekalim', 5)],
    ['a קינים page that is only משנה', gemara('kinnim', 23)],
    ['a daf past the end of its tractate', gemara('temurah', 90)],
  ])('offers none for %s', (_, entry) => {
    expect(hasParallels(entry)).toBe(false)
  })
})

describe('naming an עמוד', () => {
  it('writes the daf in letters and the side', () => {
    expect(amudLabel('bavaKamma', '28a')).toBe('בבא קמא כח ע״א')
    expect(amudLabel('tamid', '25b')).toBe('תמיד כה ע״ב')
  })
})

describe('the parallels of a daf', () => {
  it('groups them by עמוד, and by passage under its opening words', () => {
    const groups = amudGroups(DAF_VAV, TEMURAH, PARTNERS)

    expect(groups.map(({ label }) => label)).toEqual(['תמורה ו ע״א', 'תמורה ו ע״ב'])
    expect(groups[0].passages.map(({ opening, pairs }) => [opening, pairs.length])).toEqual([
      ['סוף עמוד קודם תחילת…', 1],
      ['דתניא המפקיר כרמו והשכים…', 2],
    ])
    expect(groups[1].passages.map(({ opening }) => opening)).toEqual(['אמר רבא'])
  })

  it('gives each side its reference and its whole text', () => {
    const [{ passages }] = amudGroups(DAF_VAV, TEMURAH, PARTNERS)

    expect(passages[1].pairs[1]).toEqual({
      here: { reference: 'תמורה ו ע״א', text: 'דתניא המפקיר כרמו והשכים לשחר' },
      there: { reference: 'חולין ב ע״א', text: 'הכל שוחטין ושחיטתן כשרה' },
      isFound: false,
    })
  })

  it('says which pairs our own search found', () => {
    const [, onAmudBet] = amudGroups(DAF_VAV, TEMURAH, PARTNERS)

    expect(onAmudBet.passages[0].pairs.map(({ there, isFound }) => [there.reference, isFound])).toEqual([
      ['בבא קמא כח ע״א', false],
      ['יומא סג ע״ב', true],
    ])
  })

  it('names both עמודים of a passage that crosses pages, and lists it on both dapim', () => {
    const [onVav] = amudGroups(DAF_VAV, TEMURAH, PARTNERS)
    const onHe = amudGroups(gemara('temurah', 5),TEMURAH, PARTNERS)

    expect(onVav.passages[0].pairs[0].here.reference).toBe('תמורה ה ע״ב – ו ע״א')
    expect(onHe.map(({ label }) => label)).toEqual(['תמורה ה ע״ב'])
  })

  it('leaves out parallels in a tractate that did not load', () => {
    const groups = amudGroups(DAF_VAV, TEMURAH, { chullin: PARTNERS.chullin })

    expect(groups.map(({ label }) => label)).toEqual(['תמורה ו ע״א'])
    expect(groups[0].passages.flatMap(({ pairs }) => pairs)).toHaveLength(2)
  })
})
