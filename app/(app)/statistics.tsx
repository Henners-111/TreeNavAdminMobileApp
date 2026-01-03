import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { Screen } from "@/src/components/Screen";
import { Chip } from "@/src/components/Chip";
import { SegmentedControl } from "@/src/components/SegmentedControl";
import { theme } from "@/src/theme/theme";
import { getSelectedSiteId } from "@/src/lib/secureStore";
import type { TimeRange, RouteMetricsResponse, StatisticsAggregate, UserMetricsResponse } from "@/src/api/statistics";
import {
  statisticsRead,
  statisticsRouteMetrics,
  statisticsUserMetrics,
} from "@/src/api/statistics";
import { ChartCard } from "@/src/components/charts/ChartCard";
import { BarChart } from "@/src/components/charts/BarChart";
import { DonutChart } from "@/src/components/charts/DonutChart";
import { GroupedBarChart } from "@/src/components/charts/GroupedBarChart";
import { chartColors } from "@/src/components/charts/colors";
import { HeatMapPanel } from "@/src/components/maps/HeatMapPanel";

const TIME_RANGES: Array<{ label: string; value: TimeRange }> = [
  { label: "24h", value: "24h" },
  { label: "7d", value: "7d" },
  { label: "30d", value: "30d" },
  { label: "90d", value: "90d" },
  { label: "365d", value: "365d" },
  { label: "All", value: "all" },
];

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "routes", label: "Routes" },
  { key: "pois", label: "Points of Interest" },
  { key: "heat", label: "Heat Map" },
  { key: "health", label: "System Health" },
  { key: "users", label: "User Metrics" },
] as const;

type StatsTabKey = (typeof TABS)[number]["key"];

function fmt(n: number | null | undefined, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  return Number(n).toFixed(digits);
}

function fmtInt(n: number | null | undefined) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  return String(Math.round(Number(n)));
}

export default function StatisticsScreen() {
  const params = useLocalSearchParams<{ gardenId?: string; siteId?: string; timeRange?: string }>();

  const [gardenId, setGardenId] = useState<string>("");
  const [siteId, setSiteId] = useState<string>("");
  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  const [tab, setTab] = useState<StatsTabKey>("overview");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [aggregate, setAggregate] = useState<StatisticsAggregate | null>(null);
  const [routeMetrics, setRouteMetrics] = useState<RouteMetricsResponse | null>(null);
  const [userMetrics, setUserMetrics] = useState<UserMetricsResponse | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const fromParamsGardenId = (params.gardenId ?? "").trim();
      const fromParamsSiteId = (params.siteId ?? "").trim();
      const fromParamsTime = (params.timeRange ?? "").trim().toLowerCase();

      const savedGarden = ((await getSelectedSiteId()) ?? "").trim();

      if (!alive) return;
      setGardenId(fromParamsGardenId || savedGarden || "");
      setSiteId(fromParamsSiteId || "");
      if (["24h", "7d", "30d", "90d", "365d", "all"].includes(fromParamsTime)) {
        setTimeRange(fromParamsTime as TimeRange);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectiveGardenId = gardenId.trim();
  const effectiveSiteId = siteId.trim();

  async function load() {
    if (!effectiveGardenId) {
      setError("Please enter a gardenId (site id).");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [a, r, u] = await Promise.all([
        statisticsRead({ gardenId: effectiveGardenId, siteId: effectiveSiteId || null, timeRange }),
        statisticsRouteMetrics({ gardenId: effectiveGardenId, siteId: effectiveSiteId || null, timeRange }),
        statisticsUserMetrics({ gardenId: effectiveGardenId, siteId: effectiveSiteId || null, timeRange }),
      ]);
      setAggregate(a);
      setRouteMetrics(r);
      setUserMetrics(u);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load statistics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Auto-load once we have a gardenId.
    if (effectiveGardenId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveGardenId, effectiveSiteId, timeRange]);

  const subtitle = useMemo(() => {
    if (loading) return "Loading analytics…";
    if (error) return "Couldn’t load analytics";
    if (!aggregate) return "Select a gardenId + time range";
    return aggregate.last_sample_at ? `Last sample: ${aggregate.last_sample_at}` : "No samples yet";
  }, [aggregate, error, loading]);

  const mostViewedBars = useMemo(() => {
    const mv = aggregate?.most_viewed_pois ?? [];
    return mv.slice(0, 10).map((x) => ({ label: x.name || x.poiId, value: Number(x.views ?? 0) }));
  }, [aggregate]);

  const favouritesBars = useMemo(() => {
    const fav = aggregate?.favourite_count_per_poi ?? {};
    return Object.entries(fav)
      .map(([k, v]) => ({ label: k, value: Number(v ?? 0) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [aggregate]);

  const timeSpentSlices = useMemo(() => {
    const pts = aggregate?.poi_time_spent ?? [];
    const top = pts.slice(0, 6);
    const rest = pts.slice(6);
    const restSum = rest.reduce((s, x) => s + Number(x.average_minutes ?? 0), 0);

    const slices = top.map((x, i) => ({
      label: x.name || x.poi_id,
      value: Number(x.average_minutes ?? 0),
      color: chartColors[i % chartColors.length],
    }));

    if (restSum > 0) slices.push({ label: "Other", value: restSum, color: "#94A3B8" });
    return slices.filter((s) => s.value > 0);
  }, [aggregate]);

  const routePerformanceGroups = useMemo(() => {
    const per = routeMetrics?.per_route ?? [];
    return per.slice(0, 10).map((r) => ({
      label: r.route_name ?? r.route_id ?? "Route",
      values: { starts: r.starts, completes: r.completes, drops: r.drops },
    }));
  }, [routeMetrics]);

  const routeSkipBars = useMemo(() => {
    const rows = aggregate?.route_skip_rate_breakdown ?? [];
    return rows.slice(0, 12).map((r) => ({ label: r.route_name || r.route_id, value: Number(r.skip_rate ?? 0) }));
  }, [aggregate]);

  return (
    <Screen style={{ paddingTop: 6 }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Statistics</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <Pressable onPress={load} style={styles.refreshBtn} disabled={loading}>
            <Feather name="refresh-cw" size={16} color={theme.colors.text} />
            <Text style={styles.refreshText}>{loading ? "Loading…" : "Refresh"}</Text>
          </Pressable>
        </View>

        <View style={styles.filtersCard}>
          <View style={styles.filtersHeader}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={styles.filtersIcon}>
                <Feather name="sliders" size={14} color={theme.colors.primary} />
              </View>
              <Text style={styles.filtersTitle}>Filters</Text>
            </View>
          </View>

          <Text style={styles.fieldLabel}>gardenId</Text>
          <TextInput
            value={gardenId}
            onChangeText={setGardenId}
            placeholder="e.g. main_location_id"
            placeholderTextColor={theme.colors.muted}
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>siteId (optional)</Text>
          <TextInput
            value={siteId}
            onChangeText={setSiteId}
            placeholder="Filter to a POI / site id"
            placeholderTextColor={theme.colors.muted}
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>timeRange</Text>
          <SegmentedControl
            value={timeRange}
            options={TIME_RANGES.map((t) => ({ key: t.value, label: t.label }))}
            onChange={setTimeRange}
          />

          {!!error && <Text style={styles.error}>{error}</Text>}
        </View>

        <View style={{ marginTop: 12 }}>
          <SegmentedControl
            value={tab}
            options={TABS.map((t) => ({ key: t.key, label: t.label }))}
            onChange={setTab}
          />
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        )}

        {tab === "overview" && aggregate && (
          <>
            <Text style={styles.sectionTitle}>Overview</Text>
            <View style={styles.grid}>
              <StatCard label="Samples" value={fmtInt(aggregate.samples)} />
              <StatCard label="Avg distance (km)" value={fmt(aggregate.average_distance_walked)} />
              <StatCard label="Avg time / POI (min)" value={fmt(aggregate.average_time_spent_per_poi)} />
              <StatCard label="Dropped routes" value={fmtInt(aggregate.dropped_routes)} />
              <StatCard label="POI skip rate (%)" value={fmt(aggregate.poi_skip_rate)} />
              <StatCard label="Avg favourites / POI" value={fmt(aggregate.average_favourite_count_per_poi)} />
            </View>

            <ChartCard title="Most Viewed POIs" subtitle="POIs triggering the most interactions.">
              <BarChart data={mostViewedBars} color="#2563EB" />
            </ChartCard>

            <ChartCard title="Average Time Spent by POI" subtitle="Distribution of user dwell time in minutes.">
              <View style={{ alignItems: "center" }}>
                <DonutChart data={timeSpentSlices} />
              </View>
            </ChartCard>
          </>
        )}

        {tab === "routes" && routeMetrics && (
          <>
            <Text style={styles.sectionTitle}>Routes</Text>
            <View style={styles.grid}>
              <StatCard label="Active sessions" value={fmtInt(routeMetrics.active_routes)} />
              <StatCard label="Starts" value={fmtInt(routeMetrics.route_start_count)} />
              <StatCard label="Completion rate (%)" value={fmt(routeMetrics.route_completion_rate)} />
              <StatCard label="Avg completion (min)" value={fmt(routeMetrics.average_time_to_complete)} />
              <StatCard label="Return rate (%)" value={fmt(routeMetrics.route_return_rate)} />
            </View>

            <ChartCard title="Route Performance Events" subtitle="Starts, completions, and drops across tracked routes.">
              <GroupedBarChart
                groups={routePerformanceGroups}
                series={[
                  { key: "starts", label: "Starts", color: "#2563EB" },
                  { key: "completes", label: "Completes", color: "#22C55E" },
                  { key: "drops", label: "Drops", color: "#EF4444" },
                ]}
              />
            </ChartCard>
          </>
        )}

        {tab === "pois" && aggregate && (
          <>
            <Text style={styles.sectionTitle}>Points of Interest</Text>
            <ChartCard title="Favourite Count per POI" subtitle="POIs that users choose to bookmark most often.">
              <BarChart data={favouritesBars} color="#EC4899" />
            </ChartCard>

            <ChartCard title="POI Skip Rate by Route" subtitle="Routes where visitors bypass POIs most frequently.">
              <BarChart data={routeSkipBars} color="#A855F7" />
            </ChartCard>
          </>
        )}

        {tab === "heat" && effectiveGardenId && (
          <>
            <Text style={styles.sectionTitle}>Heat Map</Text>
            <HeatMapPanel gardenId={effectiveGardenId} timeRange={timeRange} />
          </>
        )}

        {tab === "health" && aggregate && (
          <>
            <Text style={styles.sectionTitle}>System Health</Text>
            <View style={styles.grid}>
              <StatCard label="Notif click rate (%)" value={fmt(aggregate.notification_click_rate)} />
              <StatCard label="API resp (ms)" value={fmt(aggregate.api_response_time)} />
              <StatCard label="Crash rate (%)" value={fmt(aggregate.application_crash_rate)} />
              <StatCard label="GPS accuracy (m)" value={fmt(aggregate.geolocation_accuracy)} />
            </View>
          </>
        )}

        {tab === "users" && userMetrics && (
          <>
            <Text style={styles.sectionTitle}>User Metrics</Text>
            <View style={styles.grid}>
              <StatCard label="DAU" value={fmtInt(userMetrics.dau)} />
              <StatCard label="WAU" value={fmtInt(userMetrics.wau)} />
              <StatCard label="MAU" value={fmtInt(userMetrics.mau)} />
              <StatCard label="DAU/MAU (%)" value={fmt(userMetrics.dau_mau_ratio)} />
              <StatCard label="Avg routes/user" value={fmt(userMetrics.average_routes_per_user)} />
              <StatCard label="Avg POIs/user" value={fmt(userMetrics.average_pois_per_user)} />
              <StatCard label="Retention (%)" value={fmt(userMetrics.user_retention_rate)} />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>New users</Text>
              {Object.keys(userMetrics.new_users ?? {}).length ? (
                Object.entries(userMetrics.new_users).map(([k, v]) => (
                  <Row key={k} left={k} right={fmtInt(v)} />
                ))
              ) : (
                <Text style={styles.empty}>No data.</Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function Row({ left, right, sub }: { left: string; right: string; sub?: string }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLeft} numberOfLines={2}>
          {left}
        </Text>
        {!!sub && (
          <Text style={styles.rowSub} numberOfLines={2}>
            {sub}
          </Text>
        )}
      </View>
      <Text style={styles.rowRight}>{right}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: theme.colors.text,
  },
  subtitle: {
    marginTop: 6,
    color: theme.colors.muted,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  refreshText: {
    color: theme.colors.text,
    fontWeight: "900",
  },
  filtersCard: {
    marginTop: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
  },
  filtersHeader: {
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filtersIcon: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: theme.colors.softGreen,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "900",
    color: theme.colors.muted,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: theme.colors.text,
    fontWeight: "800",
  },
  error: {
    marginTop: 12,
    color: theme.colors.danger,
    fontWeight: "900",
  },
  center: {
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCard: {
    width: "48%",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    padding: 12,
  },
  statLabel: {
    color: theme.colors.muted,
    fontWeight: "900",
    fontSize: 12,
  },
  statValue: {
    marginTop: 6,
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 18,
  },
  card: {
    marginTop: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
  },
  cardTitle: {
    fontWeight: "900",
    color: theme.colors.text,
    marginBottom: 8,
  },
  cardBody: {
    color: theme.colors.muted,
    fontWeight: "700",
    lineHeight: 18,
  },
  empty: {
    color: theme.colors.muted,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: 10,
  },
  rowLeft: {
    color: theme.colors.text,
    fontWeight: "900",
  },
  rowSub: {
    marginTop: 2,
    color: theme.colors.muted,
    fontWeight: "700",
    fontSize: 12,
  },
  rowRight: {
    color: theme.colors.primary,
    fontWeight: "900",
  },
});


