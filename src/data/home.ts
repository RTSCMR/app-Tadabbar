import { useEffect } from 'react';
import { create } from 'zustand';
import type { Circle } from '@/domain/circles';
import { supabase } from './supabase';

/** What the owner sends to the app from the admin panel (app_home in supabase/migrations). */
interface Home {
  announcement: { id: string; title: string; body: string; circle_id: string | null } | null;
  /** Ids of the featured circles. */
  featured: string[];
}

const FRESH_MS = 60_000;
let loadedAt = 0;

const useHomeStore = create<Home>()(() => ({ announcement: null, featured: [] }));

/** Empty until the server answers. A failed call changes nothing on screen. */
export function useHome(): Home {
  useEffect(() => {
    if (!supabase || Date.now() - loadedAt < FRESH_MS) return;
    loadedAt = Date.now();
    void supabase.rpc('app_home').then(({ data, error }) => {
      if (error || !data) loadedAt = 0;
      else useHomeStore.setState(data as Home);
    });
  }, []);
  return useHomeStore();
}

/** Featured circles first, the rest in the order they came. */
export function featuredFirst(circles: Circle[], featured: string[]): Circle[] {
  return [...circles.filter((c) => featured.includes(c.id)), ...circles.filter((c) => !featured.includes(c.id))];
}
