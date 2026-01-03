import { Redirect } from "expo-router";
import { useAuth } from "@/src/auth/AuthProvider";

export default function Index() {
  const { token, isHydrating } = useAuth();
  if (isHydrating) return null;
  return token ? <Redirect href="/(app)/sites" /> : <Redirect href="/(auth)/login" />;
}
