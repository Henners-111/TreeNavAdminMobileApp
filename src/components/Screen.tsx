import { Platform, StyleSheet, ViewStyle } from "react-native";
import { type Edge, SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/src/theme/theme";

export function Screen({
  children,
  style,
  padded = true,
  safeTop = false,
  edges,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  padded?: boolean;
  safeTop?: boolean;
  edges?: Edge[];
}) {
  const resolvedEdges: Edge[] =
    edges ?? (safeTop ? ["top", "left", "right", "bottom"] : ["left", "right", "bottom"]);

  return (
    <SafeAreaView
      edges={resolvedEdges}
      style={[styles.root, padded ? styles.padded : null, style]}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  padded: {
    // Keep consistent side padding on BOTH platforms.
    // (We can opt out per-screen with padded={false} for full-bleed layouts.)
    paddingHorizontal: Platform.OS === "ios" ? 24 : 16,
  },
});


