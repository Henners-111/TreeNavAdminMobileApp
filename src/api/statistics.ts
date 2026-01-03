import { STATISTICS_API_BASE_URL } from "@/src/config";
import { apiRequest } from "@/src/lib/http";

export type TimeRange = "24h" | "7d" | "30d" | "90d" | "365d" | "all";

export type StatisticsAggregate = {
  samples: number;
  average_distance_walked: number;
  dropped_routes: number;
  most_viewed_pois: Array<{ poiId: string; name: string; views: number }>;
  average_time_spent_per_poi: number;
  poi_skip_rate: number;
  favourite_count_per_poi: Record<string, number>;
  average_favourite_count_per_poi: number;
  top_favourite_poi: null | { poiId: string; name: string; favourites: number };
  notification_click_rate: number;
  api_response_time: number;
  application_crash_rate: number;
  geolocation_accuracy: number;
  poi_time_spent: Array<{ poi_id: string; name: string; average_minutes: number }>;
  route_skip_rate_breakdown: Array<{
    route_id: string;
    route_name: string;
    skip_rate: number;
    candidates: number;
  }>;
  last_sample_at: string | null;
};

export type RouteMetricsResponse = {
  generated_at: string;
  time_range: string | null;
  period_start: string | null;
  active_routes: number;
  route_start_count: number;
  route_completion_rate: number;
  average_time_to_complete: number;
  route_return_rate: number;
  per_route: Array<{
    route_id: string | null;
    route_name: string | null;
    active_sessions: number;
    starts: number;
    completes: number;
    drops: number;
    completion_rate: number;
    average_completion_minutes: number;
    return_rate: number;
  }>;
};

export type UserMetricsResponse = {
  generated_at: string;
  time_range: string | null;
  period_start: string | null;
  dau: number;
  wau: number;
  mau: number;
  dau_mau_ratio: number;
  new_users: Record<string, number>;
  average_routes_per_user: number;
  average_pois_per_user: number;
  user_retention_rate: number;
  totals: Record<string, number>;
};

export type LocationSample = {
  id: number;
  garden_id?: string | null;
  captured_at?: string | null;
  lat?: number | null;
  lon?: number | null;
  accuracy?: number | null;
  speed?: number | null;
  heading?: number | null;
  is_background?: boolean | null;
  sent_at?: string | null;
  inserted_at?: string | null;
};

function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === null || v === undefined || v === "") return;
    sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function statisticsRead(opts: {
  gardenId?: string | null;
  siteId?: string | null;
  timeRange?: TimeRange | null;
}) {
  return apiRequest<StatisticsAggregate>(
    `/api/statistics/read${qs({
      gardenId: opts.gardenId ?? undefined,
      siteId: opts.siteId ?? undefined,
      timeRange: opts.timeRange ?? undefined,
    })}`,
    { baseUrl: STATISTICS_API_BASE_URL }
  );
}

export async function statisticsRouteMetrics(opts: {
  gardenId?: string | null;
  siteId?: string | null;
  timeRange?: TimeRange | null;
}) {
  return apiRequest<RouteMetricsResponse>(
    `/api/statistics/route-metrics${qs({
      gardenId: opts.gardenId ?? undefined,
      siteId: opts.siteId ?? undefined,
      timeRange: opts.timeRange ?? undefined,
    })}`,
    { baseUrl: STATISTICS_API_BASE_URL }
  );
}

export async function statisticsUserMetrics(opts: {
  gardenId?: string | null;
  siteId?: string | null;
  timeRange?: TimeRange | null;
}) {
  return apiRequest<UserMetricsResponse>(
    `/api/statistics/user-metrics${qs({
      gardenId: opts.gardenId ?? undefined,
      siteId: opts.siteId ?? undefined,
      timeRange: opts.timeRange ?? undefined,
    })}`,
    { baseUrl: STATISTICS_API_BASE_URL }
  );
}

export async function statisticsLocationSamples(opts: {
  gardenId: string;
  timeRange?: TimeRange | null;
  limit?: number | null;
}) {
  return apiRequest<LocationSample[]>(
    `/api/statistics/location-samples${qs({
      gardenId: opts.gardenId,
      timeRange: opts.timeRange ?? undefined,
      limit: opts.limit ?? undefined,
    })}`,
    { baseUrl: STATISTICS_API_BASE_URL }
  );
}









