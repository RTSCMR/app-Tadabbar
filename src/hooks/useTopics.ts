import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { fetchTopics } from '@/data/discussion';
import type { Topic } from '@/domain/circles';

/** The open discussions of a circle you are in. Loads each time the screen opens, so coming back shows what you wrote. */
export function useTopics(circleId: string, joined: boolean) {
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(useCallback(() => {
    if (!joined) return;
    let open = true;
    void fetchTopics(circleId).then((r) => {
      if (!open) return;
      if (r) setTopics(r);
      setFailed(!r);
    });
    return () => { open = false; };
  }, [circleId, joined]));
  return { topics: joined ? topics : null, failed };
}
