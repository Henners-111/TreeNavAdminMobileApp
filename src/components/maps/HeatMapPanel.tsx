import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import MapView, { Heatmap, Marker, PROVIDER_GOOGLE, Region } from "react-native-maps";
import { Feather } from "@expo/vector-icons";

import type { LocationSample, TimeRange } from "@/src/api/statistics";
import { statisticsLocationSamples } from "@/src/api/statistics";
import { ChartCard } from "@/src/components/charts/ChartCard";
import { theme } from "@/src/theme/theme";
import { Select } from "@/src/components/controls/Select";
import { Slider } from "@/src/components/controls/Slider";

type MetricKey = "samples" | "speed" | "accuracy" | "background";

const METRICS: Array<{
  key: MetricKey;
  label: string;
  summaryLabel: "total" | "avg";
  peakLabel: string;
}> = [
  { key: "samples", label: "Samples", summaryLabel: "total", peakLabel: "peak" },
  { key: "speed", label: "Avg Speed", summaryLabel: "avg", peakLabel: "peak" },
  { key: "accuracy", label: "Accuracy (worse)", summaryLabel: "avg", peakLabel: "peak" },
  { key: "background", label: "Background Samples", summaryLabel: "total", peakLabel: "peak" },
];

const DEFAULT_RADIUS = 35;
const DEFAULT_OPACITY = 0.6;

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function roundCoord(v: number, decimals = 4) {
  const p = 10 ** decimals;
  return Math.round(v * p) / p;
}

function formatNumber(v: number) {
  const abs = Math.abs(v);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return v.toLocaleString(undefined, { maximumFractionDigits: digits });
}

function formatPercent(v: number) {
  return `${formatNumber(v)}%`;
}

export function HeatMapPanel({
  gardenId,
  timeRange,
  limit = 5000,
}: {
  gardenId: string;
  timeRange: TimeRange;
  limit?: number;
}) {
  const mapRef = useRef<MapView | null>(null);
  const didFitRef = useRef(false);

  const [metric, setMetric] = useState<MetricKey>("samples");
  const [radius, setRadius] = useState<number>(DEFAULT_RADIUS);
  const [opacity, setOpacity] = useState<number>(DEFAULT_OPACITY);
  const [showMarkers, setShowMarkers] = useState<boolean>(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<LocationSample[]>([]);

  async function load() {
    if (!gardenId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await statisticsLocationSamples({ gardenId, timeRange, limit });
      setRows(data ?? []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load location samples");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gardenId, timeRange]);

  const valid = useMemo(() => {
    return (rows ?? []).filter((r) => isFiniteNumber(r.lat) && isFiniteNumber(r.lon));
  }, [rows]);

  const buckets = useMemo(() => {
    type Bucket = {
      lat: number;
      lon: number;
      count: number;
      speedSum: number;
      speedN: number;
      accuracySum: number;
      accuracyN: number;
      backgroundCount: number;
    };

    const map = new Map<string, Bucket>();
    valid.forEach((r) => {
      const lat = roundCoord(r.lat!, 4);
      const lon = roundCoord(r.lon!, 4);
      const key = `${lat},${lon}`;
      const b =
        map.get(key) ??
        ({
          lat,
          lon,
          count: 0,
          speedSum: 0,
          speedN: 0,
          accuracySum: 0,
          accuracyN: 0,
          backgroundCount: 0,
        } satisfies Bucket);

      b.count += 1;
      if (isFiniteNumber(r.speed)) {
        b.speedSum += r.speed;
        b.speedN += 1;
      }
      if (isFiniteNumber(r.accuracy)) {
        b.accuracySum += r.accuracy;
        b.accuracyN += 1;
      }
      if (r.is_background) b.backgroundCount += 1;
      map.set(key, b);
    });
    return Array.from(map.values());
  }, [valid]);

  const summary = useMemo(() => {
    const metricMeta = METRICS.find((m) => m.key === metric)!;

    const weights = buckets.map((b) => {
      switch (metric) {
        case "samples":
          return b.count;
        case "speed":
          return b.speedN ? b.speedSum / b.speedN : 0;
        case "accuracy":
          return b.accuracyN ? b.accuracySum / b.accuracyN : 0;
        case "background":
          return b.backgroundCount;
      }
    });

    const totalSamples = buckets.reduce((s, b) => s + b.count, 0);
    const peak = weights.length ? Math.max(...weights) : 0;

    let summaryValue = 0;
    if (metricMeta.summaryLabel === "avg") {
      summaryValue = weights.length ? weights.reduce((s, v) => s + v, 0) / weights.length : 0;
    } else {
      summaryValue = weights.reduce((s, v) => s + v, 0);
    }

    const backgroundPct =
      totalSamples > 0 ? (buckets.reduce((s, b) => s + b.backgroundCount, 0) / totalSamples) * 100 : 0;

    const formatter =
      metric === "background"
        ? (v: number) => formatNumber(v)
        : metric === "samples"
          ? (v: number) => formatNumber(v)
          : metric === "speed"
            ? (v: number) => `${formatNumber(v)} m/s`
            : (v: number) => `${formatNumber(v)} m`;

    const summaryText =
      metric === "background"
        ? `total ${formatNumber(summaryValue)} • ${formatPercent(backgroundPct)} bg`
        : `${metricMeta.summaryLabel} ${formatter(summaryValue)}`;

    const peakText = metric === "background" ? `${metricMeta.peakLabel} ${formatNumber(peak)}` : `${metricMeta.peakLabel} ${formatter(peak)}`;

    return { summaryText, peakText };
  }, [buckets, metric]);

  const heatPoints = useMemo(() => {
    return buckets
      .map((b) => {
        let weight = 0;
        if (metric === "samples") weight = b.count;
        else if (metric === "speed") weight = b.speedN ? b.speedSum / b.speedN : 0;
        else if (metric === "accuracy") weight = b.accuracyN ? b.accuracySum / b.accuracyN : 0;
        else if (metric === "background") weight = b.backgroundCount;

        if (!Number.isFinite(weight) || weight <= 0) return null;
        return { latitude: b.lat, longitude: b.lon, weight };
      })
      .filter(Boolean) as Array<{ latitude: number; longitude: number; weight: number }>;
  }, [buckets, metric]);

  const region = useMemo<Region>(() => {
    if (!buckets.length) {
      return { latitude: 37.7749, longitude: -122.4194, latitudeDelta: 0.08, longitudeDelta: 0.08 };
    }
    const lats = buckets.map((b) => b.lat);
    const lons = buckets.map((b) => b.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const latitude = (minLat + maxLat) / 2;
    const longitude = (minLon + maxLon) / 2;
    const latitudeDelta = Math.max(0.01, Math.min(0.3, (maxLat - minLat) * 1.6 || 0.08));
    const longitudeDelta = Math.max(0.01, Math.min(0.3, (maxLon - minLon) * 1.6 || 0.08));
    return { latitude, longitude, latitudeDelta, longitudeDelta };
  }, [buckets]);

  useEffect(() => {
    // After data loads, ensure we move/zoom the camera to the points.
    // `initialRegion` won't update after the first render, so we call `fitToCoordinates`.
    if (!buckets.length) {
      didFitRef.current = false;
      return;
    }

    // Avoid re-fitting on every render; re-fit when the underlying point set changes.
    if (didFitRef.current) return;

    const coords = buckets.slice(0, 800).map((b) => ({
      latitude: b.lat,
      longitude: b.lon,
    }));

    if (coords.length < 1) return;

    // Delay slightly so MapView has mounted.
    const t = setTimeout(() => {
      mapRef.current?.fitToCoordinates(coords, {
        edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
        animated: true,
      });
      didFitRef.current = true;
    }, 50);

    return () => clearTimeout(t);
  }, [buckets]);

  return (
    <ChartCard
      title="Heat Map"
      subtitle={`Metric: ${METRICS.find((m) => m.key === metric)?.label ?? metric} • ${summary.summaryText} • ${summary.peakText}`}
    >
      <View style={styles.controlsRow}>
        <View style={styles.controlsLeft}>
          <Select
            label="Metric"
            value={metric}
            options={METRICS.map((m) => ({
              key: m.key,
              label: m.label,
              description:
                m.key === "samples"
                  ? "Hotter areas = more samples"
                  : m.key === "speed"
                    ? "Hotter areas = higher average speed"
                    : m.key === "accuracy"
                      ? "Hotter areas = worse (higher) accuracy meters"
                      : "Hotter areas = more background samples",
            }))}
            onChange={(next) => {
              didFitRef.current = false;
              setMetric(next);
            }}
          />
        </View>
        <Pressable onPress={load} disabled={loading} style={styles.reloadBtn}>
          <Feather name="refresh-cw" size={16} color={theme.colors.text} />
          <Text style={styles.reloadText}>{loading ? "Loading…" : "Reload"}</Text>
        </Pressable>
      </View>

      <View style={{ marginTop: 12, gap: 12 }}>
        <Slider
          label="Radius"
          value={radius}
          min={10}
          max={70}
          step={5}
          onChange={setRadius}
          formatValue={(v) => `${Math.round(v)}`}
        />
        <Slider
          label="Opacity"
          value={opacity}
          min={0.2}
          max={1}
          step={0.05}
          onChange={(v) => setOpacity(Number(v.toFixed(2)))}
          formatValue={(v) => `${Math.round(v * 100)}%`}
        />

        <View style={styles.switchRow}>
          <Switch value={showMarkers} onValueChange={setShowMarkers} />
          <Text style={styles.switchText}>Show markers</Text>
        </View>
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.mapWrap}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={StyleSheet.absoluteFill}
          initialRegion={region}
          onMapReady={() => {
            // allow a new fit when map becomes ready
            didFitRef.current = false;
          }}
        >
          {!showMarkers && heatPoints.length > 0 && (
            <Heatmap
              points={heatPoints}
              radius={radius}
              opacity={opacity}
              gradient={{
                colors: ["rgba(0,255,0,0)", "rgba(255,255,0,1)", "rgba(255,165,0,1)", "rgba(255,0,0,1)"],
                startPoints: [0.0, 0.33, 0.66, 1.0],
                colorMapSize: 256,
              }}
            />
          )}

          {showMarkers &&
            buckets.slice(0, 200).map((b, idx) => (
              <Marker
                key={`${b.lat},${b.lon}-${idx}`}
                coordinate={{ latitude: b.lat, longitude: b.lon }}
                title={`Samples: ${b.count}`}
                description={`Speed avg: ${b.speedN ? formatNumber(b.speedSum / b.speedN) : "—"} m/s • Accuracy avg: ${
                  b.accuracyN ? formatNumber(b.accuracySum / b.accuracyN) : "—"
                } m • Background: ${b.backgroundCount}`}
              />
            ))}
        </MapView>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        )}
      </View>
    </ChartCard>
  );
}

const styles = StyleSheet.create({
  controlsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "center",
    justifyContent: "space-between",
  },
  controlsLeft: {
    flex: 1,
  },
  reloadBtn: {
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
  reloadText: {
    fontWeight: "900",
    color: theme.colors.text,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  switchText: {
    color: theme.colors.text,
    fontWeight: "900",
  },
  error: {
    marginTop: 10,
    color: theme.colors.danger,
    fontWeight: "900",
  },
  mapWrap: {
    marginTop: 12,
    height: 380,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
});


