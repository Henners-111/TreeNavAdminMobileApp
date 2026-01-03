export type MainLocation = {
  main_location_id: string;
  name: string;
  description?: string | null;
  image?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type Category = {
  category_id: string;
  main_location_id: string;
  name: string;
  description?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type Icon = {
  key: string;
  url: string;
};

export type PoiImages = {
  poi_id: string;
  bark?: string | null;
  flower?: string | null;
  leaf?: string | null;
  main?: string | null;
};

export type Poi = {
  poi_id: string;
  main_location_id: string;
  name: string;
  categories?: string[] | null;
  description?: string | null;
  habitat?: string | null;
  icon?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  origin_country?: string | null;
  scientific_name?: string | null;
  status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type PoiCreate = Omit<Poi, "poi_id" | "created_at" | "updated_at">;
export type PoiUpdate = Partial<PoiCreate>;

export type EventStatus = "draft" | "published" | "cancelled";

export type Event = {
  id: string;
  name: string;
  location: string;
  date: string; // YYYY-MM-DD
  time?: string | null; // HH:MM:SS? (depends on backend/DB) or null
  image_url?: string | null;
  description: string;
  status: EventStatus;
  created_at?: string | null;
  updated_at?: string | null;
};


