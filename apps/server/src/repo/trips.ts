import { getPool } from "../db";
import type { TripOverrideData } from "../lib/timeline";

export interface TripOverrideRecord {
  name: string | null;
  excludedIds: string[];
}

export async function getTripOverrides(
  sessionId: string,
): Promise<Record<string, TripOverrideRecord>> {
  const { rows } = await getPool().query<{
    trip_key: string;
    name: string | null;
    excluded_ids: unknown;
  }>(
    "SELECT trip_key, name, excluded_ids FROM trip_overrides WHERE session_id = $1",
    [sessionId],
  );
  const result: Record<string, TripOverrideRecord> = {};
  for (const row of rows) {
    result[row.trip_key] = {
      name: row.name,
      excludedIds: Array.isArray(row.excluded_ids)
        ? row.excluded_ids.filter((id): id is string => typeof id === "string")
        : [],
    };
  }
  return result;
}

export async function upsertTripOverride(
  sessionId: string,
  tripKey: string,
  patch: TripOverrideData,
): Promise<TripOverrideRecord> {
  const { rows } = await getPool().query<{
    name: string | null;
    excluded_ids: unknown;
  }>(
    `INSERT INTO trip_overrides (session_id, trip_key, name, excluded_ids)
     VALUES ($1, $2, $3, COALESCE($4::jsonb, '[]'::jsonb))
     ON CONFLICT (session_id, trip_key) DO UPDATE SET
       name = COALESCE($3, trip_overrides.name),
       excluded_ids = COALESCE($4::jsonb, trip_overrides.excluded_ids),
       updated_at = now()
     RETURNING name, excluded_ids`,
    [
      sessionId,
      tripKey,
      patch.name?.trim() || null,
      patch.excludedIds ? JSON.stringify(patch.excludedIds) : null,
    ],
  );
  const row = rows[0]!;
  return {
    name: row.name,
    excludedIds: Array.isArray(row.excluded_ids)
      ? row.excluded_ids.filter((id): id is string => typeof id === "string")
      : [],
  };
}
