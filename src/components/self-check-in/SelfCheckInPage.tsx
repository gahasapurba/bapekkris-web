import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CalendarClock, CheckCircle2, QrCode, UserCheck } from 'lucide-react';
import { fetchSelfCheckInInfo, RpcError, selfCheckIn, type SelfCheckInStatus } from '../../lib/supabase';
import { useAppNavigate } from '../../lib/appNavigation';
import { formatWibEventRange, formatWibTimestamp } from '../../utils/dateUtils';
import { Button, Card, EmptyState, Field, Input, Skeleton } from '../../ui';
import { checkInKeyLabel } from './selfCheckInText';

interface Result { status: SelfCheckInStatus; checkedInAt: string | null }

/**
 * Self check-in (/?absen=<code>): a participant who is already registered scans the QR at the venue
 * and types their NIP / registration ID (form) or full name (RSVP). The database only accepts it on the
 * event day and never sends back who the registration belongs to.
 */
export default function SelfCheckInPage({ token }: { token: string }) {
  const navigateTo = useAppNavigate();
  const { data: info, isLoading, isError, refetch } = useQuery({
    queryKey: ['self-check-in', token],
    queryFn: () => fetchSelfCheckInInfo(token),
    enabled: Boolean(token),
    retry: 1
  });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');

  const keyLabel = info ? checkInKeyLabel(info) : '';
  const when = info ? formatWibEventRange(info.eventStart, info.eventEnd) : '';
  const done = result?.status === 'checked_in' || result?.status === 'already';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setResult(null);
    if (code.trim().length < 3) { setError(`Isi ${keyLabel}.`); return; }
    setError('');
    setBusy(true);
    try {
      setResult(await selfCheckIn(token, code));
    } catch (err) {
      const known = err instanceof RpcError && err.code;
      setError(known ? (err as Error).message : 'Absen belum terkirim. Periksa koneksi internet Anda, lalu coba lagi.');
      // The QR was replaced, switched off, or the day has passed: show the current state
      if (known) refetch();
    } finally {
      setBusy(false);
    }
  };
  const again = () => { setResult(null); setCode(''); setError(''); };
  const toEvents = <Button variant="secondary" onClick={() => navigateTo('/#event')}>Lihat daftar acara</Button>;

  const closed = info && info.state !== 'open' ? {
    upcoming: { title: 'Absen belum dibuka', text: `Absen mandiri dibuka pada hari acara${when ? `, ${when}` : ''}.` },
    ended: { title: 'Acara sudah selesai', text: 'Absen mandiri hanya bisa dilakukan pada hari acara. Bila Anda hadir tetapi belum tercatat, hubungi panitia.' },
    closed: { title: 'Absen mandiri ditutup', text: 'Panitia sedang menutup absen mandiri untuk acara ini. Tunjukkan QR pendaftaran Anda kepada panitia.' }
  }[info.state] : null;
  const failure = result?.status === 'not_found'
    ? { title: 'Pendaftaran tidak ditemukan', text: `Periksa kembali ${keyLabel} Anda; isinya harus sama persis seperti saat mendaftar. Bila belum mendaftar, hubungi panitia.` }
    : result?.status === 'ambiguous'
      ? { title: 'Ada beberapa peserta dengan nama itu', text: 'Masukkan ID pendaftaran Anda (rsvp-…), atau minta panitia menandai kehadiran Anda.' }
      : null;

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6 px-4 pb-24 pt-10">
      <header>
        <p className="inline-flex items-center gap-1.5 text-[0.76rem] font-semibold uppercase tracking-[0.14em] text-gold-ink"><UserCheck size={14} aria-hidden="true" />Absen mandiri</p>
        <h1 id="absen-title" className="mt-2 break-words font-display text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-tight text-ink">{info?.eventTitle || 'Absen acara'}</h1>
        {info && <p className="mt-2 text-[0.95rem] text-muted">{[when, info.eventLocation].filter(Boolean).join(' · ')}</p>}
      </header>

      {isLoading && <div aria-busy="true" aria-label="Memuat absen"><Skeleton className="h-56" /></div>}
      {isError && <EmptyState icon={<AlertCircle size={22} aria-hidden="true" />} title="Halaman absen belum bisa dimuat" description="Periksa koneksi internet Anda, lalu coba lagi."
        action={<Button onClick={() => refetch()}>Coba lagi</Button>} />}
      {!isLoading && !isError && !info && <EmptyState icon={<QrCode size={22} aria-hidden="true" />} title="QR absen tidak berlaku"
        description="QR ini salah atau sudah diganti panitia. Pindai QR terbaru di lokasi acara." action={toEvents} />}
      {closed && !done && <EmptyState icon={<CalendarClock size={22} aria-hidden="true" />} title={closed.title} description={closed.text} action={toEvents} />}

      <div role="status" aria-live="polite" className="empty:hidden">
        {done && (
          <Card padding="lg" id="absen-done" className="flex flex-col items-center gap-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-success-tint text-success"><CheckCircle2 size={30} aria-hidden="true" /></span>
            <div>
              <h2 className="font-display text-[1.6rem] font-semibold text-ink">{result?.status === 'already' ? 'Anda sudah tercatat hadir' : 'Anda tercatat hadir'}</h2>
              {result?.checkedInAt && <p className="mt-1 text-[0.95rem] text-muted">{formatWibTimestamp(result.checkedInAt).exact}</p>}
            </div>
            <Button variant="secondary" onClick={again}>Absen peserta lain</Button>
          </Card>
        )}
      </div>

      {info?.state === 'open' && !done && (
        <Card padding="lg">
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <Field label={keyLabel} hint="Untuk peserta yang sudah mendaftar. Isi sama seperti saat mendaftar." error={error || undefined}>
              <Input id="absen-code" value={code} onChange={(e) => { setCode(e.target.value); setError(''); setResult(null); }} autoComplete="off" maxLength={120} />
            </Field>
            {failure && (
              <div role="alert" id="absen-failure" className="flex items-start gap-3 rounded-md border border-gold-line bg-gold-tint px-4 py-3 text-[0.9rem] text-ink">
                <AlertCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-gold-ink" />
                <div><p className="font-semibold">{failure.title}</p><p className="mt-0.5">{failure.text}</p></div>
              </div>
            )}
            <Button type="submit" size="lg" loading={busy} icon={<UserCheck size={18} aria-hidden="true" />}>Catat kehadiran saya</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
