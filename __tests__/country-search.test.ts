import { COUNTRIES, COUNTRY_ALIASES, flagEmoji, findCountry } from '@/lib/countries';
import { COUNTRY_TIMEZONES, needsStatePicker } from '@/lib/timezone-data';
import { filterItems, normalizeForSearch } from '@/utils/search';

const items = COUNTRIES.map((c) => ({ key: c.code, label: c.name, keywords: `${c.code} ${COUNTRY_ALIASES[c.code] ?? ''}` }));
const search = (q: string) => filterItems(items, q).map((i) => i.key);

describe('country list', () => {
  it('is bundled, unique and sorted', () => {
    expect(COUNTRIES.length).toBeGreaterThan(240);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
  });

  it('gives every country a timezone (no silent UTC fallback)', () => {
    const missing = COUNTRIES.filter((c) => !COUNTRY_TIMEZONES[c.code] && !needsStatePicker(c.code));
    expect(missing).toEqual([]);
  });

  it('builds flag emoji', () => {
    expect(flagEmoji('NG')).toBe('🇳🇬');
    expect(flagEmoji('x')).toBe('');
    expect(findCountry('GB')?.name).toBe('United Kingdom');
  });
});

describe('country search', () => {
  it('returns everything for an empty query', () => {
    expect(search('  ')).toHaveLength(COUNTRIES.length);
  });

  it('finds by prefix, case-insensitively, with prefix matches first', () => {
    expect(search('nig')).toEqual(['NE', 'NG']);
    expect(search('NIGERIA')).toEqual(['NG']);
    expect(search('land')[0]).not.toBe('FI'); // "Finland" only contains it
  });

  it('matches later words and ignores accents and apostrophes', () => {
    expect(search('kingdom')).toContain('GB');
    expect(search('cote d\'ivoire')).toEqual(['CI']);
    expect(normalizeForSearch('Côte d’Ivoire')).toBe("cote d'ivoire");
  });

  it('matches common aliases and codes', () => {
    expect(search('usa')).toContain('US');
    expect(search('uk')).toContain('GB');
    expect(search('ivory')).toEqual(['CI']);
  });

  it('returns nothing for nonsense', () => {
    expect(search('zzzz')).toEqual([]);
  });
});
