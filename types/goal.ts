export interface Goal {
  id: string;
  user_id: string;
  daily_minutes: number;
  weekly_days: number;
  created_at: string;
  updated_at: string;
}

export interface GoalProgress {
  dailyMinutes: number;
  dailyGoal: number;
  dailyComplete: boolean;
  weeklyDays: number;
  weeklyGoal: number;
  weeklyComplete: boolean;
}