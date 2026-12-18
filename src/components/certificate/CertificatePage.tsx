import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Award, BadgeCheck, Check, CheckCircle2, Copy, FileDown, ImageDown, Lock, UserCheck } from 'lucide-react';
import { fetchCertificate, type CertificateInfo } from '../../lib/supabase';
import { useAppNavigate } from '../../lib/appNavigation';
import { formatWibTimestamp } from '../../utils/dateUtils';
import { SignatureLoadError, certificateDateLine, certificateFileName, certificatePdf, drawCertificate, verificationUrl } from '../../utils/certificateGenerator';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../ui';

function download(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

function Issued({ info }: { info: CertificateInfo }) {
  const [preview, setPreview] = useState('');
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    drawCertificate(info)
      .then((c) => { if (!cancelled) { setCanvas(c); setPreview(c.toDataURL('image/png')); } })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof SignatureLoadError
          ? 'Gambar tanda tangan belum bisa dimuat. Periksa koneksi lalu muat ulang halaman ini.'
          : 'Pratinjau sertifikat gagal dibuat di browser ini.');
      });
    return () => { cancelled = true; };
  }, [info]);

  const savePdf = async () => {
    if (!canvas) return;
    setBusy(true);
    try {
      const url = URL.createObjectURL(await certificatePdf(canvas));
      download(url, certificateFileName(info, 'pdf'));
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setError('PDF gagal dibuat. Coba unduh sebagai PNG.');
    } finally {
      setBusy(false);
    }
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(verificationUrl(info.registrationId)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };
  const attended = formatWibTimestamp(info.checkedInAt).exact;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-3 rounded-lg border border-success-line bg-success-tint px-5 py-4">
        <CheckCircle2 size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />
        <div className="min-w-0">
          <p className="font-display text-[1.15rem] font-semibold text-ink">Sertifikat sah</p>
          <p id="cert-verified" className="mt-0.5 break-words text-[0.94rem] text-ink">
            Diterbitkan untuk <strong>{info.participantName}</strong> yang tercatat hadir pada <strong>{info.eventTitle}</strong>
            {attended ? <> (check-in {attended})</> : null}.
          </p>
        </div>
      </div>
      <Card padding="none" className="flex flex-col gap-5 p-5 md:p-7">
        <div className="overflow-hidden rounded-md border border-line bg-white">
          {preview
            ? <img src={preview} alt={`E-sertifikat kehadiran ${info.participantName} pada ${info.eventTitle}`} className="block h-auto w-full" />
            : <Skeleton className="aspect-[1.414] w-full" />}
        </div>
        {error && <p role="alert" className="flex items-start gap-2 rounded-md border border-danger-line bg-danger-tint px-4 py-3 text-[0.9rem] font-medium text-danger"><AlertCircle size={17} aria-hidden="true" className="mt-0.5 shrink-0" />{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="gold" onClick={savePdf} disabled={!canvas} loading={busy} icon={<FileDown size={17} aria-hidden="true" />}>Unduh PDF</Button>
          <Button variant="secondary" onClick={() => { if (preview) download(preview, certificateFileName(info, 'png')); }} disabled={!preview} icon={<ImageDown size={17} aria-hidden="true" />}>Unduh PNG</Button>
          <Button variant="ghost" onClick={copyLink} icon={copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}>{copied ? 'Tautan tersalin' : 'Salin tautan verifikasi'}</Button>
        </div>
        <dl className="m-0 grid gap-3 text-[0.9rem] sm:grid-cols-3">
          <div className="min-w-0"><dt className="font-semibold text-muted">Acara</dt><dd className="m-0 break-words font-semibold text-ink">{info.eventTitle}</dd></div>
          <div className="min-w-0"><dt className="font-semibold text-muted">Waktu & tempat</dt><dd className="m-0 text-ink">{certificateDateLine(info) || '—'}</dd></div>
          <div className="min-w-0"><dt className="font-semibold text-muted">ID sertifikat</dt><dd className="m-0 break-all font-mono text-[0.84rem] text-ink">{info.registrationId}</dd></div>
        </dl>
      </Card>
    </div>
  );
}

/** Public e-certificate for one registration, which doubles as its verification page (/?sertifikat=<id>). */
export default function CertificatePage({ registrationId }: { registrationId: string }) {
  const navigateTo = useAppNavigate();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['certificate', registrationId],
    queryFn: () => fetchCertificate(registrationId),
    enabled: Boolean(registrationId),
    retry: 1
  });
  const backToForms = <Button variant="secondary" onClick={() => navigateTo('/#form')}>Ke halaman formulir</Button>;

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6 px-4 pb-24 pt-10 md:px-6">
      <header>
        <p className="inline-flex items-center gap-1.5 text-[0.76rem] font-semibold uppercase tracking-[0.14em] text-gold-ink"><Award size={14} aria-hidden="true" />E-sertifikat</p>
        <h1 id="cert-title" className="mt-2 font-display text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-tight text-ink">
          {data?.status === 'issued' ? 'Sertifikat kehadiran' : 'E-sertifikat acara'}
        </h1>
        {data?.eventTitle && <p className="mt-2 break-words text-[1rem] text-muted">{data.eventTitle}</p>}
        {data?.status === 'issued' && <Badge tone="success" className="mt-3"><BadgeCheck size={14} aria-hidden="true" />Terverifikasi oleh Bapekkris</Badge>}
      </header>

      {isLoading && <div aria-busy="true" aria-label="Memuat sertifikat" className="flex flex-col gap-3"><Skeleton className="h-16" /><Skeleton className="aspect-[1.414] w-full" /></div>}
      {isError && <EmptyState icon={<AlertCircle size={22} aria-hidden="true" />} title="Sertifikat belum bisa dimuat" description="Periksa koneksi internet Anda, lalu coba lagi."
        action={<Button onClick={() => refetch()}>Coba lagi</Button>} />}
      {!isLoading && !isError && !data && <EmptyState icon={<AlertCircle size={22} aria-hidden="true" />} title="Sertifikat tidak ditemukan" action={backToForms}
        description={<>ID <span className="break-all font-mono">{registrationId}</span> tidak terdaftar, atau pendaftarannya tidak terhubung ke acara. Periksa kembali tautan atau ID pendaftaran Anda.</>} />}
      {data?.status === 'not_enabled' && <EmptyState icon={<Lock size={22} aria-hidden="true" />} title="E-sertifikat belum dibuka" action={backToForms}
        description="Panitia belum menerbitkan e-sertifikat untuk acara ini. Silakan cek lagi nanti." />}
      {data?.status === 'not_checked_in' && <EmptyState icon={<UserCheck size={22} aria-hidden="true" />} title="Kehadiran belum tercatat" action={backToForms}
        description="E-sertifikat diberikan kepada peserta yang tercatat hadir di acara. Bila Anda hadir tetapi belum tercatat, hubungi panitia dengan menyebutkan ID pendaftaran Anda." />}
      {data?.status === 'issued' && <Issued info={data} />}
    </div>
  );
}
