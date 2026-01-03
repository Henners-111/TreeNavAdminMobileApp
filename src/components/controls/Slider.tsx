import { PanResponder, StyleSheet, Text, View, ViewStyle } from "react-native";
import { useMemo, useRef, useState } from "react";
import { theme } from "@/src/theme/theme";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function snap(n: number, step: number) {
  if (!step || step <= 0) return n;
  return Math.round(n / step) * step;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  style,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  formatValue?: (v: number) => string;
  style?: ViewStyle;
}) {
  const trackRef = useRef<View | null>(null);
  const layoutRef = useRef<{ x: number; width: number }>({ x: 0, width: 0 });
  const [width, setWidth] = useState(0);

  const pct = useMemo(() => {
    if (max <= min) return 0;
    return clamp((value - min) / (max - min), 0, 1);
  }, [max, min, value]);

  const thumbX = width * pct;

  const pan = useMemo(() => {
    const setFromGlobalX = (globalX: number) => {
      const w = layoutRef.current.width;
      if (w <= 0) return;
      const localX = globalX - layoutRef.current.x;
      const p = clamp(localX / w, 0, 1);
      const raw = min + p * (max - min);
      const next = clamp(snap(raw, step), min, max);
      onChange(next);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_evt, gestureState) => {
        setFromGlobalX(gestureState.moveX);
      },
      onPanResponderMove: (_evt, gestureState) => {
        setFromGlobalX(gestureState.moveX);
      },
    });
  }, [max, min, onChange, step]);

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.topRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{formatValue ? formatValue(value) : String(value)}</Text>
      </View>

      <View
        ref={(r) => (trackRef.current = r)}
        onLayout={(e) => {
          setWidth(e.nativeEvent.layout.width);
          // Measure absolute x for smoother gesture tracking (prevents jumpiness)
          trackRef.current?.measureInWindow((x, _y, w) => {
            layoutRef.current = { x, width: w };
          });
        }}
        style={styles.trackWrap}
        {...pan.panHandlers}
      >
        <View style={styles.trackLine} />
        <View style={[styles.fill, { width: thumbX }]} />
        <View style={[styles.thumb, { left: thumbX - THUMB_SIZE / 2 }]} />
      </View>
    </View>
  );
}

const TRACK_HEIGHT = 10;
const THUMB_SIZE = 22;

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: "900",
    color: theme.colors.muted,
  },
  value: {
    fontSize: 12,
    fontWeight: "900",
    color: theme.colors.text,
  },
  trackWrap: {
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
  },
  trackLine: {
    height: TRACK_HEIGHT,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  fill: {
    position: "absolute",
    left: 0,
    height: TRACK_HEIGHT,
    top: (32 - TRACK_HEIGHT) / 2,
    backgroundColor: theme.colors.primary,
    opacity: 0.22,
    borderRadius: 999,
  },
  thumb: {
    position: "absolute",
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: theme.colors.primary,
    top: (32 - THUMB_SIZE) / 2,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});


