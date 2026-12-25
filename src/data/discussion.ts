import type { Reply, Standing } from '@/domain/circles';
import { supabase } from './supabase';

/** Ranking, replies, reports and blocks. The rules live on the server (circle_life in supabase/migrations). */

async function read<T>(fn: string, args?: object): Promise<T[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc(fn, args);
  return error ? null : (data as T[]);
}

async function act(fn: string, args: object): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.rpc(fn, args);
  return !error;
}

export const fetchRanking = (circleId: string) => read<Standing>('circle_ranking', { p_circle: circleId });
export const fetchReplies = (stationId: string) => read<Reply>('station_replies', { p_station: stationId });

export type ReplyError = 'refused' | 'tooMany' | 'closed' | 'failed';

export async function postReply(stationId: string, text: string): Promise<ReplyError | null> {
  if (!supabase) return 'failed';
  const { error } = await supabase.rpc('post_reply', { p_station: stationId, p_text: text });
  if (!error) return null;
  if (error.message.includes('reply_refused')) return 'refused';
  if (error.message.includes('too_many_replies')) return 'tooMany';
  return error.message.includes('circle_closed') ? 'closed' : 'failed';
}

export type ReportReason = 'hurtful' | 'spoiler' | 'spam';

export const deleteReply = (id: string) => act('delete_reply', { p_reply: id });
export const agreeReply = (id: string, on: boolean) => act('agree_reply', { p_reply: id, p_on: on });
export const reportReply = (id: string, reason: ReportReason) => act('report_reply', { p_reply: id, p_reason: reason });
export const blockReader = (userId: string) => act('block_reader', { p_user: userId });
export const unblockReader = (userId: string) => act('unblock_reader', { p_user: userId });
export const fetchBlocks = () => read<{ user_id: string; name: string }>('my_blocks');
