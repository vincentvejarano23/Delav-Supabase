import { createClient } from '@supabase/supabase-js';
import { Service, Worker, UserProfile, AvailabilityRow } from '../types';

const supabaseUrl = process.env.SUPABASE_URL || 'https://wvhqwqxmckbqbjeglvuy.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_U6zb_JaWC2QIDshl4gaitQ_x5Wih8eJ';

export type Database = {
  public: {
    Tables: {
      workers: {
        Row: Worker;
        Insert: Omit<Worker, 'id'>;
        // FIX: The Update type should be a partial of the Row type. Using Omit was causing type inference issues.
        Update: Partial<Worker>;
      };
      services: {
        Row: Service;
        Insert: Omit<Service, 'id'>;
        // FIX: The Update type should be a partial of the Row type. Using Omit was causing type inference issues.
        Update: Partial<Service>;
      };
      availability: {
          Row: AvailabilityRow;
          Insert: Omit<AvailabilityRow, 'id'>;
          // FIX: The Update type should be a partial of the Row type. Using Omit was causing type inference issues.
          Update: Partial<AvailabilityRow>;
      };
      profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'id'>;
        // FIX: The Update type should be a partial of the Row type. Using Omit was causing type inference issues.
        Update: Partial<UserProfile>;
      }
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
  };
};

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
