export interface Profile {
  id: string;
  display_name: string | null;
  display_name_updated_at: string | null;
  country_code: string | null;
  country_name: string | null;
  state_name: string | null;
  timezone: string;
  created_at: string;
}

export interface CreateProfileParams {
  id: string;
  country_code: string;
  country_name: string;
  state_name: string;
  timezone: string;
}

export interface UpdateProfileParams {
  id: string;
  display_name?: string;
  country_code?: string;
  country_name?: string;
  state_name?: string;
  timezone?: string;
}