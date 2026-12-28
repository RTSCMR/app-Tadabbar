import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useAccount } from '@/data/account';
import { fetchRanking } from '@/data/discussion';
import type { Standing } from '@/domain/circles';

/** The ranking of a circle you are in. Loads when the screen opens and again after your sessions reach the server. */
export function useRanking(circleId: string, joined: boolean) {
  const syncing = useAccount((s) => s.syncing);
  const [ranking, setRanking] = useState<Standing[] | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(useCallback(() => {
    if (!joined || syncing) return;
    let open = true;
    void fetchRanking(circleId).then((r) => {
      if (!open) return;
      if (r) setRanking(r);
      setFailed(!r);
    });
    return () => { open = false; };
  }, [circleId, joined, syncing]));
  return { ranking: joined ? ranking : null, failed };
}
