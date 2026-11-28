export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      alerts: {
        Row: {
          alert_type: string
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          title: string
          user_id: string
        }
        Insert: {
          alert_type: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          user_id: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      irrigation_events: {
        Row: {
          duration_minutes: number | null
          ended_at: string | null
          id: string
          soil_moisture_after: number | null
          soil_moisture_before: number | null
          started_at: string
          status: string | null
          trigger_type: string | null
          user_id: string
          water_used_liters: number | null
        }
        Insert: {
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          soil_moisture_after?: number | null
          soil_moisture_before?: number | null
          started_at?: string
          status?: string | null
          trigger_type?: string | null
          user_id: string
          water_used_liters?: number | null
        }
        Update: {
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          soil_moisture_after?: number | null
          soil_moisture_before?: number | null
          started_at?: string
          status?: string | null
          trigger_type?: string | null
          user_id?: string
          water_used_liters?: number | null
        }
        Relationships: []
      }
      irrigation_settings: {
        Row: {
          app_alerts: boolean | null
          created_at: string
          crop_type: string | null
          email_alerts: boolean | null
          forecast_duration: string | null
          id: string
          irrigation_duration: number | null
          operating_mode: string | null
          skip_if_rain: boolean | null
          sms_alerts: boolean | null
          soil_moisture_threshold: number | null
          updated_at: string
          user_id: string
          weather_source: string | null
        }
        Insert: {
          app_alerts?: boolean | null
          created_at?: string
          crop_type?: string | null
          email_alerts?: boolean | null
          forecast_duration?: string | null
          id?: string
          irrigation_duration?: number | null
          operating_mode?: string | null
          skip_if_rain?: boolean | null
          sms_alerts?: boolean | null
          soil_moisture_threshold?: number | null
          updated_at?: string
          user_id: string
          weather_source?: string | null
        }
        Update: {
          app_alerts?: boolean | null
          created_at?: string
          crop_type?: string | null
          email_alerts?: boolean | null
          forecast_duration?: string | null
          id?: string
          irrigation_duration?: number | null
          operating_mode?: string | null
          skip_if_rain?: boolean | null
          sms_alerts?: boolean | null
          soil_moisture_threshold?: number | null
          updated_at?: string
          user_id?: string
          weather_source?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          location: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          location?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          location?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sensor_readings: {
        Row: {
          humidity: number | null
          id: string
          recorded_at: string
          soil_moisture: number
          temperature: number | null
          user_id: string
          water_tank_level: number
        }
        Insert: {
          humidity?: number | null
          id?: string
          recorded_at?: string
          soil_moisture: number
          temperature?: number | null
          user_id: string
          water_tank_level: number
        }
        Update: {
          humidity?: number | null
          id?: string
          recorded_at?: string
          soil_moisture?: number
          temperature?: number | null
          user_id?: string
          water_tank_level?: number
        }
        Relationships: []
      }
      system_decision_logs: {
        Row: {
          created_at: string
          decision_type: string
          description: string
          details: Json | null
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          decision_type: string
          description: string
          details?: Json | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decision_type?: string
          description?: string
          details?: Json | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      weather_data: {
        Row: {
          cloud_cover: number | null
          forecast_date: string | null
          humidity: number | null
          id: string
          rain_predicted: boolean | null
          rainfall_mm: number | null
          recorded_at: string
          temperature: number | null
          user_id: string
        }
        Insert: {
          cloud_cover?: number | null
          forecast_date?: string | null
          humidity?: number | null
          id?: string
          rain_predicted?: boolean | null
          rainfall_mm?: number | null
          recorded_at?: string
          temperature?: number | null
          user_id: string
        }
        Update: {
          cloud_cover?: number | null
          forecast_date?: string | null
          humidity?: number | null
          id?: string
          rain_predicted?: boolean | null
          rainfall_mm?: number | null
          recorded_at?: string
          temperature?: number | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
