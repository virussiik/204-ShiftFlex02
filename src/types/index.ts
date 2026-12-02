export type Language = 'uk' | 'en';
export type Theme = 'dark' | 'light';
export type UserRole = 'worker' | 'employer' | 'admin';

export interface WorkerProfile {
  user_id: number;
  headline: string;
  bio: string;
  skills: string[];
  preferred_categories: string[];
  preferred_locations: string[];
  experience_years: number;
  experience_summary: string;
  desired_hourly_rate: number;
  work_schedule_prefs: string[];
  availability: Record<string, string[]>;
  xp: number;
  level: number;
  streak_days: number;
  completed_shifts_count: number;
  rating_avg: number;
  rating_count: number;
  leaderboard_visible: boolean;
  show_real_name_on_leaderboard: boolean;
}

export interface EmployerProfile {
  user_id: number;
  company_name: string;
  logo_url: string;
  industry: string;
  description: string;
  website: string;
  city: string;
  address: string;
  lat: number | null;
  lng: number | null;
  subscription_plan: 'free' | 'business';
  subscription_status: 'active' | 'canceled' | 'past_due';
  subscription_expires_at: string | null;
  rating_avg: number;
  rating_count: number;
  verified_business: boolean;
}

export interface User {
  id: number;
  email: string;
  role: UserRole;
  full_name: string;
  avatar_url: string;
  phone: string;
  city: string;
  district: string;
  lat: number | null;
  lng: number | null;
  language: Language;
  theme: Theme;
  is_verified: boolean;
  is_demo: boolean;
  workerProfile: WorkerProfile | null;
  employerProfile: EmployerProfile | null;
  unreadNotifications: number;
  unreadMessages: number;
}

export interface SmartMatchReason {
  key: string;
  uk: string;
  en: string;
  points: number;
}

export interface SmartMatch {
  score: number;
  reasons: SmartMatchReason[];
  algorithm: string;
}

export type JobCategory =
  | 'hospitality'
  | 'retail'
  | 'logistics'
  | 'events'
  | 'delivery'
  | 'tech_support'
  | 'marketing'
  | 'cleaning';

export interface Job {
  id: number;
  employer_id: number;
  title: string;
  title_uk: string;
  description: string;
  description_uk: string;
  category: JobCategory;
  city: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  shift_date: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  schedule_type: 'morning' | 'day' | 'evening' | 'night' | 'flexible';
  pay_amount: number;
  pay_per_hour: number;
  positions_total: number;
  positions_filled: number;
  experience_required: 'none' | 'basic' | 'experienced';
  requirements: string[];
  status: 'open' | 'in_progress' | 'completed' | 'closed' | 'moderated';
  is_promoted: boolean;
  promoted_until: string | null;
  is_demo: boolean;
  views_count: number;
  company_name?: string;
  employer_logo?: string;
  employer_rating?: number;
  employer_verified?: boolean;
  employer_description?: string;
  employer_industry?: string;
  employer_website?: string;
  employer_contact_name?: string;
  isSaved?: boolean;
  myApplicationStatus?: string | null;
  myApplication?: Application | null;
  smartMatch?: SmartMatch | null;
  total_applicants?: number;
  pending_applicants?: number;
  active_workers?: number;
}

export type ApplicationStatus =
  | 'applied'
  | 'accepted'
  | 'rejected'
  | 'upcoming'
  | 'in_progress'
  | 'completed'
  | 'withdrawn';

export interface Application {
  id: number;
  job_id: number;
  worker_id: number;
  cover_note: string;
  status: ApplicationStatus;
  worker_checked_in_at: string | null;
  completed_at: string | null;
  xp_awarded: number;
  commission_fee_uah: number;
  created_at: string;
  updated_at: string;
  title?: string;
  title_uk?: string;
  category?: JobCategory;
  city?: string;
  district?: string;
  address?: string;
  shift_date?: string;
  start_time?: string;
  end_time?: string;
  duration_hours?: number;
  pay_amount?: number;
  pay_per_hour?: number;
  employer_id?: number;
  company_name?: string;
  employer_logo?: string;
  has_reviewed?: boolean;
}

export interface Achievement {
  code: string;
  title_uk: string;
  title_en: string;
  description_uk: string;
  description_en: string;
  icon: string;
  xp_reward: number;
  tier: 'bronze' | 'silver' | 'gold' | 'lime';
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface SponsoredPartner {
  id: number;
  name: string;
  category_uk: string;
  category_en: string;
  headline_uk: string;
  headline_en: string;
  offer_uk: string;
  offer_en: string;
  cta_url: string;
  badge_text: string;
  is_active: number;
}

export interface PlatformPricing {
  promoted_job_price_uah: number;
  business_plan_price_uah: number;
  hiring_commission_percent: number;
  hiring_commission_flat_uah: number;
  maintenance_mode: boolean;
}

export interface NotificationItem {
  id: number;
  type: string;
  title_uk: string;
  title_en: string;
  body_uk: string;
  body_en: string;
  link: string;
  is_read: boolean;
  created_at: string;
}
