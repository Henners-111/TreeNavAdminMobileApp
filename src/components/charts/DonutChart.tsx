import Svg, { Circle, G } from "react-native-svg";
import { chartColors } from "@/src/components/charts/colors";

type Slice = { label: string; value: number; color?: string };

export function DonutChart({
  data,
  size = 180,
  thickness = 22,
  startAngle = -90,
}: {
  data: Slice[];
  size?: number;
  thickness?: number;
  startAngle?: number;
}) {
  const items = (data ?? []).filter((d) => d && d.value > 0 && Number.isFinite(d.value));
  const total = items.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const C = 2 * Math.PI * r;

  if (!items.length || total <= 0) {
    return (
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke="#E0E9E3" strokeWidth={thickness} fill="transparent" />
      </Svg>
    );
  }

  let acc = 0;

  return (
    <Svg width={size} height={size}>
      <G rotation={startAngle} originX={cx} originY={cy}>
        {items.map((d, i) => {
          const frac = d.value / total;
          const dash = frac * C;
          const gap = 1; // small separation between segments
          const dashAdj = Math.max(0, dash - gap);
          const offset = C * (1 - acc);
          acc += frac;

          return (
            <Circle
              key={`${d.label}-${i}`}
              cx={cx}
              cy={cy}
              r={r}
              fill="transparent"
              stroke={d.color ?? chartColors[i % chartColors.length]}
              strokeWidth={thickness}
              strokeLinecap="round"
              strokeDasharray={`${dashAdj} ${C - dashAdj}`}
              strokeDashoffset={offset}
            />
          );
        })}
      </G>
    </Svg>
  );
}









