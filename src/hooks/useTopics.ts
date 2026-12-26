import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { fetchNotes, fetchTopics } from '@/data/discussion';

/** What members wrote in a circle you are in. Loads each time the screen opens, so coming back shows what you wrote. */
function useWritten<T>(load: (circleId: string) => Promise<T[] | null>, circleId: string, joined: boolean) {
  const [list, setList] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(useCallback(() => {
    if (!joined) return;
    let open = true;
    void load(circleId).then((r) => {
      if (!open) return;
      if (r) setList(r);
      setFailed(!r);
    });
    return () => { open = false; };
  }, [load, circleId, joined]));
  return { list: joined ? list : null, failed };
}

/** The open discussions of a circle. */
export function useTopics(circleId: string, joined: boolean) {
  const { list: topics, failed } = useWritten(fetchTopics, circleId, joined);
  return { topics, failed };
}

/** The notes its readers shared. */
export function useNotes(circleId: string, joined: boolean) {
  const { list: notes, failed } = useWritten(fetchNotes, circleId, joined);
  return { notes, failed };
}
