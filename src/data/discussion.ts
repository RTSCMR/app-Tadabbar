import type { Reply, Standing, Topic } from '@/domain/circles';
import { supabase } from './supabase';

/** Ranking, replies, reports and blocks. The rules live on the server (circle_life and open_discussions in supabase/migrations). */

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

/** The open discussions of a circle, latest word first. */
export const fetchTopics = (circleId: string) => read<Topic>('circle_topics', { p_circle: circleId });
/** What opened the discussion, then its replies. Empty once it is gone. */
export const fetchTopic = (topicId: string) => read<Reply>('topic_replies', { p_topic: topicId });

export type ReplyError = 'refused' | 'tooMany' | 'closed' | 'gone' | 'failed';

async function post<T>(fn: string, args: object): Promise<{ data: T } | { error: ReplyError }> {
  if (!supabase) return { error: 'failed' };
  const { data, error } = await supabase.rpc(fn, args);
  if (!error) return { data: data as T };
  if (error.message.includes('reply_refused')) return { error: 'refused' };
  if (error.message.includes('too_many_replies')) return { error: 'tooMany' };
  if (error.message.includes('topic_gone')) return { error: 'gone' };
  return { error: error.message.includes('circle_closed') ? 'closed' : 'failed' };
}

export async function postReply(stationId: string, text: string): Promise<ReplyError | null> {
  const r = await post('post_reply', { p_station: stationId, p_text: text });
  return 'error' in r ? r.error : null;
}

export async function postTopicReply(topicId: string, text: string, spoils: boolean): Promise<ReplyError | null> {
  const r = await post('post_topic_reply', { p_topic: topicId, p_text: text, p_spoils: spoils });
  return 'error' in r ? r.error : null;
}

/** Opens a discussion and gives its id. */
export const postTopic = (circleId: string, text: string, spoils: boolean) =>
  post<string>('post_topic', { p_circle: circleId, p_text: text, p_spoils: spoils });

export type ReportReason = 'hurtful' | 'spoiler' | 'spam';

export const deleteReply = (id: string) => act('delete_reply', { p_reply: id });
export const agreeReply = (id: string, on: boolean) => act('agree_reply', { p_reply: id, p_on: on });
export const reportReply = (id: string, reason: ReportReason) => act('report_reply', { p_reply: id, p_reason: reason });
export const blockReader = (userId: string) => act('block_reader', { p_user: userId });
export const unblockReader = (userId: string) => act('unblock_reader', { p_user: userId });
export const fetchBlocks = () => read<{ user_id: string; name: string }>('my_blocks');
