import { Feather } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { Pressable } from "react-native";

import { useAuth } from "@/src/auth/AuthProvider";
import { clearSelectedSiteId } from "@/src/lib/secureStore";
import { theme } from "@/src/theme/theme";

export default function AppLayout() {
  const router = useRouter();
  const { signOut } = useAuth();

  async function onSignOut() {
    await clearSelectedSiteId();
    await signOut();
    router.replace("/(auth)/login");
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: "800" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
        headerRight: () => (
          <Pressable
            onPress={onSignOut}
            hitSlop={10}
            style={{ paddingRight: 16 }}
          >
            <Feather name="log-out" size={18} color={theme.colors.muted} />
          </Pressable>
        ),
      }}
    >
      <Stack.Screen name="sites" options={{ title: "Sites" }} />
      <Stack.Screen name="site" options={{ title: "Site" }} />
      <Stack.Screen name="statistics" options={{ title: "Statistics" }} />
      <Stack.Screen name="events/index" options={{ title: "Events" }} />
      <Stack.Screen
        name="events/form"
        options={{
          title: "Event",
          presentation: "modal",
        }}
      />
      <Stack.Screen name="categories/index" options={{ title: "Categories" }} />
      <Stack.Screen
        name="categories/form"
        options={{
          title: "Category",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="pois/index"
        options={{
          title: "POIs",
        }}
      />
      <Stack.Screen name="pois/[poiId]" options={{ title: "POI details" }} />
      <Stack.Screen
        name="pois/form"
        options={{
          title: "Edit POI",
          presentation: "modal",
        }}
      />
    </Stack>
  );
}
