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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      ad_spend: {
        Row: {
          campaign_id: string
          clicks: number
          created_at: string
          date: string
          id: string
          impressions: number
          leads_count: number
          spend_amount: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          clicks?: number
          created_at?: string
          date: string
          id?: string
          impressions?: number
          leads_count?: number
          spend_amount?: number
          user_id: string
        }
        Update: {
          campaign_id?: string
          clicks?: number
          created_at?: string
          date?: string
          id?: string
          impressions?: number
          leads_count?: number
          spend_amount?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_spend_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_insights: {
        Row: {
          action_label: string | null
          campaign_id: string | null
          created_at: string
          id: string
          is_applied: boolean | null
          is_dismissed: boolean | null
          message: string
          priority: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_label?: string | null
          campaign_id?: string | null
          created_at?: string
          id?: string
          is_applied?: boolean | null
          is_dismissed?: boolean | null
          message: string
          priority?: string
          user_id: string
        }
        Update: {
          action_label?: string | null
          campaign_id?: string | null
          created_at?: string
          id?: string
          is_applied?: boolean | null
          is_dismissed?: boolean | null
          message?: string
          priority?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_insights_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_tools: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          instrument_slugs: string[]
          is_active: boolean
          key: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          instrument_slugs?: string[]
          is_active?: boolean
          key: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          instrument_slugs?: string[]
          is_active?: boolean
          key?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          created_at: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          created_at: string
          feedback: string | null
          grade: number | null
          id: string
          notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submission_url: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          feedback?: string | null
          grade?: number | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submission_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          feedback?: string | null
          grade?: number | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submission_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          course_id: string | null
          created_at: string
          created_by: string | null
          due_days: number | null
          id: string
          instructions: string | null
          lesson_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          due_days?: number | null
          id?: string
          instructions?: string | null
          lesson_id: string
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          due_days?: number | null
          id?: string
          instructions?: string | null
          lesson_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses_admin_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          cost_per_lead: number | null
          created_at: string
          daily_budget: number
          health: Database["public"]["Enums"]["campaign_health"]
          id: string
          leads_count: number
          name: string
          platform: Database["public"]["Enums"]["ad_platform"]
          status: Database["public"]["Enums"]["campaign_status"]
          total_spent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_per_lead?: never
          created_at?: string
          daily_budget?: number
          health?: Database["public"]["Enums"]["campaign_health"]
          id?: string
          leads_count?: number
          name: string
          platform: Database["public"]["Enums"]["ad_platform"]
          status?: Database["public"]["Enums"]["campaign_status"]
          total_spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cost_per_lead?: never
          created_at?: string
          daily_budget?: number
          health?: Database["public"]["Enums"]["campaign_health"]
          id?: string
          leads_count?: number
          name?: string
          platform?: Database["public"]["Enums"]["ad_platform"]
          status?: Database["public"]["Enums"]["campaign_status"]
          total_spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          course_id: string | null
          course_title: string
          created_at: string
          id: string
          issued_at: string
          name_confirmed_at: string | null
          pdf_url: string | null
          student_name: string
          updated_at: string
          user_id: string
          verification_code: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          course_title: string
          created_at?: string
          id?: string
          issued_at?: string
          name_confirmed_at?: string | null
          pdf_url?: string | null
          student_name: string
          updated_at?: string
          user_id: string
          verification_code?: string
        }
        Update: {
          course_id?: string | null
          course_title?: string
          created_at?: string
          id?: string
          issued_at?: string
          name_confirmed_at?: string | null
          pdf_url?: string | null
          student_name?: string
          updated_at?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses_admin_view"
            referencedColumns: ["id"]
          },
        ]
      }
      chord_detections: {
        Row: {
          confidence: number | null
          created_at: string
          detected_chord: string | null
          fingers: string | null
          id: string
          image_path: string
          instrument: string
          notes: string[] | null
          raw_response: Json | null
          suggestions: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          detected_chord?: string | null
          fingers?: string | null
          id?: string
          image_path: string
          instrument: string
          notes?: string[] | null
          raw_response?: Json | null
          suggestions?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          detected_chord?: string | null
          fingers?: string | null
          id?: string
          image_path?: string
          instrument?: string
          notes?: string[] | null
          raw_response?: Json | null
          suggestions?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      class_sessions: {
        Row: {
          created_at: string
          duration_minutes: number
          group_id: string
          id: string
          join_url: string | null
          recording_url: string | null
          scheduled_at: string
          status: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number
          group_id: string
          id?: string
          join_url?: string | null
          recording_url?: string | null
          scheduled_at: string
          status?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number
          group_id?: string
          id?: string
          join_url?: string | null
          recording_url?: string | null
          scheduled_at?: string
          status?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      community_comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "community_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      community_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_id: string | null
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_levels: {
        Row: {
          level: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          level?: number
          user_id: string
        }
        Update: {
          level?: number
          user_id?: string
        }
        Relationships: []
      }
      community_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          content: string
          created_at: string
          id: string
          image_url: string | null
          pinned: boolean
          tag: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          pinned?: boolean
          tag?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          pinned?: boolean
          tag?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contact_leads: {
        Row: {
          attachment_paths: string[]
          created_at: string
          email: string
          full_name: string
          id: string
          message: string
          phone: string | null
          source: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_paths?: string[]
          created_at?: string
          email: string
          full_name: string
          id?: string
          message: string
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attachment_paths?: string[]
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          message?: string
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          sort_order: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number | null
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses_admin_view"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          access_type: string
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration_hours: number | null
          featured: boolean
          id: string
          individual_price_cents: number | null
          instructor_id: string | null
          instrument: Database["public"]["Enums"]["instrument_type"]
          is_published: boolean | null
          level: Database["public"]["Enums"]["course_level"]
          preview_video_url: string | null
          required_plan: Database["public"]["Enums"]["subscription_plan"] | null
          short_description: string | null
          slug: string | null
          stripe_price_id: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_type?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_hours?: number | null
          featured?: boolean
          id?: string
          individual_price_cents?: number | null
          instructor_id?: string | null
          instrument: Database["public"]["Enums"]["instrument_type"]
          is_published?: boolean | null
          level?: Database["public"]["Enums"]["course_level"]
          preview_video_url?: string | null
          required_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          short_description?: string | null
          slug?: string | null
          stripe_price_id?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          access_type?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_hours?: number | null
          featured?: boolean
          id?: string
          individual_price_cents?: number | null
          instructor_id?: string | null
          instrument?: Database["public"]["Enums"]["instrument_type"]
          is_published?: boolean | null
          level?: Database["public"]["Enums"]["course_level"]
          preview_video_url?: string | null
          required_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          short_description?: string | null
          slug?: string | null
          stripe_price_id?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructor_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_progressions: {
        Row: {
          chords: string[]
          created_at: string
          description: string | null
          id: string
          instrument: string
          key: string | null
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chords?: string[]
          created_at?: string
          description?: string | null
          id?: string
          instrument?: string
          key?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chords?: string[]
          created_at?: string
          description?: string | null
          id?: string
          instrument?: string
          key?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ear_training_sessions: {
        Row: {
          accuracy: number
          category: string
          correct: number
          count: number
          created_at: string
          id: string
          instrument: string | null
          level: string
          per_type: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy: number
          category: string
          correct: number
          count: number
          created_at?: string
          id?: string
          instrument?: string | null
          level: string
          per_type?: NonNullable<Json>
          user_id: string
        }
        Update: {
          accuracy?: number
          category?: string
          correct?: number
          count?: number
          created_at?: string
          id?: string
          instrument?: string | null
          level?: string
          per_type?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      email_log: {
        Row: {
          campaign_id: string | null
          created_at: string
          error_message: string | null
          id: string
          idempotency_key: string | null
          lead_id: string | null
          provider_id: string | null
          recipient_email: string
          status: string
          subject: string | null
          teacher_account_id: string | null
          template: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          idempotency_key?: string | null
          lead_id?: string | null
          provider_id?: string | null
          recipient_email: string
          status?: string
          subject?: string | null
          teacher_account_id?: string | null
          template: string
          user_id?: string | null
        }
        Update: {
          campaign_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          idempotency_key?: string | null
          lead_id?: string | null
          provider_id?: string | null
          recipient_email?: string
          status?: string
          subject?: string | null
          teacher_account_id?: string | null
          template?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_log_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "teacher_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "teacher_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_unsubscribes: {
        Row: {
          created_at: string
          email: string
          reason: string | null
          teacher_account_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          reason?: string | null
          teacher_account_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          reason?: string | null
          teacher_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_unsubscribes_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          course_id: string
          created_at: string
          expires_at: string | null
          id: string
          source: string
          status: string
          stripe_payment_intent_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          source?: string
          status?: string
          stripe_payment_intent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          source?: string
          status?: string
          stripe_payment_intent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses_admin_view"
            referencedColumns: ["id"]
          },
        ]
      }
      free_materials: {
        Row: {
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          instagram_keyword: string | null
          is_active: boolean
          pdf_path: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          instagram_keyword?: string | null
          is_active?: boolean
          pdf_path: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          instagram_keyword?: string | null
          is_active?: boolean
          pdf_path?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      group_students: {
        Row: {
          created_at: string
          group_id: string
          id: string
          instrument_slug: string
          joined_at: string
          left_at: string | null
          level_key: string | null
          membership_status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          instrument_slug: string
          joined_at?: string
          left_at?: string | null
          level_key?: string | null
          membership_status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          instrument_slug?: string
          joined_at?: string
          left_at?: string | null
          level_key?: string | null
          membership_status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_students_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          base_timezone: string
          capacity: number
          code: string
          created_at: string
          duration_minutes: number
          id: string
          instrument_slug: string
          is_active: boolean
          join_url: string | null
          level_key: string
          name: string
          start_time_utc: string
          teacher_name: string | null
          teacher_user_id: string | null
          trial_slots_limit: number
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          base_timezone?: string
          capacity?: number
          code: string
          created_at?: string
          duration_minutes?: number
          id?: string
          instrument_slug: string
          is_active?: boolean
          join_url?: string | null
          level_key: string
          name: string
          start_time_utc: string
          teacher_name?: string | null
          teacher_user_id?: string | null
          trial_slots_limit?: number
          updated_at?: string
          weekday?: number
        }
        Update: {
          base_timezone?: string
          capacity?: number
          code?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          instrument_slug?: string
          is_active?: boolean
          join_url?: string | null
          level_key?: string
          name?: string
          start_time_utc?: string
          teacher_name?: string | null
          teacher_user_id?: string | null
          trial_slots_limit?: number
          updated_at?: string
          weekday?: number
        }
        Relationships: []
      }
      human_checks: {
        Row: {
          answer: string[]
          created_at: string
          form: string | null
          id: string
          ip: string
          sent: boolean
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          answer: string[]
          created_at?: string
          form?: string | null
          id?: string
          ip: string
          sent?: boolean
          used_at?: string | null
        }
        Update: {
          answer?: string[]
          created_at?: string
          form?: string | null
          id?: string
          ip?: string
          sent?: boolean
          used_at?: string | null
        }
        Relationships: []
      }
      instructor_activity_logs: {
        Row: {
          action_type: string
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string | null
          id: string
          instructor_id: string
          metadata: Json | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          description: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          instructor_id: string
          metadata?: Json | null
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          instructor_id?: string
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "instructor_activity_logs_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructor_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_applications: {
        Row: {
          admin_notes: string | null
          availability: string | null
          bio: string
          created_at: string
          email: string
          full_name: string
          id: string
          instrument: string
          phone: string | null
          presentation_video_url: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sample_class_url: string | null
          status: Database["public"]["Enums"]["application_status"]
          timezone: string | null
          updated_at: string
          years_experience: number
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          availability?: string | null
          bio: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          instrument: string
          phone?: string | null
          presentation_video_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sample_class_url?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          timezone?: string | null
          updated_at?: string
          years_experience?: number
        }
        Update: {
          admin_notes?: string | null
          availability?: string | null
          bio?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          instrument?: string
          phone?: string | null
          presentation_video_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sample_class_url?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          timezone?: string | null
          updated_at?: string
          years_experience?: number
        }
        Relationships: []
      }
      instructor_profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          bio: string | null
          created_at: string
          id: string
          instrument: Database["public"]["Enums"]["instrument_type"]
          specialization: string | null
          status: string
          updated_at: string
          user_id: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          instrument: Database["public"]["Enums"]["instrument_type"]
          specialization?: string | null
          status?: string
          updated_at?: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          instrument?: Database["public"]["Enums"]["instrument_type"]
          specialization?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      instructor_students: {
        Row: {
          enrolled_at: string
          id: string
          instructor_id: string
          instrument: Database["public"]["Enums"]["instrument_type"]
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          enrolled_at?: string
          id?: string
          instructor_id: string
          instrument: Database["public"]["Enums"]["instrument_type"]
          status?: string
          student_id: string
        }
        Update: {
          enrolled_at?: string
          id?: string
          instructor_id?: string
          instrument?: Database["public"]["Enums"]["instrument_type"]
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_students_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructor_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      instrument_change_history: {
        Row: {
          changed_at: string
          from_instrument: string | null
          id: string
          to_instrument: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          from_instrument?: string | null
          id?: string
          to_instrument: string
          user_id: string
        }
        Update: {
          changed_at?: string
          from_instrument?: string | null
          id?: string
          to_instrument?: string
          user_id?: string
        }
        Relationships: []
      }
      instruments: {
        Row: {
          created_at: string
          emoji: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          emoji?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          campaign_id: string | null
          created_at: string
          email: string | null
          estimated_value: number | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          source: Database["public"]["Enums"]["ad_platform"]
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          created_at?: string
          email?: string | null
          estimated_value?: number | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          source: Database["public"]["Enums"]["ad_platform"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string | null
          created_at?: string
          email?: string | null
          estimated_value?: number | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          source?: Database["public"]["Enums"]["ad_platform"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_notes: {
        Row: {
          content: string
          created_at: string
          id: string
          is_bookmark: boolean
          lesson_id: string
          timestamp_seconds: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_bookmark?: boolean
          lesson_id: string
          timestamp_seconds?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_bookmark?: boolean
          lesson_id?: string
          timestamp_seconds?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_notes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          course_id: string | null
          created_at: string
          id: string
          last_position_seconds: number
          lesson_id: string
          updated_at: string
          user_id: string
          watch_count: number
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          last_position_seconds?: number
          lesson_id: string
          updated_at?: string
          user_id: string
          watch_count?: number
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          last_position_seconds?: number
          lesson_id?: string
          updated_at?: string
          user_id?: string
          watch_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses_admin_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          is_free_preview: boolean | null
          module_id: string
          sort_order: number | null
          title: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_free_preview?: boolean | null
          module_id: string
          sort_order?: number | null
          title: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_free_preview?: boolean | null
          module_id?: string
          sort_order?: number | null
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      levels: {
        Row: {
          created_at: string
          id: string
          key: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      live_class_registrations: {
        Row: {
          attended: boolean | null
          id: string
          live_class_id: string
          registered_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean | null
          id?: string
          live_class_id: string
          registered_at?: string
          user_id: string
        }
        Update: {
          attended?: boolean | null
          id?: string
          live_class_id?: string
          registered_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_class_registrations_live_class_id_fkey"
            columns: ["live_class_id"]
            isOneToOne: false
            referencedRelation: "live_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_class_registrations_live_class_id_fkey"
            columns: ["live_class_id"]
            isOneToOne: false
            referencedRelation: "live_classes_with_zoom"
            referencedColumns: ["id"]
          },
        ]
      }
      live_classes: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          instructor_id: string | null
          instrument: Database["public"]["Enums"]["instrument_type"] | null
          is_recorded: boolean | null
          max_attendees: number | null
          recording_url: string | null
          required_plan: Database["public"]["Enums"]["subscription_plan"] | null
          scheduled_at: string
          title: string
          zoom_join_url: string | null
          zoom_meeting_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructor_id?: string | null
          instrument?: Database["public"]["Enums"]["instrument_type"] | null
          is_recorded?: boolean | null
          max_attendees?: number | null
          recording_url?: string | null
          required_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          scheduled_at: string
          title: string
          zoom_join_url?: string | null
          zoom_meeting_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructor_id?: string | null
          instrument?: Database["public"]["Enums"]["instrument_type"] | null
          is_recorded?: boolean | null
          max_attendees?: number | null
          recording_url?: string | null
          required_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          scheduled_at?: string
          title?: string
          zoom_join_url?: string | null
          zoom_meeting_id?: string | null
        }
        Relationships: []
      }
      material_leads: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          instagram_handle: string | null
          material_id: string | null
          notes: string | null
          phone: string | null
          source: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          instagram_handle?: string | null
          material_id?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          instagram_handle?: string | null
          material_id?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_leads_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "free_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          brand: string | null
          created_at: string
          exp_month: number | null
          exp_year: number | null
          id: string
          is_default: boolean
          last4: string | null
          provider: string
          provider_customer_id: string | null
          provider_method_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          id?: string
          is_default?: boolean
          last4?: string | null
          provider?: string
          provider_customer_id?: string | null
          provider_method_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          id?: string
          is_default?: boolean
          last4?: string | null
          provider?: string
          provider_customer_id?: string | null
          provider_method_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plan_ai_tools: {
        Row: {
          ai_tool_key: string
          created_at: string
          enabled: boolean
          id: string
          plan_key: string
        }
        ComputedFields: never
        Insert: {
          ai_tool_key: string
          created_at?: string
          enabled?: boolean
          id?: string
          plan_key: string
        }
        Update: {
          ai_tool_key?: string
          created_at?: string
          enabled?: boolean
          id?: string
          plan_key?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          advanced_content: boolean
          ai_tool_limit: number | null
          allow_practice_submissions: boolean
          allow_teacher_feedback: boolean
          created_at: string
          currency: string
          id: string
          is_active: boolean
          is_popular: boolean
          key: string
          name: string
          price_cents: number
          progress_tier: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advanced_content?: boolean
          ai_tool_limit?: number | null
          allow_practice_submissions?: boolean
          allow_teacher_feedback?: boolean
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          is_popular?: boolean
          key: string
          name: string
          price_cents: number
          progress_tier?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          advanced_content?: boolean
          ai_tool_limit?: number | null
          allow_practice_submissions?: boolean
          allow_teacher_feedback?: boolean
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          is_popular?: boolean
          key?: string
          name?: string
          price_cents?: number
          progress_tier?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      practice_sessions: {
        Row: {
          created_at: string
          date: string
          duration_minutes: number
          id: string
          instrument: string
          notes: string | null
          user_id: string
          weekly_goal_minutes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          duration_minutes?: number
          id?: string
          instrument?: string
          notes?: string | null
          user_id: string
          weekly_goal_minutes?: number
        }
        Update: {
          created_at?: string
          date?: string
          duration_minutes?: number
          id?: string
          instrument?: string
          notes?: string | null
          user_id?: string
          weekly_goal_minutes?: number
        }
        Relationships: []
      }
      practice_submissions: {
        Row: {
          created_at: string
          feedback: string | null
          id: string
          instrument: string | null
          media_path: string
          media_type: string
          notes: string | null
          priority: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_name: string | null
          status: string
          student_id: string
          student_name: string
          teacher_account_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback?: string | null
          id?: string
          instrument?: string | null
          media_path: string
          media_type: string
          notes?: string | null
          priority?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_name?: string | null
          status?: string
          student_id: string
          student_name: string
          teacher_account_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          feedback?: string | null
          id?: string
          instrument?: string | null
          media_path?: string
          media_type?: string
          notes?: string | null
          priority?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_name?: string | null
          status?: string
          student_id?: string
          student_name?: string
          teacher_account_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_submissions_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      private_lesson_orders: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          instrument_slug: string
          package_type: string
          provider_reference: string | null
          sessions_total: number
          sessions_used: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          instrument_slug: string
          package_type?: string
          provider_reference?: string | null
          sessions_total?: number
          sessions_used?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          instrument_slug?: string
          package_type?: string
          provider_reference?: string | null
          sessions_total?: number
          sessions_used?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          country: string | null
          created_at: string
          enabled_instruments: string[]
          full_name: string | null
          id: string
          phone: string | null
          preferred_instrument: string | null
          preferred_language: string | null
          primary_instrument: string | null
          subscription_expires_at: string | null
          subscription_plan:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          subscription_status: string | null
          timezone: string | null
          trial_used: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          enabled_instruments?: string[]
          full_name?: string | null
          id?: string
          phone?: string | null
          preferred_instrument?: string | null
          preferred_language?: string | null
          primary_instrument?: string | null
          subscription_expires_at?: string | null
          subscription_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          subscription_status?: string | null
          timezone?: string | null
          trial_used?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          enabled_instruments?: string[]
          full_name?: string | null
          id?: string
          phone?: string | null
          preferred_instrument?: string | null
          preferred_language?: string | null
          primary_instrument?: string | null
          subscription_expires_at?: string | null
          subscription_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          subscription_status?: string | null
          timezone?: string | null
          trial_used?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_songs: {
        Row: {
          artist: string
          chords: string[] | null
          created_at: string
          difficulty: string | null
          id: string
          key: string | null
          progression: Json | null
          similar_songs: string[] | null
          song_title: string
          structure: Json | null
          tempo: string | null
          time_signature: string | null
          tips: string[] | null
          updated_at: string
          user_id: string
          video_id: string | null
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          artist: string
          chords?: string[] | null
          created_at?: string
          difficulty?: string | null
          id?: string
          key?: string | null
          progression?: Json | null
          similar_songs?: string[] | null
          song_title: string
          structure?: Json | null
          tempo?: string | null
          time_signature?: string | null
          tips?: string[] | null
          updated_at?: string
          user_id: string
          video_id?: string | null
          youtube_url: string
        }
        Update: {
          artist?: string
          chords?: string[] | null
          created_at?: string
          difficulty?: string | null
          id?: string
          key?: string | null
          progression?: Json | null
          similar_songs?: string[] | null
          song_title?: string
          structure?: Json | null
          tempo?: string | null
          time_signature?: string | null
          tips?: string[] | null
          updated_at?: string
          user_id?: string
          video_id?: string | null
          youtube_url?: string
        }
        Relationships: []
      }
      score_assignments: {
        Row: {
          completed_at: string | null
          created_at: string
          due_at: string | null
          id: string
          instructions: string | null
          score_id: string
          status: string
          student_notes: string | null
          student_user_id: string | null
          teacher_account_id: string
          teacher_student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          instructions?: string | null
          score_id: string
          status?: string
          student_notes?: string | null
          student_user_id?: string | null
          teacher_account_id: string
          teacher_student_id: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          instructions?: string | null
          score_id?: string
          status?: string
          student_notes?: string | null
          student_user_id?: string | null
          teacher_account_id?: string
          teacher_student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "score_assignments_score_id_fkey"
            columns: ["score_id"]
            isOneToOne: false
            referencedRelation: "scores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_assignments_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_assignments_teacher_student_id_fkey"
            columns: ["teacher_student_id"]
            isOneToOne: false
            referencedRelation: "teacher_students"
            referencedColumns: ["id"]
          },
        ]
      }
      scores: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          description: string | null
          id: string
          instrument: string
          is_public: boolean
          key_signature: string
          level: string | null
          share_code: string
          tempo: number
          time_signature: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          instrument?: string
          is_public?: boolean
          key_signature?: string
          level?: string | null
          share_code?: string
          tempo?: number
          time_signature?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          instrument?: string
          is_public?: boolean
          key_signature?: string
          level?: string | null
          share_code?: string
          tempo?: number
          time_signature?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      song_corrections: {
        Row: {
          corrected_analysis: NonNullable<Json>
          created_at: string
          id: string
          updated_at: string
          user_id: string
          video_id: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          corrected_analysis: NonNullable<Json>
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          video_id: string
          youtube_url?: string | null
        }
        Update: {
          corrected_analysis?: NonNullable<Json>
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          video_id?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      subscription_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          instrument_slug: string | null
          metadata: NonNullable<Json>
          plan_key: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          instrument_slug?: string | null
          metadata?: NonNullable<Json>
          plan_key?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          instrument_slug?: string | null
          metadata?: NonNullable<Json>
          plan_key?: string | null
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          status: string
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      teacher_accounts: {
        Row: {
          avatar_url: string | null
          bio: string | null
          contact_email: string | null
          created_at: string
          id: string
          invite_code: string
          notify_class_reminder: boolean
          notify_new_assignment: boolean
          notify_new_class: boolean
          owner_user_id: string
          phone: string | null
          plan: Database["public"]["Enums"]["teacher_plan"]
          primary_instrument: string | null
          public_slug: string | null
          seat_limit: number
          status: Database["public"]["Enums"]["teacher_account_status"]
          studio_name: string
          subscription_expires_at: string | null
          trial_ends_at: string
          updated_at: string
          zoom_email: string | null
          zoom_room_url: string | null
          studio_is_active: boolean | null
        }
        ComputedFields: "studio_is_active"
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          contact_email?: string | null
          created_at?: string
          id?: string
          invite_code?: string
          notify_class_reminder?: boolean
          notify_new_assignment?: boolean
          notify_new_class?: boolean
          owner_user_id: string
          phone?: string | null
          plan?: Database["public"]["Enums"]["teacher_plan"]
          primary_instrument?: string | null
          public_slug?: string | null
          seat_limit?: number
          status?: Database["public"]["Enums"]["teacher_account_status"]
          studio_name: string
          subscription_expires_at?: string | null
          trial_ends_at?: string
          updated_at?: string
          zoom_email?: string | null
          zoom_room_url?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          contact_email?: string | null
          created_at?: string
          id?: string
          invite_code?: string
          notify_class_reminder?: boolean
          notify_new_assignment?: boolean
          notify_new_class?: boolean
          owner_user_id?: string
          phone?: string | null
          plan?: Database["public"]["Enums"]["teacher_plan"]
          primary_instrument?: string | null
          public_slug?: string | null
          seat_limit?: number
          status?: Database["public"]["Enums"]["teacher_account_status"]
          studio_name?: string
          subscription_expires_at?: string | null
          trial_ends_at?: string
          updated_at?: string
          zoom_email?: string | null
          zoom_room_url?: string | null
        }
        Relationships: []
      }
      teacher_announcements: {
        Row: {
          audience: string
          body: string
          created_at: string
          id: string
          link: string | null
          send_email: boolean
          teacher_account_id: string
          teacher_student_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body: string
          created_at?: string
          id?: string
          link?: string | null
          send_email?: boolean
          teacher_account_id: string
          teacher_student_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          send_email?: boolean
          teacher_account_id?: string
          teacher_student_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_announcements_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_announcements_teacher_student_id_fkey"
            columns: ["teacher_student_id"]
            isOneToOne: false
            referencedRelation: "teacher_students"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_assignments: {
        Row: {
          completed_at: string | null
          created_at: string
          due_at: string | null
          id: string
          instructions: string | null
          score_id: string | null
          status: string
          student_notes: string | null
          teacher_account_id: string
          teacher_student_id: string
          title: string
          tool_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          instructions?: string | null
          score_id?: string | null
          status?: string
          student_notes?: string | null
          teacher_account_id: string
          teacher_student_id: string
          title: string
          tool_key?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_at?: string | null
          id?: string
          instructions?: string | null
          score_id?: string | null
          status?: string
          student_notes?: string | null
          teacher_account_id?: string
          teacher_student_id?: string
          title?: string
          tool_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_assignments_score_id_fkey"
            columns: ["score_id"]
            isOneToOne: false
            referencedRelation: "scores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_teacher_student_id_fkey"
            columns: ["teacher_student_id"]
            isOneToOne: false
            referencedRelation: "teacher_students"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_campaigns: {
        Row: {
          audience: string
          body: string
          created_at: string
          cta_label: string | null
          cta_url: string | null
          failed_count: number
          id: string
          name: string
          recipients_count: number
          sent_at: string | null
          sent_count: number
          stage_filter: string | null
          status: string
          subject: string
          teacher_account_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          failed_count?: number
          id?: string
          name: string
          recipients_count?: number
          sent_at?: string | null
          sent_count?: number
          stage_filter?: string | null
          status?: string
          subject: string
          teacher_account_id: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          failed_count?: number
          id?: string
          name?: string
          recipients_count?: number
          sent_at?: string | null
          sent_count?: number
          stage_filter?: string | null
          status?: string
          subject?: string
          teacher_account_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_campaigns_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_class_registrations: {
        Row: {
          attended: boolean
          id: string
          live_class_id: string
          registered_at: string
          student_user_id: string
          teacher_account_id: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean
          id?: string
          live_class_id: string
          registered_at?: string
          student_user_id: string
          teacher_account_id: string
        }
        Update: {
          attended?: boolean
          id?: string
          live_class_id?: string
          registered_at?: string
          student_user_id?: string
          teacher_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_class_registrations_live_class_id_fkey"
            columns: ["live_class_id"]
            isOneToOne: false
            referencedRelation: "teacher_live_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_class_registrations_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_courses: {
        Row: {
          cover_image_url: string | null
          created_at: string
          description: string | null
          id: string
          instrument: string | null
          is_published: boolean
          level: string
          sort_order: number
          teacher_account_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          instrument?: string | null
          is_published?: boolean
          level?: string
          sort_order?: number
          teacher_account_id: string
          title: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          instrument?: string | null
          is_published?: boolean
          level?: string
          sort_order?: number
          teacher_account_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_courses_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_email_settings: {
        Row: {
          account_id: string
          brand_color: string | null
          created_at: string
          from_name: string | null
          id: string
          logo_url: string | null
          reply_to_email: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          brand_color?: string | null
          created_at?: string
          from_name?: string | null
          id?: string
          logo_url?: string | null
          reply_to_email?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          brand_color?: string | null
          created_at?: string
          from_name?: string | null
          id?: string
          logo_url?: string | null
          reply_to_email?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_email_settings_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_lead_activities: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          lead_id: string
          note: string | null
          teacher_account_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id: string
          note?: string | null
          teacher_account_id: string
          type?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string
          note?: string | null
          teacher_account_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "teacher_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_lead_activities_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_leads: {
        Row: {
          converted_student_id: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          instrument: string | null
          last_contacted_at: string | null
          marketing_opt_in: boolean
          message: string | null
          notes: string | null
          phone: string | null
          source: string
          stage: string
          teacher_account_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          converted_student_id?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          instrument?: string | null
          last_contacted_at?: string | null
          marketing_opt_in?: boolean
          message?: string | null
          notes?: string | null
          phone?: string | null
          source?: string
          stage?: string
          teacher_account_id: string
          updated_at?: string
        }
        Update: {
          converted_student_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          instrument?: string | null
          last_contacted_at?: string | null
          marketing_opt_in?: boolean
          message?: string | null
          notes?: string | null
          phone?: string | null
          source?: string
          stage?: string
          teacher_account_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_leads_converted_student_id_fkey"
            columns: ["converted_student_id"]
            isOneToOne: false
            referencedRelation: "teacher_students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_leads_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          created_at: string
          id: string
          last_position_seconds: number
          student_user_id: string
          teacher_account_id: string
          teacher_lesson_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          last_position_seconds?: number
          student_user_id: string
          teacher_account_id: string
          teacher_lesson_id: string
          updated_at?: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          last_position_seconds?: number
          student_user_id?: string
          teacher_account_id?: string
          teacher_lesson_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_lesson_progress_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_lesson_progress_teacher_lesson_id_fkey"
            columns: ["teacher_lesson_id"]
            isOneToOne: false
            referencedRelation: "teacher_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_lessons: {
        Row: {
          attachment_url: string | null
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          sort_order: number
          teacher_account_id: string
          teacher_course_id: string
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          sort_order?: number
          teacher_account_id: string
          teacher_course_id: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          sort_order?: number
          teacher_account_id?: string
          teacher_course_id?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_lessons_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_lessons_teacher_course_id_fkey"
            columns: ["teacher_course_id"]
            isOneToOne: false
            referencedRelation: "teacher_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_live_classes: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          instrument: string | null
          is_published: boolean
          join_url: string | null
          level: string | null
          max_attendees: number | null
          meeting_id: string | null
          passcode: string | null
          recording_url: string | null
          scheduled_at: string
          status: string
          teacher_account_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          instrument?: string | null
          is_published?: boolean
          join_url?: string | null
          level?: string | null
          max_attendees?: number | null
          meeting_id?: string | null
          passcode?: string | null
          recording_url?: string | null
          scheduled_at: string
          status?: string
          teacher_account_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          instrument?: string | null
          is_published?: boolean
          join_url?: string | null
          level?: string | null
          max_attendees?: number | null
          meeting_id?: string | null
          passcode?: string | null
          recording_url?: string | null
          scheduled_at?: string
          status?: string
          teacher_account_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_live_classes_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_questions: {
        Row: {
          answer: string | null
          answered_at: string | null
          answered_by: string | null
          body: string
          created_at: string
          id: string
          image_url: string | null
          instructor_id: string | null
          instrument: Database["public"]["Enums"]["instrument_type"]
          status: string
          student_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          body: string
          created_at?: string
          id?: string
          image_url?: string | null
          instructor_id?: string | null
          instrument: Database["public"]["Enums"]["instrument_type"]
          status?: string
          student_id: string
          title: string
          updated_at?: string
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          body?: string
          created_at?: string
          id?: string
          image_url?: string | null
          instructor_id?: string | null
          instrument?: Database["public"]["Enums"]["instrument_type"]
          status?: string
          student_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      teacher_stripe_accounts: {
        Row: {
          account_id: string
          application_fee_bps: number
          charges_enabled: boolean
          created_at: string
          default_currency: string
          details_submitted: boolean
          id: string
          monthly_price: number | null
          payouts_enabled: boolean
          status: string
          stripe_account_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          application_fee_bps?: number
          charges_enabled?: boolean
          created_at?: string
          default_currency?: string
          details_submitted?: boolean
          id?: string
          monthly_price?: number | null
          payouts_enabled?: boolean
          status?: string
          stripe_account_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          application_fee_bps?: number
          charges_enabled?: boolean
          created_at?: string
          default_currency?: string
          details_submitted?: boolean
          id?: string
          monthly_price?: number | null
          payouts_enabled?: boolean
          status?: string
          stripe_account_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_stripe_accounts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_students: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          instrument: string | null
          invited_at: string
          joined_at: string | null
          level: string | null
          notes: string | null
          phone: string | null
          status: Database["public"]["Enums"]["teacher_student_status"]
          student_user_id: string | null
          teacher_account_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          instrument?: string | null
          invited_at?: string
          joined_at?: string | null
          level?: string | null
          notes?: string | null
          phone?: string | null
          status?: Database["public"]["Enums"]["teacher_student_status"]
          student_user_id?: string | null
          teacher_account_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          instrument?: string | null
          invited_at?: string
          joined_at?: string | null
          level?: string | null
          notes?: string | null
          phone?: string | null
          status?: Database["public"]["Enums"]["teacher_student_status"]
          student_user_id?: string | null
          teacher_account_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_students_teacher_account_id_fkey"
            columns: ["teacher_account_id"]
            isOneToOne: false
            referencedRelation: "teacher_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          author_name: string
          avatar_url: string | null
          created_at: string
          id: string
          is_approved: boolean
          quote: string
          role_or_instrument: string | null
          sort_order: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_name: string
          avatar_url?: string | null
          created_at?: string
          id?: string
          is_approved?: boolean
          quote: string
          role_or_instrument?: string | null
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          author_name?: string
          avatar_url?: string | null
          created_at?: string
          id?: string
          is_approved?: boolean
          quote?: string
          role_or_instrument?: string | null
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      trials: {
        Row: {
          canceled_at: string | null
          converted_at: string | null
          created_at: string
          ends_at: string
          id: string
          instrument_slug: string | null
          plan_key: string
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          canceled_at?: string | null
          converted_at?: string | null
          created_at?: string
          ends_at: string
          id?: string
          instrument_slug?: string | null
          plan_key: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          canceled_at?: string | null
          converted_at?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          instrument_slug?: string | null
          plan_key?: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_instruments: {
        Row: {
          activated_at: string
          created_at: string
          id: string
          instrument_slug: string
          level_key: string | null
          paused_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string
          created_at?: string
          id?: string
          instrument_slug: string
          level_key?: string | null
          paused_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string
          created_at?: string
          id?: string
          instrument_slug?: string
          level_key?: string | null
          paused_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_progress: {
        Row: {
          completed: boolean | null
          created_at: string
          id: string
          last_watched_at: string | null
          lesson_id: string
          progress_percent: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          created_at?: string
          id?: string
          last_watched_at?: string | null
          lesson_id: string
          progress_percent?: number | null
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          id?: string
          last_watched_at?: string | null
          lesson_id?: string
          progress_percent?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      courses_admin_view: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          duration_hours: number | null
          id: string | null
          instrument: Database["public"]["Enums"]["instrument_type"] | null
          is_published: boolean | null
          level: Database["public"]["Enums"]["course_level"] | null
          required_plan: Database["public"]["Enums"]["subscription_plan"] | null
          thumbnail_url: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration_hours?: number | null
          id?: string | null
          instrument?: Database["public"]["Enums"]["instrument_type"] | null
          is_published?: boolean | null
          level?: Database["public"]["Enums"]["course_level"] | null
          required_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration_hours?: number | null
          id?: string | null
          instrument?: Database["public"]["Enums"]["instrument_type"] | null
          is_published?: boolean | null
          level?: Database["public"]["Enums"]["course_level"] | null
          required_plan?:
            | Database["public"]["Enums"]["subscription_plan"]
            | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      live_classes_with_zoom: {
        Row: {
          can_join: boolean | null
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          has_recording: boolean | null
          id: string | null
          instructor_id: string | null
          instrument: Database["public"]["Enums"]["instrument_type"] | null
          is_recorded: boolean | null
          is_registered: boolean | null
          max_attendees: number | null
          recording_url: string | null
          registered_count: number | null
          required_plan: Database["public"]["Enums"]["subscription_plan"] | null
          scheduled_at: string | null
          title: string | null
          zoom_join_url: string | null
          zoom_meeting_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      active_instrument: { Args: { _user_id: string }; Returns: string }
      admin_studio_payment_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_id: string
          charges_enabled: boolean
          connected: boolean
        }[]
      }
      broadcast_notification: {
        Args: {
          _body?: string
          _instrument?: string
          _link?: string
          _title: string
        }
        Returns: number
      }
      can_access_instrument: {
        Args: { _instrument: string; _user_id: string }
        Returns: boolean
      }
      can_review_practice: {
        Args: { _instrument: string; _teacher_account_id: string }
        Returns: boolean
      }
      can_start_trial: { Args: { _user_id: string }; Returns: boolean }
      can_submit_practice: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_use_ai_tool: {
        Args: { _tool_key: string; _user_id: string }
        Returns: boolean
      }
      claim_studio_invite: {
        Args: { _invite_code: string }
        Returns: {
          account_id: string
          joined: boolean
          message: string
          studio_name: string
        }[]
      }
      community_authors: {
        Args: { _ids: string[] }
        Returns: {
          avatar_url: string
          full_name: string
          instrument: string
          is_team: boolean
          level: number
          user_id: string
        }[]
      }
      community_check_level: { Args: { _user_id: string }; Returns: undefined }
      community_level: { Args: { _points: number }; Returns: number }
      community_points: {
        Args: { _only?: string; _since?: string }
        Returns: {
          points: number
          user_id: string
        }[]
      }
      community_ranking: {
        Args: { _days?: number }
        Returns: {
          avatar_url: string
          full_name: string
          instrument: string
          level: number
          place: number
          points: number
          total: number
          user_id: string
        }[]
      }
      confirm_certificate_name: {
        Args: { _id: string; _name: string }
        Returns: undefined
      }
      crm_stats: {
        Args: { _account_id: string }
        Returns: {
          contacted: number
          emails_30d: number
          enrolled: number
          lost: number
          new_leads: number
          total: number
          trials: number
        }[]
      }
      current_entitlement: {
        Args: { _user_id: string }
        Returns: {
          advanced_content: boolean
          ai_tool_limit: number
          allow_practice_submissions: boolean
          allow_teacher_feedback: boolean
          current_period_end: string
          instrument_slug: string
          is_admin: boolean
          level_key: string
          plan_key: string
          status: string
          trial_days_left: number
          trial_ends_at: string
        }[]
      }
      get_user_instrument: { Args: { _user_id: string }; Returns: string }
      get_user_plan: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["subscription_plan"]
      }
      group_seat_counts: {
        Args: { _group_id: string }
        Returns: {
          total: number
          trials: number
        }[]
      }
      has_course_access: {
        Args: { _course_id: string; _user_id: string }
        Returns: boolean
      }
      has_instrument_access: {
        Args: { _instrument: string; _user_id: string }
        Returns: boolean
      }
      has_pro_access: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      human_gate: {
        Args: {
          _check: string
          _form: string
          _keys: string[]
          _max_hour: number
          _trap: string
        }
        Returns: string
      }
      is_homework_score: { Args: { _score_id: string }; Returns: boolean }
      is_student_of_account: { Args: { _account_id: string }; Returns: boolean }
      join_group: {
        Args: { _group_id: string }
        Returns: {
          message: string
          ok: boolean
        }[]
      }
      mark_notifications_read: { Args: { _ids?: string[] }; Returns: number }
      my_pending_invite: { Args: Record<PropertyKey, never>; Returns: string }
      my_studio_account_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      my_teacher_account_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      new_human_check: { Args: Record<PropertyKey, never>; Returns: Json }
      owns_teacher_account: { Args: { _account_id: string }; Returns: boolean }
      plan_covers_live_class: {
        Args: {
          _instrument: string
          _is_admin: boolean
          _plan: string
          _required: string
          _slug: string
          _status: string
        }
        Returns: boolean
      }
      practice_reviewers: {
        Args: { _id: string }
        Returns: {
          link: string
          user_id: string
        }[]
      }
      push_notification: {
        Args: {
          _body?: string
          _link?: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: string
      }
      question_recipients: {
        Args: { _id: string }
        Returns: {
          link: string
          user_id: string
        }[]
      }
      request_origin: { Args: Record<PropertyKey, never>; Returns: string }
      reserved_studio_slug: { Args: { _slug: string }; Returns: boolean }
      review_practice: {
        Args: { _feedback: string; _id: string }
        Returns: undefined
      }
      run_email_automations: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      save_studio_email_settings: {
        Args: {
          _account_id: string
          _brand_color?: string
          _from_name: string
          _logo_url?: string
          _reply_to_email: string
        }
        Returns: {
          message: string
          ok: boolean
        }[]
      }
      save_studio_pricing: {
        Args: { _account_id: string; _currency: string; _monthly_price: number }
        Returns: {
          message: string
          ok: boolean
        }[]
      }
      set_active_instrument: {
        Args: { _instrument: string; _level?: string }
        Returns: {
          message: string
          ok: boolean
        }[]
      }
      set_studio_slug: {
        Args: { _slug: string }
        Returns: {
          message: string
          ok: boolean
          slug: string
        }[]
      }
      slugify: { Args: { input: string }; Returns: string }
      start_trial: {
        Args: { _instrument?: string; _plan_key: string }
        Returns: {
          message: string
          ok: boolean
          trial_ends_at: string
        }[]
      }
      studio_email_identity: {
        Args: { _account_id: string }
        Returns: {
          brand_color: string
          from_name: string
          logo_url: string
          reply_to_email: string
          studio_name: string
        }[]
      }
      studio_is_active: {
        Args: {
          a: Omit<
            Database["public"]["Tables"]["teacher_accounts"]["Row"],
            Database["public"]["Tables"]["teacher_accounts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      studio_payment_status: {
        Args: { _account_id: string }
        Returns: {
          charges_enabled: boolean
          default_currency: string
          details_submitted: boolean
          monthly_price: number
          payouts_enabled: boolean
          status: string
          stripe_account_id: string
        }[]
      }
      studio_public_profile: {
        Args: { _slug: string }
        Returns: {
          avatar_url: string
          bio: string
          invite_code: string
          is_active: boolean
          primary_instrument: string
          public_slug: string
          studio_name: string
        }[]
      }
      studio_status: {
        Args: { _account_id: string }
        Returns: {
          days_left: number
          is_active: boolean
          plan: string
          seat_limit: number
          seats_used: number
          status: string
        }[]
      }
      submit_contact: {
        Args: {
          _check: string
          _email: string
          _full_name: string
          _keys: string[]
          _message: string
          _phone?: string
          _source?: string
          _trap: string
        }
        Returns: string
      }
      submit_material_lead: {
        Args: {
          _check: string
          _email: string
          _full_name: string
          _instagram?: string
          _keys: string[]
          _material_id: string
          _phone?: string
          _trap: string
        }
        Returns: string
      }
      submit_practice: {
        Args: { _media_path: string; _notes: string; _title: string }
        Returns: string
      }
      submit_studio_lead: {
        Args: {
          _check: string
          _email: string
          _full_name: string
          _instrument?: string
          _invite_code: string
          _keys: string[]
          _message?: string
          _phone?: string
          _trap: string
        }
        Returns: string
      }
      submit_teacher_application: {
        Args: {
          _availability?: string
          _bio: string
          _check: string
          _class_url?: string
          _email: string
          _full_name: string
          _instrument: string
          _keys: string[]
          _phone?: string
          _timezone?: string
          _trap: string
          _video_url?: string
          _years: number
        }
        Returns: string
      }
      submit_teacher_lead: {
        Args: {
          _email: string
          _full_name: string
          _instrument?: string
          _invite_code: string
          _message?: string
          _phone?: string
        }
        Returns: {
          message: string
          ok: boolean
          studio_name: string
        }[]
      }
      teacher_seats_used: { Args: { _account_id: string }; Returns: number }
      unsubscribe_email: { Args: { _email: string }; Returns: boolean }
      valid_email: { Args: { _email: string }; Returns: boolean }
      verify_certificate: {
        Args: { _code: string }
        Returns: {
          course_title: string
          id: string
          issued_at: string
          student_name: string
          verification_code: string
        }[]
      }
    }
    Enums: {
      ad_platform: "facebook" | "instagram" | "tiktok" | "google"
      app_role: "admin" | "instructor" | "student"
      application_status: "pending" | "approved" | "rejected"
      campaign_health: "healthy" | "needs_optimization" | "underperforming"
      campaign_status: "active" | "paused" | "completed" | "draft"
      course_level: "beginner" | "intermediate" | "advanced"
      instrument_type:
        | "guitar"
        | "piano"
        | "drums"
        | "banjo"
        | "electric_guitar"
        | "bass"
        | "trumpet"
        | "production"
      lead_status: "new" | "contacted" | "qualified" | "closed" | "lost"
      subscription_plan: "basic" | "standard" | "pro" | "production"
      teacher_account_status: "trial" | "active" | "suspended" | "canceled"
      teacher_plan: "starter" | "pro" | "academy"
      teacher_student_status: "invited" | "active" | "inactive"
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
    Enums: {
      ad_platform: ["facebook", "instagram", "tiktok", "google"],
      app_role: ["admin", "instructor", "student"],
      application_status: ["pending", "approved", "rejected"],
      campaign_health: ["healthy", "needs_optimization", "underperforming"],
      campaign_status: ["active", "paused", "completed", "draft"],
      course_level: ["beginner", "intermediate", "advanced"],
      instrument_type: [
        "guitar",
        "piano",
        "drums",
        "banjo",
        "electric_guitar",
        "bass",
        "trumpet",
        "production",
      ],
      lead_status: ["new", "contacted", "qualified", "closed", "lost"],
      subscription_plan: ["basic", "standard", "pro", "production"],
      teacher_account_status: ["trial", "active", "suspended", "canceled"],
      teacher_plan: ["starter", "pro", "academy"],
      teacher_student_status: ["invited", "active", "inactive"],
    },
  },
} as const
