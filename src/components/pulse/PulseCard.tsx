import { useState, type FormEvent } from 'react';
import { Activity, AlertCircle, CheckCircle2, Lock, Send } from 'lucide-react';
import { RpcError } from '../../lib/supabase';
import { submitPulse, useOpenPulseSurveys, type PulseSurvey } from '../../lib/pulse';
import { formatDeadlineWib } from '../../utils/dateUtils';
import { Button, Card, Field, Select, Textarea, cn } from '../../ui';
import { Container, Section } from '../home/shared';
import { answeredSurveys, isSurveyOpen, markAnswered } from './nps';

interface Division { id: string; name: string }

/** The currently open pulse survey (eNPS), answered anonymously. Renders nothing when none is open. */
export default function PulseCard({ divisions = [] }: { divisions?: Division[] }) {
  const { data } = useOpenPulseSurveys();
  const survey = (data || []).find((s) => isSurveyOpen(s));
  if (!survey) return null;
  return <Section labelledBy="pulse-title"><Container className="max-w-[860px]"><PulseForm key={survey.id} survey={survey} divisions={divisions} /></Container></Section>;
}

function PulseForm({ survey, divisions }: { survey: PulseSurvey; divisions: Division[] }) {
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [divisionId, setDivisionId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(() => answeredSurveys().includes(survey.id));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (score === null) { setError('Pilih skor 0–10 terlebih dahulu.'); return; }
    setBusy(true);
    setError('');
    try {
      await submitPulse(survey.id, score, comment.trim(), divisionId || null);
      markAnswered(survey.id);
      setDone(true);
    } catch (err) {
      if (err instanceof RpcError && err.code === 'ALREADY_RESPONDED') { markAnswered(survey.id); setDone(true); return; }
      setError((err as Error)?.message || 'Jawaban gagal dikirim. Periksa koneksi lalu coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding="none" className="flex flex-col gap-6 p-5 md:p-8">
      <div>
        <p className="m-0 inline-flex items-center gap-1.5 text-[0.76rem] font-semibold uppercase tracking-[0.14em] text-gold-ink"><Activity size={14} aria-hidden="true" />Survei singkat · anonim</p>
        <h2 id="pulse-title" className="mt-2 font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold leading-tight text-ink">{survey.title}</h2>
        {survey.closesAt && <p className="mt-1.5 text-[0.88rem] text-muted">Dibuka sampai {formatDeadlineWib(survey.closesAt)}</p>}
      </div>

      {done ? (
        <div role="status" className="flex items-start gap-3 rounded-md border border-success-line bg-success-tint px-4 py-3 text-[0.94rem] text-ink">
          <CheckCircle2 size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />
          <div><p className="m-0 font-semibold">Terima kasih, jawaban Anda sudah tercatat</p><p className="m-0 mt-0.5">Hasil survei dibahas pengurus Bapekkris untuk kegiatan berikutnya.</p></div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
          <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
            <legend className="mb-3 p-0 text-[1.02rem] font-semibold leading-snug text-ink">{survey.question}</legend>
            <div role="radiogroup" aria-label="Skor 0 sampai 10" className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
              {Array.from({ length: 11 }, (_, n) => (
                <label key={n} className={cn('relative grid min-h-11 cursor-pointer place-items-center rounded-md border text-[0.98rem] font-semibold tabular-nums transition-colors',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy-ink',
                  score === n ? 'border-action bg-action text-on-action' : 'border-line bg-surface text-ink hover:border-line-strong')}>
                  <input type="radio" name="pulse-score" value={n} checked={score === n} onChange={() => { setScore(n); setError(''); }} className="sr-only" />
                  {n}
                </label>
              ))}
            </div>
            <div className="flex justify-between gap-3 text-[0.8rem] font-medium text-muted" aria-hidden="true">
              <span>0 · Sangat tidak mungkin</span><span className="text-right">10 · Sangat mungkin</span>
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
            <Field label={`${survey.commentPrompt || 'Komentar'} (opsional)`}>
              <Textarea id="pulse-comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
            <Field label="Divisi pelayanan (opsional)">
              <Select id="pulse-division" value={divisionId} onChange={(e) => setDivisionId(e.target.value)}>
                <option value="">Tidak disebutkan</option>
                {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          </div>

          <p className="m-0 flex items-start gap-2 text-[0.84rem] text-muted">
            <Lock size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
            Tanpa nama, email, atau alamat IP. Hasil per divisi hanya ditampilkan bila ada minimal 5 jawaban.
          </p>
          {error && <p id="pulse-error" role="alert" className="m-0 flex items-center gap-2 text-[0.9rem] font-semibold text-danger"><AlertCircle size={16} aria-hidden="true" className="shrink-0" />{error}</p>}
          <div>
            <Button type="submit" variant="gold" loading={busy} icon={<Send size={16} aria-hidden="true" />}>Kirim jawaban</Button>
          </div>
        </form>
      )}
    </Card>
  );
}
