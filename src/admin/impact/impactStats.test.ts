import { describe, expect, it } from 'vitest';
import { NO_DIVISION, computeImpact } from './impactStats';

const base = {
  tenureId: 't1',
  divisions: [{ id: 'd1', tenureId: 't1', name: 'Ibadah' }, { id: 'd2', tenureId: 't1', name: 'Kasih' }, { id: 'd3', tenureId: 't1', name: 'Musik' }, { id: 'd9', tenureId: 't2', name: 'Lama' }],
  forms: [{ id: 'f1', isEventConnected: true, eventId: 'e1' }, { id: 'f2', isEventConnected: false, eventId: 'e2' }],
  events: [
    { id: 'e1', tenureId: 't1', divisionId: 'd1', title: 'Natal', status: 'Completed', totalRab: 1000000 },
    { id: 'e2', divisionId: 'd2', title: 'Baksos', status: 'Upcoming', totalRab: 600000 },
    { id: 'e3', tenureId: 't2', divisionId: 'd9', title: 'Periode lain', status: 'Completed', totalRab: 999 }
  ],
  submissions: [{ formId: 'f1', status: 'Submitted', checkedInAt: 'x' }, { formId: 'f1', status: 'Accepted' }, { formId: 'f1', status: 'Ditolak', checkedInAt: 'x' }, { formId: 'f2', status: 'Submitted' }],
  eventRsvps: [{ eventId: 'e2', checkedInAt: 'x' }, { eventId: 'e2' }, { eventId: 'e3' }]
};

describe('computeImpact', () => {
  const r = computeImpact(base);
  it('keeps only events of the period (direct tenure or via division)', () => {
    expect(r.events.map((e) => e.id)).toEqual(['e1', 'e2']);
  });
  it('counts registrants without the rejected ones, RSVPs when no form is connected, and who was present', () => {
    expect(r.events.map((e) => [e.participants, e.present, e.source])).toEqual([[2, 1, 'Formulir'], [2, 1, 'RSVP']]);
  });
  it('groups by organising division; divisions without events stay listed', () => {
    expect(r.perDivision).toEqual([{ name: 'Ibadah', count: 2, events: 1 }, { name: 'Kasih', count: 2, events: 1 }, { name: 'Musik', count: 0, events: 0 }]);
  });
  it('summarises reach and budget', () => {
    expect(r.totals).toEqual({ events: 2, completed: 1, participants: 4, present: 2, divisionsActive: 2, divisionsTotal: 3, totalRab: 1600000, rabCounted: 1600000, rabPerParticipant: 400000 });
  });
  it('leaves events without participant data out of the budget per participant', () => {
    const t = computeImpact({ ...base, eventRsvps: [] }).totals;
    expect([t.totalRab, t.rabCounted, t.rabPerParticipant]).toEqual([1600000, 1000000, 500000]);
  });
  it('handles a period without events and an event without a division', () => {
    expect(computeImpact({ ...base, events: [] }).totals.rabPerParticipant).toBeNull();
    const t = computeImpact({ ...base, events: [{ id: 'e4', tenureId: 't1', title: 'X' }] });
    expect(t.perDivision.find((d) => d.name === NO_DIVISION)).toEqual({ name: NO_DIVISION, count: 0, events: 1 });
    expect(t.totals.divisionsActive).toBe(0);
  });
});
