// Pulse survey: anonymous 0–10 surveys. Visitors answer through the submit_pulse RPC; super admins manage and read.

import { useQuery } from '@tanstack/react-query';
import { RpcError, supabase } from './supabase';
import type { Tables } from '../types/database';

export interface PulseSurvey {
  id: string;
  title: string;
  question: string;
  commentPrompt: string;
  isOpen: boolean;
  closesAt: string | null;
  createdAt: string;
}

export interface PulseResponse {
  id: number;
  surveyId: string;
  score: number;
  comment: string;
  divisionId: string | null;
  createdAt: string;
}

const fromDb = (r: Tables<'pulse_surveys'>): PulseSurvey => ({
  id: r.id, title: r.title, question: r.question, commentPrompt: r.comment_prompt, isOpen: r.is_open, closesAt: r.closes_at, createdAt: r.created_at
});

/** Surveys visible to the caller: open ones for visitors, all for super admins. Newest first. */
export async function fetchPulseSurveys(): Promise<PulseSurvey[]> {
  const { data, error } = await supabase.from('pulse_surveys').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Gagal memuat survei: ${error.message}`);
  return (data || []).map(fromDb);
}

/** Creates or updates a survey (super admin). */
export async function savePulseSurvey(s: Omit<PulseSurvey, 'createdAt'> & { createdAt?: string }): Promise<PulseSurvey> {
  const row = {
    id: s.id, title: s.title.trim(), question: s.question.trim(), comment_prompt: s.commentPrompt.trim(),
    is_open: s.isOpen, closes_at: s.closesAt || null, updated_at: new Date().toISOString()
  };
  const { data, error } = await supabase.from('pulse_surveys').upsert(row).select('*');
  if (error) throw new Error(`Gagal menyimpan survei: ${error.message}`);
  const saved = data?.[0];
  return fromDb({ ...row, ...saved, created_at: saved?.created_at || s.createdAt || row.updated_at });
}

export async function deletePulseSurvey(id: string): Promise<void> {
  const { error } = await supabase.from('pulse_surveys').delete().eq('id', id);
  if (error) throw new Error(`Gagal menghapus survei: ${error.message}`);
}

/** All answers (super admin). The respondent key is never selected (no column grant). */
export async function fetchPulseResponses(): Promise<PulseResponse[]> {
  const out: PulseResponse[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('pulse_responses').select('id, survey_id, score, comment, division_id, created_at')
      .order('id', { ascending: true }).range(from, from + 999);
    if (error) throw new Error(`Gagal memuat jawaban survei: ${error.message}`);
    out.push(...(data || []).map((r) => ({ id: Number(r.id), surveyId: r.survey_id, score: Number(r.score), comment: r.comment || '', divisionId: r.division_id, createdAt: r.created_at })));
    if (!data || data.length < 1000) return out;
  }
}

const DEVICE_ID_KEY = 'bapekkris_device_id';
const randomId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

/** Random id of this browser; the database only keeps a hash of it per survey, to refuse a second answer. */
export function getDeviceId(): string {
  try {
    const stored = localStorage.getItem(DEVICE_ID_KEY);
    if (stored && stored.length >= 8) return stored;
    const id = randomId();
    localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return randomId();
  }
}

export async function submitPulse(surveyId: string, score: number, comment: string, divisionId: string | null): Promise<void> {
  const { error } = await supabase.rpc('submit_pulse', { p_survey_id: surveyId, p_score: score, p_comment: comment, p_division_id: divisionId, p_device_id: getDeviceId() });
  if (!error) return;
  const [code, detail] = String(error.message || '').split(':');
  throw new RpcError(code, detail, error.message);
}

export function useOpenPulseSurveys() {
  return useQuery({ queryKey: ['pulse-surveys'], queryFn: fetchPulseSurveys, staleTime: 60_000, retry: 1 });
}
