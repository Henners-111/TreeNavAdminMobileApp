import { ScrollView, View } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { theme } from "@/src/theme/theme";
import { chartColors } from "@/src/components/charts/colors";

export type GroupedBarSeries = { key: string; label: string; color?: string };
export type GroupedBarGroup = { label: string; values: Record<string, number> };

export function GroupedBarChart({
  groups,
  series,
  height = 190,
  groupWidth = 58,
  barWidth = 10,
  barGap = 6,
  groupGap = 18,
  maxGroups = 12,
}: {
  groups: GroupedBarGroup[];
  series: GroupedBarSeries[];
  height?: number;
  groupWidth?: number;
  barWidth?: number;
  barGap?: number;
  groupGap?: number;
  maxGroups?: number;
}) {
  const g = (groups ?? []).slice(0, maxGroups);
  const s = series ?? [];

  const max = Math.max(
    0,
    ...g.flatMap((grp) => s.map((sr) => Number(grp.values?.[sr.key] ?? 0)))
  );

  const w = Math.max(320, g.length * (groupWidth + groupGap) + 40);
  const chartTop = 16;
  const chartBottom = 56;
  const innerH = height - chartTop - chartBottom;
  const x0 = 20;
  const y0 = height - chartBottom;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View>
        <Svg width={w} height={height}>
          <Line x1={x0} y1={y0} x2={w - 10} y2={y0} stroke={theme.colors.border} strokeWidth={1} />
          {g.map((grp, i) => {
            const baseX = x0 + i * (groupWidth + groupGap) + groupGap;
            const label = grp.label.length > 16 ? `${grp.label.slice(0, 14)}…` : grp.label;

            return (
              <G key={`${grp.label}-${i}`}>
                {s.map((sr, j) => {
                  const v = Number(grp.values?.[sr.key] ?? 0);
                  const barH = max > 0 ? (v / max) * innerH : 0;
                  const x = baseX + j * (barWidth + barGap);
                  const y = y0 - barH;
                  return (
                    <Rect
                      key={`${sr.key}-${j}`}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barH}
                      rx={4}
                      fill={sr.color ?? chartColors[j % chartColors.length]}
                    />
                  );
                })}

                <SvgText
                  x={baseX + groupWidth / 2}
                  y={y0 + 18}
                  fontSize={10}
                  fontWeight="700"
                  fill={theme.colors.muted}
                  textAnchor="end"
                  transform={`rotate(-35 ${baseX + groupWidth / 2} ${y0 + 18})`}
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









