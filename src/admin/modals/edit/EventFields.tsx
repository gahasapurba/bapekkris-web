import { useEffect, useMemo } from 'react';
import { AlertCircle, ImageIcon, Trash2 } from 'lucide-react';
import { formatWibEventRange, toDatetimeLocalValue } from '../../../utils/dateUtils';
import { connectedEventOfForm } from '../../../utils/eventDay';
import { Button, Field, Input, Select, Textarea } from '../../../ui';
import { EVENT_CATEGORIES } from '../../adminConstants';
import { CheckField, FileButton, Switch } from '../../AdminUi';
import { useEditBinding } from './useEditBinding';

const ORDER_ERROR = 'Tanggal & jam mulai tidak boleh melebihi tanggal & jam berakhir.';
const numberOrBlank = (v: string) => (v === '' ? '' : Number(v));

const SIGNATURE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const SIGNATURE_MAX_BYTES = 2 * 1024 * 1024;

/** E-certificate of the event: on/off, "pakai / tanpa tanda tangan", the signature image (uploaded on save) and the signer. */
function CertificateFields() {
  const { bind, editingItem, forms, item, set, setEditModalError, setEditingItem } = useEditBinding();
  const pending = editingItem.pendingSignature || null;
  const withSignature = item.certificateWithSignature !== false;
  const preview = useMemo(() => (pending ? URL.createObjectURL(pending) : ''), [pending]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview || item.certificateSignatureUrl || '';
  const untrackedForm = forms.find((f) => f.requiresTracking === false && connectedEventOfForm(f, [{ id: item.id }]));
  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!SIGNATURE_TYPES.includes(file.type)) { setEditModalError('Gambar tanda tangan harus PNG, JPG, atau WebP'); return; }
    if (file.size > SIGNATURE_MAX_BYTES) { setEditModalError('Gambar tanda tangan maksimal 2 MB'); return; }
    setEditModalError('');
    setEditingItem({ ...editingItem, pendingSignature: file });
  };
  const clear = () => (pending ? setEditingItem({ ...editingItem, pendingSignature: null }) : set({ certificateSignatureUrl: '' }));

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface p-4">
      <legend className="px-1 text-[0.88rem] font-semibold text-ink">E-sertifikat</legend>
      <CheckField checked={Boolean(item.certificateEnabled)} onChange={(checked) => set({ certificateEnabled: checked })} label="Terbitkan e-sertifikat"
        description="Peserta yang tercatat hadir bisa mengunduh sertifikat (PDF/PNG) dari Cek status pendaftaran. Sertifikat memuat QR verifikasi." />
      {item.certificateEnabled && (
        <>
          {untrackedForm && (
            <div className="flex items-start gap-3 rounded-md border border-gold-line bg-gold-tint px-4 py-3 text-[0.86rem] text-ink">
              <AlertCircle size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-gold-ink" />
              <div>
                <p className="m-0 font-semibold">Pelacakan status formulir dimatikan</p>
                <p className="m-0 mt-0.5">Peserta “{untrackedForm.title}” tidak bisa mencari sertifikatnya lewat Cek status. Tautan sertifikat hanya tampil sekali setelah mendaftar; bila hilang, kirimkan dari daftar Check-in. Nyalakan pelacakan status di formulir agar peserta bisa mencarinya sendiri.</p>
              </div>
            </div>
          )}
          <Field label="Tanda tangan di sertifikat"
            hint={withSignature ? 'Gambar tanda tangan dicetak di atas garis. Tanpa gambar, garis dibiarkan kosong untuk ditandatangani manual.' : 'Tanpa garis tanda tangan. Keaslian dibuktikan lewat QR verifikasi.'}>
            <Select id="edit-ev-cert-mode" value={withSignature ? 'with' : 'without'} onChange={(e) => set({ certificateWithSignature: e.target.value === 'with' })}>
              <option value="with">Pakai tanda tangan</option>
              <option value="without">Tanpa tanda tangan</option>
            </Select>
          </Field>
          {withSignature && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                {shown && <img src={shown} alt="Pratinjau tanda tangan" className="h-16 w-40 rounded-md border border-line bg-white object-contain p-1" />}
                <FileButton icon={<ImageIcon size={15} aria-hidden="true" />} accept={SIGNATURE_TYPES.join(',')} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }}>
                  {shown ? 'Ganti gambar tanda tangan' : 'Unggah gambar tanda tangan'}
                </FileButton>
                {shown && <Button size="sm" variant="ghost" onClick={clear} icon={<Trash2 size={15} aria-hidden="true" />}>{pending ? 'Batalkan gambar baru' : 'Hapus gambar'}</Button>}
              </div>
              <p className="m-0 text-[0.82rem] text-muted">
                {pending ? <>Gambar baru <strong>{pending.name}</strong> diunggah saat Anda menyimpan perubahan. </> : null}
                PNG, JPG, atau WebP, maksimal 2 MB. Pakai hanya dengan izin pemilik tanda tangan, karena gambarnya bisa dilihat siapa pun yang membuka sertifikat.
              </p>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={withSignature ? 'Nama penanda tangan' : 'Nama penerbit'} hint="Kosongkan untuk memakai “Bapekkris”">
              <Input maxLength={80} {...bind('certificateSignerName')} />
            </Field>
            <Field label={withSignature ? 'Jabatan penanda tangan' : 'Jabatan atau unit penerbit'} hint="Mis. Ketua Bapekkris">
              <Input maxLength={80} {...bind('certificateSignerTitle')} />
            </Field>
          </div>
        </>
      )}
    </fieldset>
  );
}

/** Fields of the edit dialog for `event` items. */
export default function EventFields() {
  const { activeTenure, bind, divisions, item, set, setEditModalError, tenures } = useEditBinding();
  const start = toDatetimeLocalValue(item.startDate);
  const end = toDatetimeLocalValue(item.endDate);
  const orderInvalid = Boolean(start && end && start > end);
  const tenureId = item.tenureId || activeTenure?.id || '';
  const tenureDivisions = divisions.filter((d) => d.tenureId === tenureId);
  const category = item.kategori || item.category || item.badge || '';
  const customCategory = category && !EVENT_CATEGORIES.includes(category);

  const setSchedule = (nextStart: string, nextEnd: string) => {
    const s = toDatetimeLocalValue(nextStart);
    const e = toDatetimeLocalValue(nextEnd);
    setEditModalError(s && e && s > e ? ORDER_ERROR : '');
    set({ startDate: nextStart, endDate: nextEnd, date: formatWibEventRange(nextStart, nextEnd || nextStart) });
  };

  return (
    <div className="flex flex-col gap-4">
      <Field label="Nama acara" required><Input id="edit-ev-title" {...bind('title')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mulai (WIB)" required error={orderInvalid ? ORDER_ERROR : undefined}>
          <Input type="datetime-local" value={start} max={end || undefined} onChange={(e) => setSchedule(e.target.value, item.endDate || '')} />
        </Field>
        <Field label="Selesai (WIB)" required>
          <Input type="datetime-local" value={end} min={start || undefined} onChange={(e) => setSchedule(item.startDate || e.target.value, e.target.value)} />
        </Field>
      </div>
      <p className="m-0 rounded-md border border-info-line bg-info-tint px-3.5 py-2 text-[0.84rem] text-ink">
        Tampil di web sebagai <strong>{formatWibEventRange(item.startDate, item.endDate, item.date || 'belum ditentukan')}</strong>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Periode">
          <Select value={tenureId} onChange={(e) => {
            const next = e.target.value;
            const keep = divisions.some((d) => d.tenureId === next && d.id === item.divisionId);
            set({ tenureId: next, divisionId: keep ? item.divisionId : '', divisionName: keep ? item.divisionName : '' });
          }}>
            {tenures.map((t) => <option key={t.id} value={t.id}>{t.title || t.code} ({t.code})</option>)}
          </Select>
        </Field>
        <Field label="Divisi penyelenggara" error={tenureDivisions.length === 0 ? 'Periode ini belum memiliki divisi. Buat dulu di tab Divisi.' : undefined}>
          <Select value={item.divisionId || ''} disabled={tenureDivisions.length === 0} onChange={(e) => {
            const division = tenureDivisions.find((d) => d.id === e.target.value);
            set({ divisionId: e.target.value, divisionName: division?.name || item.divisionName || '' });
          }}>
            <option value="">Pilih divisi</option>
            {tenureDivisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={item.status || 'Upcoming'} onChange={(e) => set({ status: e.target.value })}>
            <option value="Upcoming">Akan datang</option>
            <option value="Ongoing">Sedang berjalan</option>
            <option value="Completed">Selesai</option>
          </Select>
        </Field>
        <Field label="Estimasi RAB (Rp)" required>
          <Input type="number" min="0" placeholder="Contoh: 15000000" value={item.totalRab ?? ''} onChange={(e) => set({ totalRab: numberOrBlank(e.target.value) })} />
        </Field>
        <Field label="Lokasi"><Input {...bind('location')} /></Field>
        <Field label="Sasaran peserta">
          <Input placeholder="Contoh: 150+ jemaat" value={item.peserta ?? item.kpi ?? ''} onChange={(e) => set({ peserta: e.target.value, kpi: e.target.value })} />
        </Field>
        <Field label="Target jumlah hadir (orang)" hint="Opsional; tampil di statistik acara">
          <Input type="number" min="1" placeholder="Contoh: 150" value={item.attendanceTarget ?? ''} onChange={(e) => set({ attendanceTarget: e.target.value === '' ? null : Number(e.target.value) })} />
        </Field>
      </div>

      <Field label="Kategori" required>
        <Select value={category} onChange={(e) => set({ kategori: e.target.value, category: e.target.value, badge: e.target.value })}>
          <option value="">Pilih kategori</option>
          {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          {customCategory && <option value={category}>{category}</option>}
        </Select>
      </Field>
      <Field label="Deskripsi"><Textarea rows={3} {...bind('description')} /></Field>

      <CheckField checked={Boolean(item.isLimited)} onChange={(checked) => set({ isLimited: checked })}
        label="Batasi kuota RSVP" description="RSVP ditutup otomatis ketika jumlah pendaftar mencapai batas." />
      {item.isLimited && (
        <Field label="Kuota maksimal" required className="ml-6 max-w-xs">
          <Input type="number" min="1" placeholder="Contoh: 100" value={item.maxQuota ?? ''} onChange={(e) => set({ maxQuota: numberOrBlank(e.target.value) })} />
        </Field>
      )}

      <CertificateFields />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3">
        <div className="min-w-0">
          <p className="m-0 text-[0.88rem] font-semibold text-ink">{item.isPublic ? 'Tampil di web publik' : 'Draf (hanya terlihat di Admin Portal)'}</p>
          <p className="m-0 text-[0.82rem] text-muted">Acara draf tidak terlihat oleh pengunjung.</p>
        </div>
        <Switch checked={Boolean(item.isPublic)} onChange={(checked) => set({ isPublic: checked })} label="Publikasikan acara di situs" />
      </div>
    </div>
  );
}
