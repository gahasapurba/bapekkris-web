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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_role: string | null
          changed_fields: string[] | null
          id: number
          new_data: Json | null
          occurred_at: string
          old_data: Json | null
          row_id: string | null
          summary: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          changed_fields?: string[] | null
          id?: never
          new_data?: Json | null
          occurred_at?: string
          old_data?: Json | null
          row_id?: string | null
          summary?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          changed_fields?: string[] | null
          id?: never
          new_data?: Json | null
          occurred_at?: string
          old_data?: Json | null
          row_id?: string | null
          summary?: string | null
          table_name?: string
        }
        Relationships: []
      }
      admin_profiles: {
        Row: {
          created_at: string | null
          display_name: string | null
          division_id: string | null
          email: string
          is_owner: boolean
          role: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          display_name?: string | null
          division_id?: string | null
          email: string
          is_owner?: boolean
          role: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          division_id?: string | null
          email?: string
          is_owner?: boolean
          role?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_profiles_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_assets: {
        Row: {
          badge: string | null
          category: string
          created_at: string | null
          description: string | null
          file_size: string | null
          file_type: string | null
          file_url: string
          id: string
          preview_url: string | null
          sort_order: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          badge?: string | null
          category?: string
          created_at?: string | null
          description?: string | null
          file_size?: string | null
          file_type?: string | null
          file_url: string
          id: string
          preview_url?: string | null
          sort_order?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          badge?: string | null
          category?: string
          created_at?: string | null
          description?: string | null
          file_size?: string | null
          file_type?: string | null
          file_url?: string
          id?: string
          preview_url?: string | null
          sort_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      daily_devotions: {
        Row: {
          author: string | null
          body: string
          created_at: string | null
          devotion_date: string
          id: string
          prayer: string | null
          scripture_ref: string
          scripture_text: string | null
          sort_order: number | null
          theme: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          author?: string | null
          body: string
          created_at?: string | null
          devotion_date: string
          id: string
          prayer?: string | null
          scripture_ref: string
          scripture_text?: string | null
          sort_order?: number | null
          theme?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          author?: string | null
          body?: string
          created_at?: string | null
          devotion_date?: string
          id?: string
          prayer?: string | null
          scripture_ref?: string
          scripture_text?: string | null
          sort_order?: number | null
          theme?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      divisions: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          focus_areas: Json | null
          id: string
          is_recruiting: boolean | null
          motto: string | null
          name: string
          sort_order: number | null
          tenure_id: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          focus_areas?: Json | null
          id: string
          is_recruiting?: boolean | null
          motto?: string | null
          name: string
          sort_order?: number | null
          tenure_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          focus_areas?: Json | null
          id?: string
          is_recruiting?: boolean | null
          motto?: string | null
          name?: string
          sort_order?: number | null
          tenure_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "divisions_tenure_id_fkey"
            columns: ["tenure_id"]
            isOneToOne: false
            referencedRelation: "tenures"
            referencedColumns: ["id"]
          },
        ]
      }
      easy_worship_schedules: {
        Row: {
          created_at: string | null
          event_id: string | null
          id: string
          items: Json | null
          service_date: string | null
          sort_order: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          event_id?: string | null
          id: string
          items?: Json | null
          service_date?: string | null
          sort_order?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          event_id?: string | null
          id?: string
          items?: Json | null
          service_date?: string | null
          sort_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "easy_worship_schedules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_rsvps: {
        Row: {
          attendance_mode: string
          attendee_name: string
          checked_in_at: string | null
          created_at: string | null
          event_id: string
          id: string
          notes: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          attendance_mode?: string
          attendee_name: string
          checked_in_at?: string | null
          created_at?: string | null
          event_id: string
          id: string
          notes?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          attendance_mode?: string
          attendee_name?: string
          checked_in_at?: string | null
          created_at?: string | null
          event_id?: string
          id?: string
          notes?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          attendance_target: number | null
          category: string | null
          certificate_enabled: boolean
          certificate_signature_url: string
          certificate_signer_name: string
          certificate_signer_title: string
          certificate_with_signature: boolean
          created_at: string | null
          description: string | null
          division_id: string | null
          end_date: string | null
          id: string
          is_limited: boolean | null
          is_public: boolean | null
          location: string | null
          max_quota: number | null
          peserta: string | null
          sort_order: number | null
          start_date: string | null
          status: string | null
          tenure_id: string | null
          title: string
          total_rab: number | null
          updated_at: string | null
        }
        Insert: {
          attendance_target?: number | null
          category?: string | null
          certificate_enabled?: boolean
          certificate_signature_url?: string
          certificate_signer_name?: string
          certificate_signer_title?: string
          certificate_with_signature?: boolean
          created_at?: string | null
          description?: string | null
          division_id?: string | null
          end_date?: string | null
          id: string
          is_limited?: boolean | null
          is_public?: boolean | null
          location?: string | null
          max_quota?: number | null
          peserta?: string | null
          sort_order?: number | null
          start_date?: string | null
          status?: string | null
          tenure_id?: string | null
          title: string
          total_rab?: number | null
          updated_at?: string | null
        }
        Update: {
          attendance_target?: number | null
          category?: string | null
          certificate_enabled?: boolean
          certificate_signature_url?: string
          certificate_signer_name?: string
          certificate_signer_title?: string
          certificate_with_signature?: boolean
          created_at?: string | null
          description?: string | null
          division_id?: string | null
          end_date?: string | null
          id?: string
          is_limited?: boolean | null
          is_public?: boolean | null
          location?: string | null
          max_quota?: number | null
          peserta?: string | null
          sort_order?: number | null
          start_date?: string | null
          status?: string | null
          tenure_id?: string | null
          title?: string
          total_rab?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_tenure_id_fkey"
            columns: ["tenure_id"]
            isOneToOne: false
            referencedRelation: "tenures"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer: string
          asked_by: string | null
          category: string | null
          created_at: string | null
          id: string
          is_published: boolean | null
          question: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          answer: string
          asked_by?: string | null
          category?: string | null
          created_at?: string | null
          id: string
          is_published?: boolean | null
          question: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          answer?: string
          asked_by?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_published?: boolean | null
          question?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      forms: {
        Row: {
          category: string | null
          created_at: string | null
          deadline: string | null
          description: string | null
          event_id: string | null
          fields: Json | null
          id: string
          is_event_connected: boolean | null
          is_limited: boolean | null
          is_lucky_draw: boolean | null
          auto_check_in: boolean
          auto_check_in_anytime: boolean
          is_open: boolean | null
          is_show_accepted: boolean | null
          max_quota: number | null
          notes: string | null
          requires_tracking: boolean | null
          sort_order: number | null
          subtitle: string | null
          tenure_id: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          deadline?: string | null
          description?: string | null
          event_id?: string | null
          fields?: Json | null
          id: string
          is_event_connected?: boolean | null
          is_limited?: boolean | null
          is_lucky_draw?: boolean | null
          is_open?: boolean | null
          auto_check_in?: boolean
          auto_check_in_anytime?: boolean
          is_show_accepted?: boolean | null
          max_quota?: number | null
          notes?: string | null
          requires_tracking?: boolean | null
          sort_order?: number | null
          subtitle?: string | null
          tenure_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          deadline?: string | null
          description?: string | null
          event_id?: string | null
          fields?: Json | null
          id?: string
          is_event_connected?: boolean | null
          is_limited?: boolean | null
          is_lucky_draw?: boolean | null
          is_open?: boolean | null
          is_show_accepted?: boolean | null
          auto_check_in?: boolean
          auto_check_in_anytime?: boolean
          max_quota?: number | null
          notes?: string | null
          requires_tracking?: boolean | null
          sort_order?: number | null
          subtitle?: string | null
          tenure_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "forms_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forms_tenure_id_fkey"
            columns: ["tenure_id"]
            isOneToOne: false
            referencedRelation: "tenures"
            referencedColumns: ["id"]
          },
        ]
      }
      galleries: {
        Row: {
          created_at: string | null
          date: string | null
          description: string | null
          division_id: string | null
          doc_links: Json | null
          event_id: string | null
          id: string
          photos: Json | null
          sort_order: number | null
          tenure_id: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          date?: string | null
          description?: string | null
          division_id?: string | null
          doc_links?: Json | null
          event_id?: string | null
          id: string
          photos?: Json | null
          sort_order?: number | null
          tenure_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string | null
          description?: string | null
          division_id?: string | null
          doc_links?: Json | null
          event_id?: string | null
          id?: string
          photos?: Json | null
          sort_order?: number | null
          tenure_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "galleries_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "galleries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "galleries_tenure_id_fkey"
            columns: ["tenure_id"]
            isOneToOne: false
            referencedRelation: "tenures"
            referencedColumns: ["id"]
          },
        ]
      }
      lucky_draws: {
        Row: {
          created_at: string | null
          details: Json | null
          drawn_at: string | null
          event_id: string
          form_id: string | null
          id: string
          prize_name: string
          sort_order: number | null
          submission_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          details?: Json | null
          drawn_at?: string | null
          event_id: string
          form_id?: string | null
          id: string
          prize_name?: string
          sort_order?: number | null
          submission_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          details?: Json | null
          drawn_at?: string | null
          event_id?: string
          form_id?: string | null
          id?: string
          prize_name?: string
          sort_order?: number | null
          submission_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lucky_draws_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lucky_draws_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lucky_draws_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          color: string | null
          created_at: string | null
          division_id: string | null
          id: string
          image: string | null
          motto: string | null
          name: string
          responsibilities: Json | null
          role_id: string | null
          sort_order: number | null
          sub_division_id: string | null
          tenure_id: string | null
          updated_at: string | null
          whatsapp: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          division_id?: string | null
          id: string
          image?: string | null
          motto?: string | null
          name: string
          responsibilities?: Json | null
          role_id?: string | null
          sort_order?: number | null
          sub_division_id?: string | null
          tenure_id?: string | null
          updated_at?: string | null
          whatsapp?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          division_id?: string | null
          id?: string
          image?: string | null
          motto?: string | null
          name?: string
          responsibilities?: Json | null
          role_id?: string | null
          sort_order?: number | null
          sub_division_id?: string | null
          tenure_id?: string | null
          updated_at?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "tenure_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_sub_division_id_fkey"
            columns: ["sub_division_id"]
            isOneToOne: false
            referencedRelation: "sub_divisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_tenure_id_fkey"
            columns: ["tenure_id"]
            isOneToOne: false
            referencedRelation: "tenures"
            referencedColumns: ["id"]
          },
        ]
      }
      page_settings: {
        Row: {
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      page_view_daily: {
        Row: {
          day: string
          page: string
          views: number
        }
        Insert: {
          day: string
          page: string
          views?: number
        }
        Update: {
          day?: string
          page?: string
          views?: number
        }
        Relationships: []
      }
      prayer_requests: {
        Row: {
          created_at: string | null
          id: string
          is_anonymous: boolean
          is_private: boolean
          prayed_count: number
          request: string
          requester_name: string
          status: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_anonymous?: boolean
          is_private?: boolean
          prayed_count?: number
          request: string
          requester_name?: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_anonymous?: boolean
          is_private?: boolean
          prayed_count?: number
          request?: string
          requester_name?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      pulse_responses: {
        Row: {
          comment: string
          created_at: string
          division_id: string | null
          id: number
          respondent_key: string
          score: number
          survey_id: string
        }
        Insert: {
          comment?: string
          created_at?: string
          division_id?: string | null
          id?: number
          respondent_key: string
          score: number
          survey_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          division_id?: string | null
          id?: number
          respondent_key?: string
          score?: number
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pulse_responses_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pulse_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "pulse_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      pulse_surveys: {
        Row: {
          closes_at: string | null
          comment_prompt: string
          created_at: string
          id: string
          is_open: boolean
          question: string
          title: string
          updated_at: string
        }
        Insert: {
          closes_at?: string | null
          comment_prompt?: string
          created_at?: string
          id: string
          is_open?: boolean
          question: string
          title: string
          updated_at?: string
        }
        Update: {
          closes_at?: string | null
          comment_prompt?: string
          created_at?: string
          id?: string
          is_open?: boolean
          question?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      sub_divisions: {
        Row: {
          code: string | null
          created_at: string | null
          description: string | null
          division_id: string
          id: string
          name: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          division_id: string
          id: string
          name: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          division_id?: string
          id?: string
          name?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sub_divisions_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          admin_notes: string | null
          checked_in_at: string | null
          created_at: string | null
          data: Json | null
          draw_excluded: boolean
          draw_excluded_at: string | null
          files: Json | null
          form_id: string | null
          id: string
          status: string
          updated_at: string | null
        }
        Insert: {
          admin_notes?: string | null
          checked_in_at?: string | null
          created_at?: string | null
          data?: Json | null
          draw_excluded?: boolean
          draw_excluded_at?: string | null
          files?: Json | null
          form_id?: string | null
          id: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          admin_notes?: string | null
          checked_in_at?: string | null
          created_at?: string | null
          data?: Json | null
          draw_excluded?: boolean
          draw_excluded_at?: string | null
          files?: Json | null
          form_id?: string | null
          id?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "submissions_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
        ]
      }
      tenure_roles: {
        Row: {
          created_at: string | null
          id: string
          level: string | null
          max_quota: number | null
          name: string
          requires_division: boolean | null
          requires_sub_division: boolean | null
          sort_order: number | null
          tenure_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id: string
          level?: string | null
          max_quota?: number | null
          name: string
          requires_division?: boolean | null
          requires_sub_division?: boolean | null
          sort_order?: number | null
          tenure_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          level?: string | null
          max_quota?: number | null
          name?: string
          requires_division?: boolean | null
          requires_sub_division?: boolean | null
          sort_order?: number | null
          tenure_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenure_roles_tenure_id_fkey"
            columns: ["tenure_id"]
            isOneToOne: false
            referencedRelation: "tenures"
            referencedColumns: ["id"]
          },
        ]
      }
      tenures: {
        Row: {
          code: string
          created_at: string | null
          hero_headline: string | null
          hero_highlight: string | null
          id: string
          is_active: boolean | null
          misi: Json | null
          sort_order: number | null
          theme_tagline: string | null
          title: string
          updated_at: string | null
          visi: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          hero_headline?: string | null
          hero_highlight?: string | null
          id: string
          is_active?: boolean | null
          misi?: Json | null
          sort_order?: number | null
          theme_tagline?: string | null
          title: string
          updated_at?: string | null
          visi?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          hero_headline?: string | null
          hero_highlight?: string | null
          id?: string
          is_active?: boolean | null
          misi?: Json | null
          sort_order?: number | null
          theme_tagline?: string | null
          title?: string
          updated_at?: string | null
          visi?: string | null
        }
        Relationships: []
      }
      worship_songs: {
        Row: {
          author: string | null
          category: string | null
          created_at: string | null
          id: string
          key_signature: string | null
          lyrics: string
          song_number: string | null
          sort_order: number | null
          title: string
          updated_at: string | null
          youtube_url: string | null
        }
        Insert: {
          author?: string | null
          category?: string | null
          created_at?: string | null
          id: string
          key_signature?: string | null
          lyrics: string
          song_number?: string | null
          sort_order?: number | null
          title: string
          updated_at?: string | null
          youtube_url?: string | null
        }
        Update: {
          author?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          key_signature?: string | null
          lyrics?: string
          song_number?: string | null
          sort_order?: number | null
          title?: string
          updated_at?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_admin_role: {
        Args: {
          p_display_name?: string
          p_division_id?: string
          p_email: string
          p_role: string
        }
        Returns: string
      }
      can_manage_division: { Args: { p_division_id: string }; Returns: boolean }
      can_manage_event: { Args: { p_event_id: string }; Returns: boolean }
      can_manage_form: { Args: { p_form_id: string }; Returns: boolean }
      check_in_registration: {
        Args: { p_code: string; p_event_id: string }
        Returns: {
          checked_in_at: string
          kind: string
          registration_id: string
          status: string
        }[]
      }
      get_certificate: {
        Args: { p_registration_id: string }
        Returns: {
          checked_in_at: string | null
          event_end: string | null
          event_id: string
          event_location: string | null
          event_start: string | null
          event_title: string
          participant_name: string | null
          registration_id: string
          signature_url: string | null
          signer_name: string | null
          signer_title: string | null
          status: string
          with_signature: boolean | null
        }[]
      }
      submit_pulse: {
        Args: { p_comment: string; p_device_id: string; p_division_id: string | null; p_score: number; p_survey_id: string }
        Returns: string
      }
      get_accepted_submissions: {
        Args: { p_form_id: string }
        Returns: {
          admin_notes: string
          created_at: string
          form_id: string
          id: string
          participant_detail: string
          participant_name: string
        }[]
      }
      get_event_attendees: {
        Args: { p_event_id: string }
        Returns: {
          attendance_mode: string
          attendee_name: string
          created_at: string
          id: string
        }[]
      }
      get_page_view_stats: {
        Args: { p_days?: number }
        Returns: {
          day: string
          page: string
          views: number
        }[]
      }
      get_prayer_wall: {
        Args: never
        Returns: {
          created_at: string
          display_name: string
          id: string
          prayed_count: number
          request: string
          status: string
        }[]
      }
      get_registration_counts: {
        Args: never
        Returns: {
          kind: string
          ref_id: string
          total: number
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      is_submission_value_taken: {
        Args: { p_field_id: string; p_form_id: string; p_value: string }
        Returns: boolean
      }
      is_super_admin: { Args: never; Returns: boolean }
      parse_wib_deadline: { Args: { p_deadline: string }; Returns: string }
      pray_for_request: { Args: { p_id: string }; Returns: number }
      revoke_admin_role: { Args: { p_user_id: string }; Returns: undefined }
      submit_form: {
        Args: { p_data: Json; p_files?: Json; p_form_id: string }
        Returns: string
      }
      submit_prayer_request: {
        Args: {
          p_is_anonymous?: boolean
          p_is_private?: boolean
          p_name: string
          p_request: string
        }
        Returns: string
      }
      submit_rsvp: {
        Args: {
          p_attendance_mode: string
          p_attendee_name: string
          p_event_id: string
          p_notes?: string
        }
        Returns: string
      }
      track_page_view: { Args: { p_page: string }; Returns: undefined }
      track_submissions: {
        Args: { p_query: string }
        Returns: {
          admin_notes: string
          created_at: string
          form_id: string
          id: string
          participant_detail: string
          participant_name: string
          status: string
        }[]
      }
      manage_self_check_in: {
        Args: { p_action?: string; p_event_id: string }
        Returns: {
          is_active: boolean
          token: string
        }[]
      }
      self_check_in: {
        Args: { p_code: string; p_token: string }
        Returns: {
          checked_in_at: string
          status: string
        }[]
      }
      self_check_in_info: {
        Args: { p_token: string }
        Returns: {
          event_end: string
          event_location: string
          event_start: string
          event_title: string
          key_labels: string[]
          mode: string
          state: string
        }[]
      }
      undo_check_in: {
        Args: { p_event_id: string; p_registration_id: string }
        Returns: undefined
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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

