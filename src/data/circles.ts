import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { create } from 'zustand';
import type { Circle, Station } from '@/domain/circles';
import { supabase } from './supabase';

const CACHE = 'tadabbar-circles';
/** Screens that open within this time share one request. */
const FRESH_MS = 60_000;

interface CirclesState {
  circles: Circle[] | null;
  /** The last request failed. Older circles may still be showing. */
  failed: boolean;
  loadedAt: number;
}

export const useCirclesStore = create<CirclesState>()(() => ({ circles: null, failed: false, loadedAt: 0 }));

let running: Promise<void> | null = null;

export function loadCircles(force = false): Promise<void> {
  const client = supabase;
  if (!client) return Promise.resolve();
  if (!force && Date.now() - useCirclesStore.getState().loadedAt < FRESH_MS) return Promise.resolve();
  // Joining or signing in changes the answer, so a request already on its way is not enough.
  if (force && running) return running.then(() => loadCircles(true));
  running ??= (async () => {
    if (!useCirclesStore.getState().circles) {
      const saved = await AsyncStorage.getItem(CACHE).catch(() => null);
      if (saved) useCirclesStore.setState({ circles: JSON.parse(saved) as Circle[] });
    }
    const { data, error } = await client.rpc('app_circles');
    if (error) {
      useCirclesStore.setState({ failed: true });
      return;
    }
    const circles = data as Circle[];
    useCirclesStore.setState({ circles, failed: false, loadedAt: Date.now() });
    AsyncStorage.setItem(CACHE, JSON.stringify(circles)).catch(() => {});
  })().finally(() => { running = null; });
  return running;
}

/** Public circles and the reader's private ones, loaded when a screen that shows them opens. */
export function useCircles() {
  useEffect(() => { void loadCircles(); }, []);
  return useCirclesStore();
}

export async function fetchStations(circleId: string): Promise<Station[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('circle_stations_for', { p_circle: circleId });
  return error ? null : (data as Station[]);
}

/** The circle behind an invite link. 'missing': the code is wrong, or the circle ended. */
export async function fetchInvite(code: string): Promise<Circle | 'missing' | 'failed'> {
  if (!supabase) return 'failed';
  const { data, error } = await supabase.rpc('circle_invite', { p_code: code });
  if (error) return 'failed';
  return (data as Circle[])[0] ?? 'missing';
}
