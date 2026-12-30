import { describe, expect, it } from 'vitest'
import { compareWording } from '../../src/domain/wordDiff'

const TEMURAH = 'דתניא המפקיר כרמו והשכים לשחר ובצרו חייב בפרט ועוללות בשכחה ובפאה ופטור מן המעשר'

const BAVA_KAMMA = 'כדתניא המפקיר את כרמו והשכים בבקר ובצרו חייב בפרט ובעוללות ובשכחה ובפאה ופטור מן המעשר'

describe('comparing the wording of two passages', () => {
  it('marks exactly the words that differ in the pair from the request', () => {
    const { here, there } = compareWording(TEMURAH, BAVA_KAMMA)

    expect(here).toEqual([
      { kind: 'different', text: 'דתניא' },
      { kind: 'shared', text: 'המפקיר כרמו והשכים' },
      { kind: 'different', text: 'לשחר' },
      { kind: 'shared', text: 'ובצרו חייב בפרט' },
      { kind: 'different', text: 'ועוללות בשכחה' },
      { kind: 'shared', text: 'ובפאה ופטור מן המעשר' },
    ])
    expect(there).toEqual([
      { kind: 'different', text: 'כדתניא' },
      { kind: 'shared', text: 'המפקיר' },
      { kind: 'different', text: 'את' },
      { kind: 'shared', text: 'כרמו והשכים' },
      { kind: 'different', text: 'בבקר' },
      { kind: 'shared', text: 'ובצרו חייב בפרט' },
      { kind: 'different', text: 'ובעוללות ובשכחה' },
      { kind: 'shared', text: 'ובפאה ופטור מן המעשר' },
    ])
  })

  it('ignores punctuation, brackets and abbreviation marks, and keeps them in the text', () => {
    const { here, there } = compareWording('אמר ר׳ יוחנן: [הלכה]', 'אמר ר יוחנן הלכה')

    expect(here).toEqual([{ kind: 'shared', text: 'אמר ר׳ יוחנן: [הלכה]' }])
    expect(there).toEqual([{ kind: 'shared', text: 'אמר ר יוחנן הלכה' }])
  })

  it('keeps a bracket that stands alone with the word beside it, and never marks it', () => {
    const { here, there, closeness } = compareWording('( אמר רבי ] יוחנן', 'אמר רבי יוחנן')

    expect(here).toEqual([{ kind: 'shared', text: '( אמר רבי ] יוחנן' }])
    expect(there).toEqual([{ kind: 'shared', text: 'אמר רבי יוחנן' }])
    expect(closeness).toBe('identical')
  })

  it('leaves a stretch of more than 3 words that only one passage has unhighlighted, as its own text', () => {
    const { here, there } = compareWording('תנו רבנן שלשה דברים צריך אדם', 'תנו רבנן צריך אדם לומר בתוך ביתו ערב')

    expect(here).toEqual([
      { kind: 'shared', text: 'תנו רבנן' },
      { kind: 'different', text: 'שלשה דברים' },
      { kind: 'shared', text: 'צריך אדם' },
    ])
    expect(there).toEqual([
      { kind: 'shared', text: 'תנו רבנן צריך אדם' },
      { kind: 'own', text: 'לומר בתוך ביתו ערב' },
    ])
  })

  it('takes a lone shared word between two long stretches as part of them', () => {
    const { here } = compareWording('אחד שנים שלשה ארבעה אמר חמשה ששה שבעה שמונה תנו רבנן', 'אמר תנו רבנן')

    expect(here).toEqual([
      { kind: 'own', text: 'אחד שנים שלשה ארבעה אמר חמשה ששה שבעה שמונה' },
      { kind: 'shared', text: 'תנו רבנן' },
    ])
  })

  it('keeps a lone shared word that has a short difference beside it', () => {
    const { here } = compareWording('אחד שנים שלשה ארבעה אמר חמשה תנו רבנן', 'אמר תנו רבנן')

    expect(here).toEqual([
      { kind: 'own', text: 'אחד שנים שלשה ארבעה' },
      { kind: 'shared', text: 'אמר' },
      { kind: 'different', text: 'חמשה' },
      { kind: 'shared', text: 'תנו רבנן' },
    ])
  })
})

describe('how close two passages are', () => {
  it('is identical when only punctuation differs', () => {
    expect(compareWording('אמר ר׳ יוחנן: הלכה', 'אמר ר יוחנן הלכה').closeness).toBe('identical')
  })

  it('is mostly different under 3 shared words in 10 of the shorter passage', () => {
    const ten = 'אמר רבי אחד שנים שלשה ארבעה חמשה ששה שבעה שמונה'

    expect(compareWording(ten, 'אמר רבי טבל חלה תרומה מעשר ביכורים ערלה כלאים שביעית פאה').closeness).toBe(
      'mostlyDifferent',
    )
    expect(compareWording(ten, 'אמר רבי אחד טבל חלה תרומה מעשר ביכורים ערלה כלאים שביעית').closeness).toBe('close')
  })
})
