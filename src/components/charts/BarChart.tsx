import { ScrollView, View } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { theme } from "@/src/theme/theme";

type BarDatum = { label: string; value: number };

export function BarChart({
  data,
  height = 180,
  barWidth = 28,
  gap = 14,
  color = theme.colors.primary,
  showValues = true,
  maxBars = 20,
}: {
  data: BarDatum[];
  height?: number;
  barWidth?: number;
  gap?: number;
  color?: string;
  showValues?: boolean;
  maxBars?: number;
}) {
  const items = (data ?? [])
    .filter((d) => d && typeof d.value === "number" && !Number.isNaN(d.value))
    .slice(0, maxBars);

  const max = Math.max(0, ...items.map((d) => d.value));
  const w = Math.max(320, items.length * (barWidth + gap) + 40);

  const chartTop = 16;
  const chartBottom = 52;
  const innerH = height - chartTop - chartBottom;
  const x0 = 20;
  const y0 = height - chartBottom;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View>
        <Svg width={w} height={height}>
          <Line x1={x0} y1={y0} x2={w - 10} y2={y0} stroke={theme.colors.border} strokeWidth={1} />

          {items.map((d, i) => {
            const x = x0 + i * (barWidth + gap) + gap;
            const barH = max > 0 ? (d.value / max) * innerH : 0;
            const y = y0 - barH;
            const label = d.label.length > 16 ? `${d.label.slice(0, 14)}…` : d.label;

            return (
              <G key={`${d.label}-${i}`}>
                <Rect x={x} y={y} width={barWidth} height={barH} rx={6} fill={color} />

                {showValues && (
                  <SvgText
                    x={x + barWidth / 2}
                    y={y - 6}
                    fontSize={10}
                    fontWeight="700"
                    fill={theme.colors.muted}
                    textAnchor="middle"
                  >
                    {Math.round(d.value)}
                  </SvgText>
                )}

                <SvgText
                  x={x + barWidth / 2}
                  y={y0 + 18}
                  fontSize={10}
                  fontWeight="700"
                  fill={theme.colors.muted}
                  textAnchor="end"
                  transform={`rotate(-35 ${x + barWidth / 2} ${y0 + 18})`}
                >
                  {label}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </View>
    </ScrollView>
  );
}









