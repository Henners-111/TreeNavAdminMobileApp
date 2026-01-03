import { apiRequest } from "@/src/lib/http";
import type { Category, Event, EventStatus, Icon, MainLocation, Poi, PoiCreate, PoiImages, PoiUpdate } from "@/src/api/types";

export async function apiLogin(email: string, password: string) {
  return apiRequest<{
    access_token: string;
    refresh_token: string;
    token_type: "bearer";
  }>("/token", { method: "POST", body: { email, password } });
}

export async function apiListSites(token: string) {
  return apiRequest<MainLocation[]>("/main_locations", { token });
}

export async function apiUpdateSite(
  token: string,
  siteId: string,
  updates: Partial<Pick<MainLocation, "name" | "description" | "latitude" | "longitude">> & {
    imageFile?: { uri: string; name: string; type: string } | null;
  }
) {
  const fd = new FormData();
  if (updates.name != null) fd.append("name", String(updates.name));
  if (updates.description != null) fd.append("description", String(updates.description));
  if (updates.latitude != null) fd.append("latitude", String(updates.latitude));
  if (updates.longitude != null) fd.append("longitude", String(updates.longitude));

  if (updates.imageFile) {
    fd.append("image_file", updates.imageFile as any);
  }

  return apiRequest<MainLocation>(`/main_locations/${encodeURIComponent(siteId)}`, {
    method: "PUT",
    token,
    body: fd,
  });
}

export async function apiListPois(token: string) {
  return apiRequest<Poi[]>("/pois", { token });
}

export async function apiGetPoi(token: string, poiId: string) {
  return apiRequest<Poi>(`/pois/${encodeURIComponent(poiId)}`, { token });
}

export async function apiCreatePoi(token: string, payload: PoiCreate) {
  return apiRequest<Poi>("/pois", { method: "POST", token, body: payload });
}

export async function apiUpdatePoi(token: string, poiId: string, updates: PoiUpdate) {
  return apiRequest<Poi>(`/pois/${encodeURIComponent(poiId)}`, {
    method: "PUT",
    token,
    body: updates,
  });
}

export async function apiDeletePoi(token: string, poiId: string) {
  return apiRequest<Poi>(`/pois/${encodeURIComponent(poiId)}`, { method: "DELETE", token });
}

export async function apiGetPoiImages(token: string, poiId: string) {
  return apiRequest<PoiImages>(`/pois/${encodeURIComponent(poiId)}/images`, { token });
}

export async function apiUpsertPoiImages(
  token: string,
  poiId: string,
  files: Partial<Record<"bark" | "flower" | "leaf" | "main", { uri: string; name: string; type: string }>>
) {
  const fd = new FormData();
  (Object.keys(files) as Array<keyof typeof files>).forEach((k) => {
    const file = files[k];
    if (!file) return;
    fd.append(`${k}_file`, file as any);
  });

  return apiRequest<PoiImages>(`/pois/${encodeURIComponent(poiId)}/images`, {
    method: "POST",
    token,
    body: fd,
  });
}

export async function apiListCategories(token: string) {
  return apiRequest<Category[]>("/categories", { token });
}

export async function apiGetCategory(token: string, categoryId: string) {
  return apiRequest<Category>(`/categories/${encodeURIComponent(categoryId)}`, { token });
}

export async function apiCreateCategory(
  token: string,
  payload: Pick<Category, "main_location_id" | "name"> & { description?: string | null }
) {
  return apiRequest<Category>("/categories", { method: "POST", token, body: payload });
}

export async function apiUpdateCategory(
  token: string,
  categoryId: string,
  updates: Partial<Pick<Category, "main_location_id" | "name" | "description">>
) {
  return apiRequest<Category>(`/categories/${encodeURIComponent(categoryId)}`, {
    method: "PUT",
    token,
    body: updates,
  });
}

export async function apiDeleteCategory(token: string, categoryId: string) {
  return apiRequest<Category>(`/categories/${encodeURIComponent(categoryId)}`, { method: "DELETE", token });
}

export async function apiListIcons(token: string) {
  return apiRequest<Icon[]>("/icons", { token });
}

export async function apiListEvents(
  token: string,
  params?: {
    status?: EventStatus;
    from_date?: string; // YYYY-MM-DD
    to_date?: string; // YYYY-MM-DD
    skip?: number;
    limit?: number;
  }
) {
  const qp = new URLSearchParams();
  if (params?.status) qp.set("status", params.status);
  if (params?.from_date) qp.set("from_date", params.from_date);
  if (params?.to_date) qp.set("to_date", params.to_date);
  if (params?.skip != null) qp.set("skip", String(params.skip));
  if (params?.limit != null) qp.set("limit", String(params.limit));
  const suffix = qp.toString() ? `?${qp.toString()}` : "";
  return apiRequest<Event[]>(`/events${suffix}`, { token });
}

export async function apiGetEvent(token: string, eventId: string) {
  return apiRequest<Event>(`/events/${encodeURIComponent(eventId)}`, { token });
}

export async function apiCreateEvent(
  token: string,
  payload: Pick<Event, "name" | "location" | "date" | "description"> & {
    time?: string | null;
    status?: EventStatus;
    imageFile?: { uri: string; name: string; type: string } | null;
  }
) {
  const fd = new FormData();
  fd.append("name", String(payload.name));
  fd.append("location", String(payload.location));
  fd.append("date", String(payload.date));
  fd.append("description", String(payload.description));
  if (payload.time != null) fd.append("time", String(payload.time));
  if (payload.status) fd.append("status", String(payload.status));
  if (payload.imageFile) fd.append("image_file", payload.imageFile as any);

  return apiRequest<Event>("/events", { method: "POST", token, body: fd });
}

export async function apiUpdateEvent(
  token: string,
  eventId: string,
  updates: Partial<Pick<Event, "name" | "location" | "date" | "description" | "status">> & {
    time?: string | null;
    imageFile?: { uri: string; name: string; type: string } | null;
  }
) {
  const fd = new FormData();
  if (updates.name != null) fd.append("name", String(updates.name));
  if (updates.location != null) fd.append("location", String(updates.location));
  if (updates.date != null) fd.append("date", String(updates.date));
  if (updates.description != null) fd.append("description", String(updates.description));
  if (updates.time != null) fd.append("time", String(updates.time));
  if (updates.status != null) fd.append("status", String(updates.status));
  if (updates.imageFile) fd.append("image_file", updates.imageFile as any);

  return apiRequest<Event>(`/events/${encodeURIComponent(eventId)}`, { method: "PUT", token, body: fd });
}

export async function apiDeleteEvent(token: string, eventId: string) {
  return apiRequest<Event>(`/events/${encodeURIComponent(eventId)}`, { method: "DELETE", token });
}


