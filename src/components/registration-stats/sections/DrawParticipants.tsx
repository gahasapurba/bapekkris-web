import { useEffect, useMemo, useState } from 'react';
import { Search, UserCheck, UserMinus, Users } from 'lucide-react';
import { formatWibTimestamp } from '../../../utils/dateUtils';
import { Badge, Button, Input, Pagination, cn, type BadgeTone } from '../../../ui';
import { filterCandidates, type DrawStatus } from '../drawPool';
import { useRegistrationStats } from '../RegistrationStatsContext';
import type { StatsDrawCandidate } from '../useEventRegistrationStats';

const PAGE_SIZE = 10;
const STATUS_META: Record<DrawStatus, { label: string; tone: BadgeTone }> = {
  eligible: { label: 'Siap diundi', tone: 'success' },
  absent: { label: 'Belum hadir', tone: 'neutral' },
  excluded: { label: 'Dikecualikan', tone: 'danger' },
  won: { label: 'Sudah menang', tone: 'gold' }
};

/** Registrants of the draw; the committee can exclude people (e.g. organisers) so they are not drawn. */
export default function DrawParticipants() {
  const { allCandidates, candidateStatus, canExclude, exclusionSaving, getCandidateDrawDisplay, isRolling, presentOnly, setDrawExclusion } = useRegistrationStats();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<DrawStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState('');

  useEffect(() => { if (!presentOnly) setStatus((v) => (v === 'absent' ? 'all' : v)); }, [presentOnly]);
  const counts = useMemo(() => {
    const c: Record<DrawStatus | 'all', number> = { all: allCandidates.length, eligible: 0, absent: 0, excluded: 0, won: 0 };
    allCandidates.forEach((x) => { c[candidateStatus(x)] += 1; });
    return c;
  }, [allCandidates, candidateStatus]);
  const filtered = useMemo(
    () => filterCandidates(allCandidates, candidateStatus, { query, status, display: getCandidateDrawDisplay }),
    [allCandidates, candidateStatus, query, status, getCandidateDrawDisplay]
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selectable = rows.filter((c) => candidateStatus(c) !== 'won');
  const allOnPage = selectable.length > 0 && selectable.every((c) => selected.has(c.id));
  const picked = allCandidates.filter((c) => selected.has(c.id));
  const busy = exclusionSaving || isRolling || !canExclude;

  const toggle = (id: string) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const togglePage = () => setSelected((prev) => {
    const n = new Set(prev);
    selectable.forEach((c) => (allOnPage ? n.delete(c.id) : n.add(c.id)));
    return n;
  });
  const apply = async (list: StatsDrawCandidate[], excluded: boolean) => {
    const from: DrawStatus[] = excluded ? ['eligible', 'absent'] : ['excluded'];
    const targets = list.filter((c) => from.includes(candidateStatus(c)));
    if (!targets.length) { setMessage(excluded ? 'Peserta terpilih sudah dikecualikan.' : 'Peserta terpilih sudah ikut undian.'); return; }
    if (await setDrawExclusion(targets, excluded)) {
      setSelected(new Set());
      setMessage(excluded ? `${targets.length} peserta dikecualikan dari undian.` : `${targets.length} peserta diikutkan lagi dalam undian.`);
    } else {
      setMessage('Perubahan belum tersimpan. Periksa koneksi lalu coba lagi.');
    }
  };

  return (
    <section aria-labelledby="draw-people-title" className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-card md:p-6">
      <div>
        <h2 id="draw-people-title" className="inline-flex items-center gap-2 font-display text-[1.25rem] font-semibold text-ink"><Users size={19} aria-hidden="true" className="text-gold-ink" />Peserta undian ({allCandidates.length})</h2>
        <p className="text-[0.84rem] text-muted">Pilih peserta yang tidak boleh ikut diundi (mis. panitia). Jumlah yang siap diundi langsung berkurang.</p>
      </div>

      <div className="flex flex-col gap-3 border-y border-line py-3">
        <div className="relative">
          <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim" />
          <Input id="draw-people-search" type="search" aria-label="Cari peserta undian" placeholder="Cari nama atau identitas" value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }} className="w-full rounded-full pl-10" />
        </div>
        <div role="group" aria-label="Saring status peserta" className="flex flex-wrap gap-1.5">
          {(['all', 'eligible', 'absent', 'excluded', 'won'] as const).filter((k) => k !== 'absent' || presentOnly).map((k) => (
            <button key={k} type="button" aria-pressed={status === k} onClick={() => { setStatus(k); setPage(1); }}
              className={cn('cursor-pointer rounded-full border px-3 py-1.5 text-[0.82rem] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-ink',
                status === k ? 'border-action bg-action text-on-action' : 'border-line bg-surface text-muted hover:text-ink')}>
              {k === 'all' ? 'Semua' : STATUS_META[k].label} ({counts[k]})
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div role="group" aria-label="Aksi untuk peserta terpilih" className="flex flex-wrap items-center gap-2 rounded-lg border border-line-strong bg-page px-3 py-2.5">
          <strong className="mr-1 text-[0.9rem] text-ink">{selected.size} dipilih</strong>
          <Button size="sm" variant="danger" disabled={busy} loading={exclusionSaving} onClick={() => apply(picked, true)} icon={<UserMinus size={14} aria-hidden="true" />}>Kecualikan dari undian</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => apply(picked, false)} icon={<UserCheck size={14} aria-hidden="true" />}>Ikutkan lagi</Button>
          <Button size="sm" variant="ghost" disabled={exclusionSaving} onClick={() => setSelected(new Set())}>Batal pilih</Button>
        </div>
      )}
      <p role="status" aria-live="polite" className="text-[0.86rem] text-muted empty:hidden">{message}</p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[0.86rem]">
          <caption className="sr-only">Peserta undian beserta statusnya</caption>
          <thead>
            <tr className="border-b border-line text-[0.78rem] uppercase tracking-wide text-dim">
              <th scope="col" className="w-10 px-3 py-3">
                <input type="checkbox" checked={allOnPage} disabled={!selectable.length || busy} onChange={togglePage} aria-label="Pilih semua peserta di halaman ini" className="size-4 cursor-pointer" />
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">Peserta</th>
              <th scope="col" className="px-3 py-3 font-semibold">Status</th>
              <th scope="col" className="px-3 py-3 text-right"><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((c) => {
              const st = candidateStatus(c);
              const shown = getCandidateDrawDisplay(c);
              const extra = [shown !== c.name ? shown : '', c.identifier !== '-' ? c.identifier : ''].filter(Boolean).join(' · ');
              return (
                <tr key={c.id} className="border-b border-line last:border-b-0">
                  <td className="px-3 py-2.5">
                    {st !== 'won' && <input type="checkbox" checked={selected.has(c.id)} disabled={busy} onChange={() => toggle(c.id)} aria-label={`Pilih ${c.name}`} className="size-4 cursor-pointer" />}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cn('block font-semibold', st === 'excluded' ? 'text-muted line-through' : 'text-ink')}>{c.name}</span>
                    {extra && <span className="block text-[0.8rem] text-muted">{extra}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <Badge tone={STATUS_META[st].tone}>{STATUS_META[st].label}</Badge>
                    {st === 'excluded' && c.excludedAt && <span className="mt-1 block whitespace-normal text-[0.76rem] text-muted">sejak {formatWibTimestamp(c.excludedAt).exact}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    {(st === 'eligible' || st === 'absent') && <Button size="sm" variant="ghost" disabled={busy} onClick={() => apply([c], true)} aria-label={`Kecualikan ${c.name} dari undian`} icon={<UserMinus size={14} aria-hidden="true" />}><span className="max-sm:hidden">Kecualikan</span></Button>}
                    {st === 'excluded' && <Button size="sm" variant="ghost" disabled={busy} onClick={() => apply([c], false)} aria-label={`Ikutkan lagi ${c.name} dalam undian`} icon={<UserCheck size={14} aria-hidden="true" />}><span className="max-sm:hidden">Ikutkan lagi</span></Button>}
                  </td>
                </tr>
              );
            }) : (
              <tr><td colSpan={4} className="px-3 py-10 text-center text-muted">{allCandidates.length ? 'Tidak ada peserta yang cocok dengan pencarian atau filter.' : 'Belum ada pendaftar.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && <Pagination page={current} pageCount={totalPages} onChange={setPage} itemLabel="peserta" total={filtered.length} pageSize={PAGE_SIZE} />}
    </section>
  );
}
