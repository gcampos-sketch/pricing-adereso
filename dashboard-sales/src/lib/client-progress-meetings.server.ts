import { readClientProgress } from './client-progress.server';
import { readDealActivityChannel } from './deal-activity-analysis.server';
import { getCached, TTL_DEALS } from './hubspot.server';

export function readClientProgressMeetings() {
  return getCached('client-progress-meetings/v1', TTL_DEALS, async () => {
    const report = await readClientProgress();
    const history = await readDealActivityChannel('meetings', report.projects, new Map());
    const unverified = new Set([...history.unavailable, ...history.undated]);
    const now = Date.now();
    return Object.fromEntries(report.projects.map(({ id }) => {
      if (unverified.has(id)) return [id, { state: 'unverified' as const }];
      let latest = 0;
      for (const meeting of history.events[id] ?? []) {
        if (meeting.counted && meeting.at <= now && meeting.at > latest) latest = meeting.at;
      }
      return latest
        ? [id, { state: 'dated' as const, at: latest }] as const
        : [id, { state: 'missing' as const }] as const;
    }));
  });
}
