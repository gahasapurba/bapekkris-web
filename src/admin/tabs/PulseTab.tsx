import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Activity, Download, Lock, MessageSquareText, Pencil, Plus, RefreshCw, Trash2, Unlock } from 'lucide-react';
import { deletePulseSurvey, fetchPulseResponses, fetchPulseSurveys, savePulseSurvey, type PulseResponse, type PulseSurvey } from '../../lib/pulse';
import { formatDeadlineWib, toDatetimeLocalValue } from '../../utils/dateUtils';
import { Badge, Button, Field, Input, Textarea, cn, useFeedback } from '../../ui';
import { useAdminPortal } from '../AdminPortalContext';
import { downloadCsv } from '../../utils/csv';
import { AdminEmpty, AdminPanel, AdminSubsection, CheckField } from '../AdminUi';
import { GROUP_LABELS, MIN_GROUP_SIZE, byDivision, distribution, npsVerdict, groupOf, isSurveyOpen, summarize, type NpsGroup } from '../../components/pulse/nps';

// Diverging scale (polarity): red / neutral gray midpoint / green, always with text labels.
const GROUP_COLOR: Record<NpsGroup, string> = { detractor: '#e5484d', passive: '#8a94a6', promoter: '#22a55b' };
const GROUPS: NpsGroup[] = ['detractor', 'passive', 'promoter'];
// Text never wears the mark colour: tinted badges with the matching ink token (AA contrast in both themes)
const BADGE_CLASS: Record<NpsGroup, string> = { detractor: 'bg-danger-tint text-danger', passive: 'bg-subtle text-ink', promoter: 'bg-success-tint text-success' };
const DEFAULT_QUESTION = 'Seberapa besar kemungkinan Anda mengajak rekan di Bank Mandiri untuk ikut kegiatan Bapekkris?';
const DEFAULT_PROMPT = 'Apa alasan utama di balik skor Anda?';

interface Draft { id: string; title: string; question: string; commentPrompt: string; isOpen: boolean; closesAt: string; createdAt?: string }
const emptyDraft = (): Draft => ({ id: '', title: '', question: DEFAULT_QUESTION, commentPrompt: DEFAULT_PROMPT, isOpen: false, closesAt: '' });
const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
const signed = (n: number | null) => (n === null ? '–' : n > 0 ? `+${n}` : String(n));
const timeLabel = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).replace(/\./g, ':') + ' WIB';

/** Pulse survey (NPS): create / open / close surveys and read the anonymous results. Super admins only. */
export default function PulseTab() {
  const { showToast, divisions = [] } = useAdminPortal();
  const { confirm } = useFeedback();
  const [surveys, setSurveys] = useState<PulseSurvey[]>([]);
  const [responses, setResponses] = useState<PulseResponse[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    setError('');
    try {
      const [s, r] = await Promise.all([fetchPulseSurveys(), fetchPulseResponses()]);
      setSurveys(s);
      setResponses(r);
      setSelectedId((prev) => (prev && s.some((x) => x.id === prev) ? prev : s[0]?.id || ''));
      setState('idle');
    } catch (err) {
      setError((err as Error).message);
      setState('error');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const divisionName = useMemo(() => new Map(divisions.map((d) => [String(d.id), String(d.name)] as const)), [divisions]);
  const selected = surveys.find((s) => s.id === selectedId) || null;
  const answers = useMemo(() => responses.filter((r) => r.surveyId === selectedId), [responses, selectedId]);
  const summary = useMemo(() => summarize(answers.map((a) => a.score)), [answers]);
  const dist = useMemo(() => distribution(answers.map((a) => a.score)), [answers]);
  const divisionRows = useMemo(() => byDivision(answers), [answers]);
  const hiddenDivisions = useMemo(() => new Set(divisionRows.filter((d) => d.hidden).map((d) => d.divisionId)), [divisionRows]);
  const comments = useMemo(() => answers.filter((a) => a.comment).slice().reverse(), [answers]);
  const trend = useMemo(() => surveys.slice().reverse().map((s) => ({ survey: s, summary: summarize(responses.filter((r) => r.surveyId === s.id).map((r) => r.score)) })).filter((t) => t.summary.total > 0), [surveys, responses]);
  const countOf = (id: string) => responses.filter((r) => r.surveyId === id).length;

  const startEdit = (s: PulseSurvey | null) => {
    setDraftError('');
    setDraft(s ? { id: s.id, title: s.title, question: s.question, commentPrompt: s.commentPrompt, isOpen: s.isOpen, closesAt: s.closesAt ? toDatetimeLocalValue(s.closesAt) : '', createdAt: s.createdAt } : emptyDraft());
  };

  const saveDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.title.trim().length < 3) { setDraftError('Judul survei minimal 3 karakter.'); return; }
    if (draft.question.trim().length < 10) { setDraftError('Pertanyaan minimal 10 karakter.'); return; }
    const closesAt = draft.closesAt ? new Date(`${draft.closesAt.length === 16 ? `${draft.closesAt}:00` : draft.closesAt}+07:00`).toISOString() : null;
    if (draft.isOpen && closesAt && new Date(closesAt).getTime() <= Date.now()) { setDraftError('Tenggat sudah lewat. Ubah tenggat atau matikan "Buka survei".'); return; }
    setSaving(true);
    setDraftError('');
    try {
      const id = draft.id || `pls-${Date.now()}`;
      const saved = await savePulseSurvey({ id, title: draft.title, question: draft.question, commentPrompt: draft.commentPrompt, isOpen: draft.isOpen, closesAt, createdAt: draft.createdAt });
      // Only one survey is shown to visitors: opening this one closes the others
      const others = draft.isOpen ? surveys.filter((s) => s.id !== id && s.isOpen) : [];
      for (const o of others) await savePulseSurvey({ ...o, isOpen: false });
      setSurveys((prev) => {
        const rest = prev.filter((s) => s.id !== id).map((s) => (others.some((o) => o.id === s.id) ? { ...s, isOpen: false } : s));
        return [saved, ...rest].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      });
      setSelectedId(id);
      setDraft(null);
      showToast(others.length ? `Survei disimpan dan dibuka. ${others.length} survei lain ditutup.` : 'Survei disimpan.');
    } catch (err) {
      setDraftError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggleOpen = async (s: PulseSurvey, next: boolean) => {
    if (next && s.closesAt && new Date(s.closesAt).getTime() <= Date.now()) { showToast('Tenggat survei ini sudah lewat. Ubah tenggatnya dulu.', 'error'); return; }
    try {
      const others = next ? surveys.filter((o) => o.id !== s.id && o.isOpen) : [];
      await savePulseSurvey({ ...s, isOpen: next });
      for (const o of others) await savePulseSurvey({ ...o, isOpen: false });
      setSurveys((prev) => prev.map((x) => (x.id === s.id ? { ...x, isOpen: next } : others.some((o) => o.id === x.id) ? { ...x, isOpen: false } : x)));
      showToast(next ? 'Survei dibuka untuk pengunjung di Beranda.' : 'Survei ditutup.');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const askDelete = async (s: PulseSurvey) => {
    if (!await confirm({ title: 'Hapus survei ini?', message: `“${s.title}” belum memiliki jawaban dan akan dihapus. Tindakan ini tidak bisa dibatalkan.`, confirmLabel: 'Ya, hapus', danger: true })) return;
    try {
      await deletePulseSurvey(s.id);
      setSurveys((prev) => prev.filter((x) => x.id !== s.id));
      if (selectedId === s.id) setSelectedId(surveys.find((x) => x.id !== s.id)?.id || '');
      showToast('Survei dihapus.');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const exportCsv = () => {
    if (!selected) return;
    const divisionLabel = (id: string | null) => (hiddenDivisions.has(id) ? `Disamarkan (< ${MIN_GROUP_SIZE} jawaban)` : id ? divisionName.get(id) || id : 'Tidak disebutkan');
    downloadCsv(`pulse-${selected.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, ['Waktu (WIB)', 'Skor', 'Kelompok', 'Divisi', 'Komentar'],
      answers.map((a) => [timeLabel(a.createdAt), a.score, GROUP_LABELS[groupOf(a.score)], divisionLabel(a.divisionId), a.comment]));
    showToast(`Berhasil mengunduh ${answers.length} jawaban.`);
  };

  const titleError = draft && draftError && draft.title.trim().length < 3 ? draftError : null;
  const maxBar = Math.max(1, ...dist);
  const shownComments = showAllComments ? comments : comments.slice(0, 20);

  return (
    <div id="admin-pulse">
    <AdminPanel title="Pulse survey"
      description="Survei singkat anonim dengan skor 0–10, misalnya seberapa besar kemungkinan orang mengajak rekannya ikut kegiatan. NPS = % promotor (9–10) dikurangi % detraktor (0–6). Survei yang dibuka tampil di Beranda."
      actions={<div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={load} loading={state === 'loading'} icon={<RefreshCw size={15} aria-hidden="true" />}>Muat ulang</Button>
        <Button size="sm" variant="primary" onClick={() => startEdit(null)} icon={<Plus size={15} aria-hidden="true" />}>Survei baru</Button>
      </div>}>

      {state === 'error' && <p role="alert" className="m-0 rounded-md border border-danger-line bg-danger-tint px-4 py-3 text-[0.9rem] text-danger"><strong>Data survei belum bisa dimuat.</strong> {error}</p>}

      {draft && (
        <AdminSubsection title={draft.id ? 'Ubah survei' : 'Survei baru'}>
          <form onSubmit={saveDraft} noValidate className="flex flex-col gap-4">
          <Field label="Judul survei" required error={titleError}>
            <Input id="admin-pulse-name" maxLength={140} placeholder="Mis. Survei jemaat Desember 2026" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </Field>
          <Field label="Pertanyaan (skor 0–10)" required>
            <Textarea id="admin-pulse-question" rows={2} maxLength={300} value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pertanyaan komentar (opsional)">
              <Input id="admin-pulse-prompt" maxLength={200} value={draft.commentPrompt} onChange={(e) => setDraft({ ...draft, commentPrompt: e.target.value })} />
            </Field>
            <Field label="Tenggat (WIB, opsional)" hint="Survei tertutup otomatis setelah tenggat.">
              <Input id="admin-pulse-closes" type="datetime-local" value={draft.closesAt} onChange={(e) => setDraft({ ...draft, closesAt: e.target.value })} />
            </Field>
          </div>
          <CheckField checked={draft.isOpen} onChange={(v) => setDraft({ ...draft, isOpen: v })} label="Buka survei untuk pengunjung"
            description="Hanya satu survei yang dibuka pada satu waktu; survei lain yang sedang dibuka akan ditutup." />
          {draftError && !titleError && <p role="alert" className="m-0 text-[0.86rem] font-semibold text-danger">{draftError}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" loading={saving}>Simpan survei</Button>
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>Batal</Button>
          </div>
          </form>
        </AdminSubsection>
      )}

      {state !== 'error' && surveys.length === 0 && !draft && (
        <AdminEmpty>{state === 'loading' ? 'Memuat survei…' : 'Belum ada survei. Buat survei baru, lalu buka agar tampil di Beranda.'}</AdminEmpty>
      )}

      {surveys.length > 0 && (
        <section aria-labelledby="admin-pulse-surveys" className="flex flex-col gap-3">
          <h3 id="admin-pulse-surveys" className="m-0 text-[1rem] font-semibold text-ink">Daftar survei ({surveys.length})</h3>
          <ul className="m-0 flex list-none flex-col divide-y divide-line rounded-md border border-line p-0">
            {surveys.map((s) => {
              const n = countOf(s.id);
              const live = isSurveyOpen(s);
              return (
                <li key={s.id} className={cn('flex flex-wrap items-center justify-between gap-3 px-4 py-3', s.id === selectedId && 'bg-subtle')}>
                  <div className="min-w-0">
                    <p className="m-0 flex flex-wrap items-center gap-2 font-semibold text-ink">
                      {s.title}
                      <Badge tone={live ? 'success' : 'neutral'}>{live ? 'Dibuka' : s.isOpen ? 'Lewat tenggat' : 'Ditutup'}</Badge>
                    </p>
                    <p className="m-0 mt-0.5 text-[0.82rem] text-muted">{n} jawaban{s.closesAt ? ` · tenggat ${formatDeadlineWib(s.closesAt)}` : ''}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button size="sm" variant="secondary" onClick={() => toggleOpen(s, !s.isOpen)} aria-label={`${s.isOpen ? 'Tutup' : 'Buka'} survei ${s.title}`}
                      icon={s.isOpen ? <Lock size={15} aria-hidden="true" /> : <Unlock size={15} aria-hidden="true" />}>{s.isOpen ? 'Tutup' : 'Buka'}</Button>
                    <Button size="sm" variant={s.id === selectedId ? 'primary' : 'ghost'} onClick={() => setSelectedId(s.id)} aria-label={`Lihat hasil ${s.title}`} aria-pressed={s.id === selectedId}>Lihat hasil</Button>
                    <Button size="sm" variant="ghost" onClick={() => startEdit(s)} aria-label={`Ubah survei ${s.title}`} icon={<Pencil size={15} aria-hidden="true" />}>Ubah</Button>
                    {n === 0 && <Button size="sm" variant="ghost" onClick={() => askDelete(s)} aria-label={`Hapus survei ${s.title}`} icon={<Trash2 size={15} aria-hidden="true" />}>Hapus</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {selected && (
        <section aria-labelledby="admin-pulse-result" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h3 id="admin-pulse-result" className="m-0 inline-flex items-center gap-2 font-display text-[1.2rem] font-semibold text-ink"><Activity size={18} aria-hidden="true" /> Hasil: {selected.title}</h3>
            <Button size="sm" variant="secondary" onClick={exportCsv} disabled={!answers.length} icon={<Download size={15} aria-hidden="true" />}>Ekspor CSV</Button>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div id="admin-pulse-nps" className="col-span-2 rounded-md border border-line p-4 md:col-span-1">
              <p className="m-0 text-[0.78rem] font-semibold uppercase tracking-[0.06em] text-muted">NPS</p>
              <p className="m-0 mt-1 text-[2.2rem] font-semibold leading-none tabular-nums text-ink">{signed(summary.nps)}</p>
              <p className="m-0 mt-1 text-[0.86rem] font-semibold text-muted">{npsVerdict(summary.nps)}{summary.average !== null ? ` · rata-rata ${summary.average.toLocaleString('id-ID')}` : ''}</p>
            </div>
            {GROUPS.slice().reverse().map((g) => {
              const n = g === 'promoter' ? summary.promoters : g === 'passive' ? summary.passives : summary.detractors;
              return (
                <div key={g} className="rounded-md border border-line p-4">
                  <p className="m-0 inline-flex items-center gap-2 text-[0.78rem] font-semibold uppercase tracking-[0.06em] text-muted">
                    <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: GROUP_COLOR[g] }} />{GROUP_LABELS[g]}
                  </p>
                  <p className="m-0 mt-1 text-[1.6rem] font-semibold leading-none tabular-nums text-ink">{pct(n, summary.total)}%</p>
                  <p className="m-0 mt-1 text-[0.82rem] text-muted">{n} dari {summary.total} jawaban</p>
                </div>
              );
            })}
          </div>

          {summary.total === 0 ? (
            <AdminEmpty>Belum ada jawaban untuk survei ini.{isSurveyOpen(selected) ? ' Survei sedang dibuka di Beranda.' : ' Buka survei agar pengunjung bisa menjawab.'}</AdminEmpty>
          ) : (
            <>
              <figure className="m-0 flex flex-col gap-3 rounded-md border border-line p-4">
                <figcaption className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.95rem] font-semibold text-ink">Sebaran skor 0–10</span>
                  <span className="flex flex-wrap gap-3 text-[0.8rem] font-semibold text-muted">
                    {GROUPS.map((g) => <span key={g} className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: GROUP_COLOR[g] }} />{GROUP_LABELS[g]} ({g === 'detractor' ? '0–6' : g === 'passive' ? '7–8' : '9–10'})</span>)}
                  </span>
                </figcaption>
                <div className="grid h-40 grid-cols-11 items-end gap-[2px] border-b border-line" aria-hidden="true">
                  {dist.map((n, score) => (
                    <div key={score} className="group relative flex h-full flex-col items-center justify-end" title={`Skor ${score}: ${n} jawaban`}>
                      <span className="mb-1 text-[0.74rem] font-semibold tabular-nums text-ink">{n || ''}</span>
                      <div className="w-full max-w-10 rounded-t-[4px]" style={{ height: `${(n / maxBar) * 100}%`, minHeight: n ? 2 : 0, background: GROUP_COLOR[groupOf(score)] }} />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-11 gap-[2px] text-center text-[0.76rem] font-semibold tabular-nums text-muted" aria-hidden="true">
                  {dist.map((_, score) => <span key={score}>{score}</span>)}
                </div>
                <table className="sr-only">
                  <caption>Jumlah jawaban per skor</caption>
                  <thead><tr><th scope="col">Skor</th><th scope="col">Jawaban</th></tr></thead>
                  <tbody>{dist.map((n, score) => <tr key={score}><td>{score}</td><td>{n}</td></tr>)}</tbody>
                </table>
              </figure>

              <div className="grid gap-5 lg:grid-cols-2">
                <section aria-labelledby="admin-pulse-division" className="flex min-w-0 flex-col gap-2">
                  <h4 id="admin-pulse-division" className="m-0 text-[0.95rem] font-semibold text-ink">Per divisi</h4>
                  <div className="overflow-x-auto rounded-md border border-line">
                    <table className="w-full border-collapse text-left text-[0.88rem]">
                      <caption className="sr-only">NPS per divisi (minimal {MIN_GROUP_SIZE} jawaban)</caption>
                      <thead><tr className="text-[0.76rem] font-semibold uppercase tracking-[0.04em] text-muted">
                        <th scope="col" className="px-3 py-2">Divisi</th><th scope="col" className="px-3 py-2 text-right">Jawaban</th><th scope="col" className="px-3 py-2 text-right">NPS</th>
                      </tr></thead>
                      <tbody>
                        {divisionRows.map((d) => (
                          <tr key={String(d.divisionId)} className="border-t border-line">
                            <td className="px-3 py-2 font-semibold text-ink">{d.divisionId ? divisionName.get(d.divisionId) || d.divisionId : 'Tidak disebutkan'}</td>
                            <td className="px-3 py-2 text-right tabular-nums text-muted">{d.summary.total}</td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums text-ink">{d.hidden ? <span className="text-[0.8rem] font-semibold text-muted">disamarkan</span> : signed(d.summary.nps)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="m-0 text-[0.8rem] text-muted">Divisi dengan kurang dari {MIN_GROUP_SIZE} jawaban disamarkan agar jawaban tidak bisa ditebak, termasuk di file CSV.</p>
                </section>

                {trend.length > 1 && (
                  <section aria-labelledby="admin-pulse-trend" className="flex min-w-0 flex-col gap-2">
                    <h4 id="admin-pulse-trend" className="m-0 text-[0.95rem] font-semibold text-ink">Tren antarsurvei</h4>
                    <ol className="m-0 flex list-none flex-col gap-2 rounded-md border border-line p-3">
                      {trend.map((t) => {
                        const v = t.summary.nps ?? 0;
                        return (
                          <li key={t.survey.id} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3rem] items-center gap-3 text-[0.86rem]">
                            <span className="truncate font-semibold text-ink" title={t.survey.title}>{t.survey.title}</span>
                            <span className="relative h-3 rounded-full bg-subtle" aria-hidden="true">
                              <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
                              <span className="absolute inset-y-0 rounded-full" style={{ background: v >= 0 ? GROUP_COLOR.promoter : GROUP_COLOR.detractor, left: v >= 0 ? '50%' : `${50 + v / 2}%`, width: `${Math.abs(v) / 2}%` }} />
                            </span>
                            <span className="text-right font-semibold tabular-nums text-ink">{signed(t.summary.nps)}</span>
                          </li>
                        );
                      })}
                    </ol>
                    <p className="m-0 text-[0.8rem] text-muted">Garis tengah = 0. Ke kanan positif, ke kiri negatif (skala −100 sampai +100).</p>
                  </section>
                )}
              </div>

              <section aria-labelledby="admin-pulse-comments" className="flex flex-col gap-2">
                <h4 id="admin-pulse-comments" className="m-0 inline-flex items-center gap-2 text-[0.95rem] font-semibold text-ink"><MessageSquareText size={17} aria-hidden="true" /> Komentar ({comments.length})</h4>
                {comments.length === 0 ? <AdminEmpty>Belum ada komentar.</AdminEmpty> : (
                  <ul className="m-0 flex list-none flex-col divide-y divide-line rounded-md border border-line p-0">
                    {shownComments.map((c) => (
                      <li key={c.id} className="flex items-start gap-3 px-4 py-3">
                        <span className={cn('grid size-9 shrink-0 place-items-center rounded-md text-[0.9rem] font-semibold tabular-nums', BADGE_CLASS[groupOf(c.score)])} aria-label={`Skor ${c.score} (${GROUP_LABELS[groupOf(c.score)]})`}>{c.score}</span>
                        <div className="min-w-0">
                          <p className="m-0 whitespace-pre-line break-words text-[0.92rem] text-ink">{c.comment}</p>
                          <p className="m-0 mt-0.5 text-[0.78rem] text-muted">{timeLabel(c.createdAt)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {comments.length > shownComments.length && <Button variant="secondary" className="self-center" onClick={() => setShowAllComments(true)}>Tampilkan semua komentar</Button>}
              </section>
            </>
          )}
        </section>
      )}
    </AdminPanel>
    </div>
  );
}
