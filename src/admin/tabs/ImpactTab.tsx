import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { formatWibEventRange } from '../../utils/dateUtils';
import { downloadCsv } from '../../utils/csv';
import { Badge, Button } from '../../ui';
import { useAdminPortal } from '../AdminPortalContext';
import { AdminEmpty, AdminPanel, FilterSelect, tdClass, thClass } from '../AdminUi';
import { NO_DIVISION, computeImpact } from '../impact/impactStats';

const STATUS_LABEL: Record<string, string> = { Upcoming: 'Akan datang', Ongoing: 'Berjalan', Completed: 'Selesai' };
const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-md border border-line bg-subtle px-4 py-3.5">
      <dt className="text-[0.76rem] font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="m-0 break-words font-display text-[1.6rem] font-semibold leading-tight tabular-nums text-ink">{value}</dd>
      {note && <dd className="m-0 text-[0.82rem] text-muted">{note}</dd>}
    </div>
  );
}

/** "Dampak program": reach and cost of the period's events, from registrations and RSVPs. Super admins only. */
export default function ImpactTab() {
  const { activeTenure, divisions, eventRsvps, events, forms, submissions, tenures } = useAdminPortal();
  const [tenureId, setTenureId] = useState<string>(activeTenure?.id || tenures[0]?.id || '');
  const impact = useMemo(() => computeImpact({ events, forms, submissions, eventRsvps, divisions, tenureId }), [events, forms, submissions, eventRsvps, divisions, tenureId]);

  const { totals } = impact;
  const tenure = tenures.find((t) => t.id === tenureId);
  const tenureName = tenure ? `periode ${tenure.code || tenure.title}` : 'periode ini';
  const max = Math.max(1, ...impact.perDivision.map((d) => d.count));
  const numberHead = `${thClass} text-right`, numberCell = `${tdClass} whitespace-nowrap text-right tabular-nums`;

  const exportCsv = () => downloadCsv(
    `dampak-${tenureName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.csv`,
    ['Acara', 'Tanggal', 'Status', 'Divisi penyelenggara', 'Sumber data', 'Peserta', 'Hadir', 'RAB (Rp)', 'RAB per peserta (Rp)'],
    impact.events.map((e) => [e.title, formatWibEventRange(e.startDate, e.endDate, '—'), STATUS_LABEL[e.status] || e.status, e.division, e.source, e.participants, e.present, e.rab, e.rabPerParticipant ?? ''])
  );

  return (
    <div id="admin-impact" className="flex flex-col gap-6">
      <AdminPanel title="Dampak program"
        description="Jangkauan dan biaya acara per periode, dihitung dari pendaftar formulir yang terhubung ke acara (atau RSVP bila tidak ada formulir). Pendaftar yang ditolak tidak dihitung."
        actions={<>
          <FilterSelect label="Periode kepengurusan" value={tenureId} onChange={setTenureId}>
            {tenures.map((t) => <option key={t.id} value={t.id}>Periode {t.code || t.title}</option>)}
          </FilterSelect>
          <Button size="sm" variant="secondary" onClick={exportCsv} disabled={!impact.events.length} icon={<Download size={15} aria-hidden="true" />}>Unduh CSV</Button>
        </>}>
        <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Acara selesai" value={`${totals.completed} / ${totals.events}`} note={totals.events ? `${totals.events - totals.completed} belum selesai` : 'Belum ada acara'} />
          <Kpi label="Total peserta" value={totals.participants.toLocaleString('id-ID')} note={`Pendaftar dan RSVP · ${totals.present.toLocaleString('id-ID')} tercatat hadir`} />
          <Kpi label="Divisi dengan acara" value={`${totals.divisionsActive} / ${totals.divisionsTotal}`}
            note={totals.divisionsTotal ? `${Math.round((totals.divisionsActive / totals.divisionsTotal) * 100)}% divisi mengadakan acara` : undefined} />
          <Kpi label="RAB per peserta" value={totals.rabPerParticipant === null ? '—' : rupiah(totals.rabPerParticipant)}
            note={totals.rabCounted === totals.totalRab ? `Total RAB ${rupiah(totals.totalRab)}` : `Dari RAB ${rupiah(totals.rabCounted)} acara yang punya data peserta (total ${rupiah(totals.totalRab)})`} />
        </dl>
      </AdminPanel>

      <AdminPanel title="Peserta per divisi penyelenggara" description={`Jumlah peserta acara yang diadakan tiap divisi di ${tenureName}. Divisi yang belum mengadakan acara tetap ditampilkan.`}>
        {impact.perDivision.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label={`Jumlah peserta per divisi, ${tenureName}`}>
            {impact.perDivision.map((d) => (
              <li key={d.name} title={`${d.name}: ${d.count} peserta dari ${d.events} acara`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-md px-1.5 py-1.5 hover:bg-subtle sm:grid-cols-[minmax(7rem,16rem)_minmax(0,1fr)_8.5rem]">
                <span className={`truncate text-[0.88rem] font-semibold ${d.name === NO_DIVISION ? 'text-muted' : 'text-ink'}`}>{d.name}</span>
                <span className="col-span-2 row-start-2 h-3 overflow-hidden rounded-r-[4px] bg-subtle sm:col-span-1 sm:col-start-2 sm:row-start-1" aria-hidden="true">
                  <span className="block h-full rounded-r-[4px] bg-chart-1" style={{ width: d.count ? `${Math.max(1, (d.count / max) * 100)}%` : '0%' }} />
                </span>
                <span className="text-right text-[0.86rem] tabular-nums text-muted sm:col-start-3 sm:row-start-1"><strong className="text-ink">{d.count}</strong> · {d.events} acara</span>
              </li>
            ))}
          </ul>
        ) : <AdminEmpty>Belum ada divisi di {tenureName}. Tambahkan divisi di tab Divisi.</AdminEmpty>}
      </AdminPanel>

      <AdminPanel title="Rincian per acara">
        {impact.events.length ? (
          <div className="overflow-x-auto rounded-md border border-line focus-visible:outline-2 focus-visible:outline-navy-ink" tabIndex={0} role="region" aria-label="Tabel rincian per acara (bisa digeser)">
            <table className="w-full min-w-[46rem] border-collapse text-left text-[0.86rem]">
              <caption className="sr-only">Peserta dan RAB tiap acara di {tenureName}</caption>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Acara</th>
                  <th scope="col" className={thClass}>Tanggal</th>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={numberHead}>Peserta</th>
                  <th scope="col" className={numberHead}>Hadir</th>
                  <th scope="col" className={numberHead}>RAB</th>
                  <th scope="col" className={numberHead}>RAB / peserta</th>
                </tr>
              </thead>
              <tbody>
                {impact.events.map((e) => (
                  <tr key={e.id}>
                    <th scope="row" className={`${tdClass} text-left font-semibold`}>{e.title}<span className="block text-[0.78rem] font-normal text-muted">{e.division} · Sumber: {e.source}</span></th>
                    <td className={`${tdClass} text-muted`}>{formatWibEventRange(e.startDate, e.endDate, '—')}</td>
                    <td className={tdClass}><Badge tone={e.status === 'Completed' ? 'success' : e.status === 'Ongoing' ? 'navy' : 'gold'}>{STATUS_LABEL[e.status] || e.status || '—'}</Badge></td>
                    <td className={`${numberCell} font-semibold`}>{e.participants}</td>
                    <td className={numberCell}>{e.present}</td>
                    <td className={numberCell}>{rupiah(e.rab)}</td>
                    <td className={numberCell}>{e.rabPerParticipant === null ? '—' : rupiah(e.rabPerParticipant)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <AdminEmpty>Belum ada acara di {tenureName}.</AdminEmpty>}
      </AdminPanel>
    </div>
  );
}
