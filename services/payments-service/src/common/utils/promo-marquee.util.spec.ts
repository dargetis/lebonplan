import {
  DEFAULT_PROMO_MARQUEE_MESSAGES,
  parsePromoMarqueeMessages,
  resolvePromoMarqueeMessages,
} from './promo-marquee.util';

describe('promo-marquee.util', () => {
  it('parses JSON arrays and newline-separated strings', () => {
    expect(parsePromoMarqueeMessages([' A ', '', 'B'])).toEqual(['A', 'B']);
    expect(parsePromoMarqueeMessages('Premier\n\nDeuxième')).toEqual(['Premier', 'Deuxième']);
  });

  it('falls back to default messages and replaces {{amount}}', () => {
    const messages = resolvePromoMarqueeMessages([], 1000);
    expect(messages[0]).toContain('1');
    expect(messages[0]).toContain('000');
    expect(messages).toHaveLength(DEFAULT_PROMO_MARQUEE_MESSAGES.length);
  });

  it('uses custom admin messages with amount placeholder', () => {
    const messages = resolvePromoMarqueeMessages(['Offre {{amount}} FCFA'], 1500);
    expect(messages[0]).toMatch(/Offre 1.500 FCFA/);
  });
});
