// Form and list pieces for CertificatesTab in this site's style. cnt-it-apd-web has its own kit.tsx with the same names.
import type { ChangeEvent, ReactNode } from 'react';
import { Badge, Field, Input, Select, Textarea, useFeedback } from '../../ui';
import { AdminEmpty, AdminPanel, FileButton } from '../AdminUi';
export { formatWaPhone } from '../adminConstants';
export { Button, ButtonLink, cn } from '../../ui';
export { AdminEmpty as Empty };

export const STRONG = 'font-semibold';
export const BOX = 'rounded-md';

export function Panel({ id, title, description, actions, children }: { id: string; title: string; description: string; actions: ReactNode; children: ReactNode }) {
  return <div id={id}><AdminPanel title={title} description={description} actions={actions}>{children}</AdminPanel></div>;
}

interface FieldProps { id: string; label: string; hint?: ReactNode; required?: boolean; value: string; onChange: (v: string) => void; maxLength?: number; placeholder?: string; className?: string }
export function TextField({ id, label, hint, required, value, onChange, className, ...rest }: FieldProps) {
  return <Field label={label} hint={hint} required={required} className={className}><Input id={id} value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>;
}
export function AreaField({ id, label, hint, required, value, onChange, rows = 2, className, ...rest }: FieldProps & { rows?: number }) {
  return <Field label={label} hint={hint} required={required} className={className}><Textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>;
}
export function SelectField({ id, label, hint, value, onChange, children, className }: Pick<FieldProps, 'id' | 'label' | 'hint' | 'value' | 'onChange' | 'className'> & { children: ReactNode }) {
  return <Field label={label} hint={hint} className={className}><Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>{children}</Select></Field>;
}
/** Input inside a list row, named for screen readers only. */
export function RowInput({ label, value, onChange, maxLength, disabled }: { label: string; value: string; onChange: (v: string) => void; maxLength: number; disabled?: boolean }) {
  return <Input aria-label={label} value={value} maxLength={maxLength} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="min-w-0 text-[0.9rem]" />;
}
export function FilePick({ label, icon, onChange }: { label: string; icon: ReactNode; onChange: (e: ChangeEvent<HTMLInputElement>) => void }) {
  return <FileButton icon={icon} accept="image/png,image/jpeg,image/webp" onChange={onChange}>{label}</FileButton>;
}
export function Tag({ tone, children }: { tone: 'success' | 'neutral' | 'danger'; children: ReactNode }) {
  return <Badge tone={tone}>{children}</Badge>;
}
export function ErrorNote({ children }: { children: ReactNode }) {
  return <p role="alert" className="m-0 rounded-md border border-danger-line bg-danger-tint px-4 py-3 text-[0.9rem] font-medium text-danger">{children}</p>;
}

interface Ask { title: string; message: string; confirmLabel: string; danger?: boolean }
/** Same shape as the CNT kit; this site renders confirmations app-wide, so there is nothing to place. */
export function useConfirm(): [(ask: Ask) => Promise<boolean>, ReactNode] {
  return [useFeedback().confirm, null];
}
