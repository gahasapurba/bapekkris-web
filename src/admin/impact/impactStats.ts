/**
 * Program impact numbers for the admin "Dampak program" tab: participation per event and per organising
 * division, and budget per participant. Participants of an event = registrants of the form connected to it,
 * or its RSVPs when no form is connected (the same source the event statistics page uses). Rejected
 * registrations do not count.
 */
import { isRejected } from '../../components/registration-stats/drawPool';

type R = Record<string, any>;

export const NO_DIVISION = 'Tanpa divisi';

export interface ImpactInput { events: R[]; forms: R[]; submissions: R[]; eventRsvps: R[]; divisions: R[]; tenureId: string }
export interface EventImpact { id: string; title: string; startDate: string; endDate: string; status: string; division: string; participants: number; present: number; rab: number; rabPerParticipant: number | null; source: 'Formulir' | 'RSVP' | '—' }
export interface Impact {
  events: EventImpact[];
  perDivision: { name: string; count: number; events: number }[];
  totals: { events: number; completed: number; participants: number; present: number; divisionsActive: number; divisionsTotal: number; totalRab: number; rabCounted: number; rabPerParticipant: number | null };
}

export function computeImpact({ events, forms, submissions, eventRsvps, divisions, tenureId }: ImpactInput): Impact {
  const inTenure = events.filter((e) => e.tenureId === tenureId || (!e.tenureId && divisions.find((d) => d.id === e.divisionId)?.tenureId === tenureId));
  const tenureDivisions = divisions.filter((d) => d.tenureId === tenureId);

  const rows: EventImpact[] = inTenure.map((e) => {
    const form = forms.find((f) => f.isEventConnected && String(f.eventId) === String(e.id));
    const people = form ? submissions.filter((s) => s.formId === form.id && !isRejected(s.status)) : eventRsvps.filter((r) => r.eventId === e.id);
    const rab = Number(e.totalRab || 0) || 0;
    return {
      id: e.id, title: e.title, startDate: e.startDate || '', endDate: e.endDate || '', status: e.status || '',
      division: divisions.find((d) => d.id === e.divisionId)?.name || NO_DIVISION,
      participants: people.length, present: people.filter((p) => p.checkedInAt).length,
      rab, rabPerParticipant: people.length ? Math.round(rab / people.length) : null,
      source: form ? 'Formulir' : people.length ? 'RSVP' : '—'
    };
  });

  const names = [...new Set([...tenureDivisions.map((d) => String(d.name)), ...rows.map((r) => r.division)])];
  const perDivision = names
    .map((name) => {
      const own = rows.filter((r) => r.division === name);
      return { name, count: own.reduce((a, r) => a + r.participants, 0), events: own.length };
    })
    .sort((a, b) => b.count - a.count || b.events - a.events || a.name.localeCompare(b.name, 'id'));

  const sum = (pick: (r: EventImpact) => number) => rows.reduce((a, r) => a + pick(r), 0);
  const participants = sum((r) => r.participants);
  // Budget per participant only over events that have participant data, so events without a form or RSVPs do not inflate it.
  const rabCounted = sum((r) => (r.participants > 0 ? r.rab : 0));
  return {
    events: rows,
    perDivision,
    totals: {
      events: rows.length,
      completed: rows.filter((r) => r.status === 'Completed').length,
      participants,
      present: sum((r) => r.present),
      divisionsActive: perDivision.filter((d) => d.name !== NO_DIVISION && d.events > 0).length,
      divisionsTotal: tenureDivisions.length,
      totalRab: sum((r) => r.rab),
      rabCounted,
      rabPerParticipant: participants ? Math.round(rabCounted / participants) : null
    }
  };
}
