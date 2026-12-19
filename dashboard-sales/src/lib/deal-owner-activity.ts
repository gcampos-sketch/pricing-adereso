export const DEAL_ACTIVITY_BATCH_SIZE = 30;

export type DealOwnerActivity = {
  emails: number | null;
  whatsapp: number | null;
  calls: number | null;
  latestAt: number | null;
};

export function ownerActivityTotal(activity: DealOwnerActivity | undefined): number | null {
  if (!activity || activity.emails === null || activity.whatsapp === null || activity.calls === null) return null;
  return activity.emails + activity.whatsapp + activity.calls;
}

/** Count registered events assigned to the exact current HubSpot deal owner. */
export function summarizeOwnerChannel<T extends Record<string, string | null | undefined>>(
  activityIds: readonly string[],
  records: ReadonlyMap<string, T>,
  ownerId: string,
  included: (record: T) => boolean | null,
) {
  let count = 0;
  let latestAt = 0;
  let completeDates = true;
  for (const id of new Set(activityIds)) {
    const record = records.get(id);
    if (!record) return null;
    if (record["hubspot_owner_id"] !== ownerId) continue;
    const include = included(record);
    if (include === null) return null;
    if (!include) continue;
    count++;
    const timestamp = Date.parse(record["hs_timestamp"] ?? "");
    if (Number.isFinite(timestamp)) latestAt = Math.max(latestAt, timestamp);
    else completeDates = false;
  }
  return { count, latestAt, completeDates };
}
