import { describe, expect, it } from 'vitest';
import { diagnoseContrastiveError } from '@/lib/contrastive-diagnostics';

describe('Universal Contrastive L1->L2 Diagnostics', () => {
  it('diagnoses en->vi classifier omission and vi->en interference', () => {
    const enVi = diagnoseContrastiveError('en->vi', 'Tôi có hai sách.');
    expect(enVi.isClean).toBe(false);
    expect(enVi.correctedSentence).toContain('hai cuốn sách');

    const viEn = diagnoseContrastiveError('vi->en', 'She very smart.');
    expect(viEn.isClean).toBe(false);
    expect(viEn.correctedSentence).toBe('She is very smart.');
  });

  it('diagnoses zh->en, es->en, it->en, de->en, ru->en, en->es, and en->de traps', () => {
    expect(diagnoseContrastiveError('zh->en', 'I very like this.').correctedSentence).toBe(
      'I really like this.'
    );
    expect(diagnoseContrastiveError('es->en', 'Is raining today.').correctedSentence).toBe(
      'It is raining today.'
    );
    expect(diagnoseContrastiveError('es->en', 'I have 25 years.').correctedSentence).toBe(
      'I am 25 years old.'
    );
    expect(diagnoseContrastiveError('it->en', 'I am agree.').correctedSentence).toBe('I agree.');
    expect(diagnoseContrastiveError('de->en', 'Today work I here.').correctedSentence).toBe(
      'Today I work here.'
    );
    expect(diagnoseContrastiveError('ru->en', 'I in office.').correctedSentence).toBe(
      'I am at the office.'
    );
    expect(diagnoseContrastiveError('en->es', 'Yo soy en Madrid.').correctedSentence).toBe(
      'Yo estoy en Madrid.'
    );
    expect(diagnoseContrastiveError('en->de', 'Morgen ich kaufe Kaffee.').correctedSentence).toBe(
      'Morgen kaufe ich Kaffee.'
    );
  });
});
