import { useState } from 'react';
import { Award, Check, Share2 } from 'lucide-react';
import { certificateUrl } from '../../lib/appNavigation';
import { verificationUrl } from '../../utils/certificateLink';
import { Button, ButtonLink } from '../../ui';

/** Forms without status tracking have no "Cek status", so this link is the participant's only way to the e-certificate. */
export default function CertificateLinkCard({ registrationId }: { registrationId: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(verificationUrl(registrationId)); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* clipboard blocked: the link can still be opened */ }
  };
  return (
    <div className="w-full max-w-xl rounded-lg border border-gold-line bg-gold-tint px-5 py-4 text-left text-[0.9rem] text-ink">
      <p className="m-0 font-semibold">Simpan tautan e-sertifikat Anda</p>
      <p className="m-0 mt-1">Setelah kehadiran Anda tercatat, e-sertifikat bisa diunduh lewat tautan pribadi ini. Formulir ini tidak memakai Cek status, jadi simpan tautannya sekarang.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={copy} icon={copied ? <Check size={14} aria-hidden="true" /> : <Share2 size={14} aria-hidden="true" />}>{copied ? 'Tautan tersalin' : 'Salin tautan'}</Button>
        <ButtonLink size="sm" variant="secondary" href={certificateUrl(registrationId)} target="_blank" rel="noopener noreferrer" icon={<Award size={14} aria-hidden="true" />}>Buka e-sertifikat</ButtonLink>
      </div>
    </div>
  );
}
