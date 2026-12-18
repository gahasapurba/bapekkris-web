import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Award, BadgeCheck, Ban, Check, CheckCircle2, Copy, FileDown, ImageDown, Lock, UserCheck } from 'lucide-react';
import { fetchCertificate, type CertificateInfo } from '../../lib/supabase';
import { fetchIssuedCertificate } from '../../lib/certificates';
import { useAppNavigate } from '../../lib/appNavigation';
import { isIssuedCertificateId, type CertificateContent } from '../../utils/issuedCertificate';
import { formatWibTimestamp } from '../../utils/dateUtils';
import { SignatureLoadError, certificateDateLine, certificateFileName, certificatePdf, drawCertificate, drawIssuedCertificate, issuedCertificateFileName, verificationUrl } from '../../utils/certificateGenerator';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../ui';

function download(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

interface CertificateDocument {
  id: string;
  draw: () => Promise<HTMLCanvasElement>;
  fileName: (ext: 'png' | 'pdf') => string;
  alt: string;
  /** Sentence under "Sertifikat sah". */
  statement: ReactNode;
  details: [label: string, value: string][];
}

function eventDocument(info: CertificateInfo): CertificateDocument {
  const attended = formatWibTimestamp(info.checkedInAt).exact;
  return {
    id: info.registrationId,
    draw: () => drawCertificate(info),
    fileName: (ext) => certificateFileName(info, ext),
    alt: `E-sertifikat kehadiran ${info.participantName} pada ${info.eventTitle}`,
    statement: <>Diterbitkan untuk <strong>{info.participantName}</strong> yang tercatat hadir pada <strong>{info.eventTitle}</strong>{attended ? <> (check-in {attended})</> : null}.</>,
    details: [['Acara', info.eventTitle], ['Waktu & tempat', certificateDateLine(info) || '—']]
  };
}

function issuedDocument(c: CertificateContent, issuedAt: string | null): CertificateDocument {
  return {
    id: c.id,
    draw: () => drawIssuedCertificate(c),
    fileName: (ext) => issuedCertificateFileName(c, ext),
    alt: `${c.heading} untuk ${c.recipientName}`,
    statement: <>{c.heading} diterbitkan untuk <strong>{c.recipientName}</strong>{c.highlight ? <> ({c.highlight})</> : null}.</>,
    details: [['Sertifikat', c.title], ['Diterbitkan', formatWibTimestamp(issuedAt).exact || '—']]
  };
}

function Issued({ doc }: { doc: CertificateDocument }) {
  const [preview, setPreview] = useState('');
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    doc.draw()
      .then((c) => { if (!cancelled) { setCanvas(c); setPreview(c.toDataURL('image/png')); } })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof SignatureLoadError
          ? 'Gambar tanda tangan belum bisa dimuat. Periksa koneksi lalu muat ulang halaman ini.'
          : 'Pratinjau sertifikat gagal dibuat di browser ini.');
      });
    return () => { cancelled = true; };
  }, [doc]);

  const savePdf = async () => {
    if (!canvas) return;
    setBusy(true);
    try {
      const url = URL.createObjectURL(await certificatePdf(canvas));
      download(url, doc.fileName('pdf'));
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setError('PDF gagal dibuat. Coba unduh sebagai PNG.');
    } finally {
      setBusy(false);
    }
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(verificationUrl(doc.id)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-3 rounded-lg border border-success-line bg-success-tint px-5 py-4">
        <CheckCircle2 size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />
        <div className="min-w-0">
          <p className="font-display text-[1.15rem] font-semibold text-ink">Sertifikat sah</p>
          <p id="cert-verified" className="mt-0.5 break-words text-[0.94rem] text-ink">
            {doc.statement}
          </p>
        </div>
      </div>
      <Card padding="none" className="flex flex-col gap-5 p-5 md:p-7">
        <div className="overflow-hidden rounded-md border border-line bg-white">
          {preview
            ? <img src={preview} alt={doc.alt} className="block h-auto w-full" />
            : <Skeleton className="aspect-[1.414] w-full" />}
        </div>
        {error && <p role="alert" className="flex items-start gap-2 rounded-md border border-danger-line bg-danger-tint px-4 py-3 text-[0.9rem] font-medium text-danger"><AlertCircle size={17} aria-hidden="true" className="mt-0.5 shrink-0" />{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="gold" onClick={savePdf} disabled={!canvas} loading={busy} icon={<FileDown size={17} aria-hidden="true" />}>Unduh PDF</Button>
          <Button variant="secondary" onClick={() => { if (preview) download(preview, doc.fileName('png')); }} disabled={!preview} icon={<ImageDown size={17} aria-hidden="true" />}>Unduh PNG</Button>
          <Button variant="ghost" onClick={copyLink} icon={copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}>{copied ? 'Tautan tersalin' : 'Salin tautan verifikasi'}</Button>
        </div>
        <dl className="m-0 grid gap-3 text-[0.9rem] sm:grid-cols-3">
          {doc.details.map(([label, value]) => <div key={label} className="min-w-0"><dt className="font-semibold text-muted">{label}</dt><dd className="m-0 break-words font-semibold text-ink">{value}</dd></div>)}
          <div className="min-w-0"><dt className="font-semibold text-muted">ID sertifikat</dt><dd className="m-0 break-all font-mono text-[0.84rem] text-ink">{doc.id}</dd></div>
        </dl>
      </Card>
    </div>
  );
}

/** Public e-certificate and its verification page (/?sertifikat=<id>): of an event registration, or one issued by an admin (crt-…). */
export default function CertificatePage({ registrationId }: { registrationId: string }) {
  const navigateTo = useAppNavigate();
  const byAdmin = isIssuedCertificateId(registrationId);
  const event = useQuery({
    queryKey: ['certificate', registrationId],
    queryFn: () => fetchCertificate(registrationId),
    enabled: Boolean(registrationId) && !byAdmin,
    retry: 1
  });
  const issued = useQuery({
    queryKey: ['issued-certificate', registrationId],
    queryFn: () => fetchIssuedCertificate(registrationId),
    enabled: byAdmin,
    retry: 1
  });
  const { isLoading, isError, refetch } = byAdmin ? issued : event;
  const data = byAdmin ? null : event.data;
  const certificate = byAdmin ? issued.data : null;
  const doc = useMemo(
    () => (data?.status === 'issued' ? eventDocument(data) : certificate?.status === 'issued' ? issuedDocument(certificate.certificate, certificate.issuedAt) : null),
    [data, certificate]
  );
  const backToForms = <Button variant="secondary" onClick={() => navigateTo('/#form')}>Ke halaman formulir</Button>;
  const backHome = <Button variant="secondary" onClick={() => navigateTo('/')}>Ke beranda</Button>;

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6 px-4 pb-24 pt-10 md:px-6">
      <header>
        <p className="inline-flex items-center gap-1.5 text-[0.76rem] font-semibold uppercase tracking-[0.14em] text-gold-ink"><Award size={14} aria-hidden="true" />E-sertifikat</p>
        <h1 id="cert-title" className="mt-2 font-display text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-tight text-ink">
          {data?.status === 'issued' ? 'Sertifikat kehadiran' : certificate?.status === 'issued' ? certificate.certificate.heading : byAdmin ? 'E-sertifikat' : 'E-sertifikat acara'}
        </h1>
        {(data?.eventTitle || certificate?.certificate.title) && <p className="mt-2 break-words text-[1rem] text-muted">{data?.eventTitle || certificate?.certificate.title}</p>}
        {doc && <Badge tone="success" className="mt-3"><BadgeCheck size={14} aria-hidden="true" />Terverifikasi oleh Bapekkris</Badge>}
      </header>

      {isLoading && <div aria-busy="true" aria-label="Memuat sertifikat" className="flex flex-col gap-3"><Skeleton className="h-16" /><Skeleton className="aspect-[1.414] w-full" /></div>}
      {isError && <EmptyState icon={<AlertCircle size={22} aria-hidden="true" />} title="Sertifikat belum bisa dimuat" description="Periksa koneksi internet Anda, lalu coba lagi."
        action={<Button onClick={() => refetch()}>Coba lagi</Button>} />}
      {!isLoading && !isError && !data && !certificate && <EmptyState icon={<AlertCircle size={22} aria-hidden="true" />} title="Sertifikat tidak ditemukan" action={byAdmin ? backHome : backToForms}
        description={<>ID <span className="break-all font-mono">{registrationId}</span> {byAdmin ? 'tidak terdaftar. Periksa kembali tautan atau pindai ulang QR di sertifikat.' : 'tidak terdaftar, atau pendaftarannya tidak terhubung ke acara. Periksa kembali tautan atau ID pendaftaran Anda.'}</>} />}
      {certificate?.status === 'revoked' && <EmptyState icon={<Ban size={22} aria-hidden="true" />} title="Sertifikat sudah dicabut" action={backHome}
        description={<>Sertifikat ini tidak berlaku lagi. Bila menurut Anda ini keliru, hubungi pengurus Bapekkris dengan menyebutkan ID <span className="break-all font-mono">{registrationId}</span>.</>} />}
      {data?.status === 'not_enabled' && <EmptyState icon={<Lock size={22} aria-hidden="true" />} title="E-sertifikat belum dibuka" action={backToForms}
        description="Panitia belum menerbitkan e-sertifikat untuk acara ini. Silakan cek lagi nanti." />}
      {data?.status === 'not_checked_in' && <EmptyState icon={<UserCheck size={22} aria-hidden="true" />} title="Kehadiran belum tercatat" action={backToForms}
        description="E-sertifikat diberikan kepada peserta yang tercatat hadir di acara. Bila Anda hadir tetapi belum tercatat, hubungi panitia dengan menyebutkan ID pendaftaran Anda." />}
      {doc && <Issued doc={doc} />}
    </div>
  );
}
