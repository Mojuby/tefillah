export interface PrayerSession {
  id: string;
  user_id: string;
  start_time: string;
  end_time: string;
  duration: number; // in seconds
  created_at: string;
}

export interface CreatePrayerSessionParams {
  user_id: string;
  start_time: Date;
  end_time: Date;
  duration: number; // in seconds
}