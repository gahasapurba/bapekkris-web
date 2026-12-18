import { describe, expect, it } from 'vitest';
import { byDivision, distribution, npsVerdict, groupOf, isSurveyOpen, summarize } from './nps';

describe('NPS', () => {
  it('groups scores the standard way (0-6 / 7-8 / 9-10)', () => {
    expect([0, 6, 7, 8, 9, 10].map(groupOf)).toEqual(['detractor', 'detractor', 'passive', 'passive', 'promoter', 'promoter']);
  });

  it('computes NPS = %promoters - %detractors, rounded, and the average', () => {
    expect(summarize([10, 9, 9, 8, 7, 3, 0])).toEqual({ total: 7, promoters: 3, passives: 2, detractors: 2, nps: 14, average: 6.6 });
    expect(summarize([10, 10])).toMatchObject({ nps: 100 });
    expect(summarize([2, 5])).toMatchObject({ nps: -100 });
    expect(summarize([])).toEqual({ total: 0, promoters: 0, passives: 0, detractors: 0, nps: null, average: null });
  });

  it('counts each score 0..10', () => {
    expect(distribution([0, 10, 10, 7])).toEqual([1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2]);
  });

  it('describes the value in words', () => {
    expect([null, -5, 0, 20, 50].map(npsVerdict)).toEqual(['Belum ada jawaban', 'Perlu perhatian', 'Cukup', 'Baik', 'Sangat baik']);
  });

  it('hides divisions with fewer than 5 answers and keeps unassigned answers together', () => {
    const rows = byDivision([
      ...Array.from({ length: 5 }, () => ({ score: 10, divisionId: 'div-a' })),
      { score: 3, divisionId: 'div-b' },
      { score: 9, divisionId: null }, { score: 8, divisionId: null }
    ]);
    expect(rows.map((r) => [r.divisionId, r.summary.total, r.hidden])).toEqual([['div-a', 5, false], [null, 2, true], ['div-b', 1, true]]);
    expect(rows[0].summary.nps).toBe(100);
  });

  it('treats a survey as open only before its closing time', () => {
    const now = Date.parse('2026-12-03T00:00:00Z');
    expect(isSurveyOpen({ isOpen: true, closesAt: null }, now)).toBe(true);
    expect(isSurveyOpen({ isOpen: true, closesAt: '2026-12-02T23:59:00Z' }, now)).toBe(false);
    expect(isSurveyOpen({ isOpen: false, closesAt: '2027-01-01T00:00:00Z' }, now)).toBe(false);
  });
});
