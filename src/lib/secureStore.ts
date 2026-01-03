import * as SecureStore from "expo-secure-store";

const KEY_ACCESS_TOKEN = "treenav_admin_access_token";
const KEY_SELECTED_SITE = "treenav_admin_selected_site";

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_ACCESS_TOKEN);
}

export async function setAccessToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_ACCESS_TOKEN, token);
}

export async function clearAccessToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_ACCESS_TOKEN);
}

export async function getSelectedSiteId(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_SELECTED_SITE);
}

export async function setSelectedSiteId(siteId: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_SELECTED_SITE, siteId);
}

export async function clearSelectedSiteId(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_SELECTED_SITE);
}


