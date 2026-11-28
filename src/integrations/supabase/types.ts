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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_providers: {
        Row: {
          base_url: string
          created_at: string
          id: string
          name: string
          selected_model: string
          status: string
          temperature: number
        }
        Insert: {
          base_url: string
          created_at?: string
          id?: string
          name: string
          selected_model: string
          status?: string
          temperature?: number
        }
        Update: {
          base_url?: string
          created_at?: string
          id?: string
          name?: string
          selected_model?: string
          status?: string
          temperature?: number
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          completion_tokens: number
          created_at: string
          estimated_cost_idr: number
          feature_used: string | null
          id: string
          model_name: string
          prompt_tokens: number
          total_tokens: number
        }
        Insert: {
          completion_tokens?: number
          created_at?: string
          estimated_cost_idr?: number
          feature_used?: string | null
          id?: string
          model_name: string
          prompt_tokens?: number
          total_tokens?: number
        }
        Update: {
          completion_tokens?: number
          created_at?: string
          estimated_cost_idr?: number
          feature_used?: string | null
          id?: string
          model_name?: string
          prompt_tokens?: number
          total_tokens?: number
        }
        Relationships: []
      }
      articles: {
        Row: {
          abstract: string | null
          authors: Json
          created_at: string
          english_title: string | null
          extracted_metadata: Json | null
          field: string | null
          id: string
          issue: string | null
          journal_id: string | null
          keywords: string[] | null
          language: string
          method: string | null
          notes: string | null
          research_type: string | null
          status: string
          submission_date: string
          tags: string[] | null
          title: string
          updated_at: string
          versions: Json
          volume: string | null
          year: string | null
        }
        Insert: {
          abstract?: string | null
          authors?: Json
          created_at?: string
          english_title?: string | null
          extracted_metadata?: Json | null
          field?: string | null
          id: string
          issue?: string | null
          journal_id?: string | null
          keywords?: string[] | null
          language?: string
          method?: string | null
          notes?: string | null
          research_type?: string | null
          status?: string
          submission_date?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          versions?: Json
          volume?: string | null
          year?: string | null
        }
        Update: {
          abstract?: string | null
          authors?: Json
          created_at?: string
          english_title?: string | null
          extracted_metadata?: Json | null
          field?: string | null
          id?: string
          issue?: string | null
          journal_id?: string | null
          keywords?: string[] | null
          language?: string
          method?: string | null
          notes?: string | null
          research_type?: string | null
          status?: string
          submission_date?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          versions?: Json
          volume?: string | null
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "journals"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          id: string
          timestamp: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          action: string
          id?: string
          timestamp?: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          action?: string
          id?: string
          timestamp?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          article_id: string | null
          bank_info: string | null
          bill_to: string | null
          created_at: string
          currency: string
          discount: number
          due_date: string | null
          email: string | null
          id: string
          invoice_number: string
          issue_date: string
          items: Json
          journal_name: string | null
          paid_amount: number
          remaining_amount: number
          status: string
          subtotal: number
          tax: number
          title: string | null
          total_amount: number
        }
        Insert: {
          article_id?: string | null
          bank_info?: string | null
          bill_to?: string | null
          created_at?: string
          currency?: string
          discount?: number
          due_date?: string | null
          email?: string | null
          id: string
          invoice_number: string
          issue_date?: string
          items?: Json
          journal_name?: string | null
          paid_amount?: number
          remaining_amount?: number
          status?: string
          subtotal?: number
          tax?: number
          title?: string | null
          total_amount?: number
        }
        Update: {
          article_id?: string | null
          bank_info?: string | null
          bill_to?: string | null
          created_at?: string
          currency?: string
          discount?: number
          due_date?: string | null
          email?: string | null
          id?: string
          invoice_number?: string
          issue_date?: string
          items?: Json
          journal_name?: string | null
          paid_amount?: number
          remaining_amount?: number
          status?: string
          subtotal?: number
          tax?: number
          title?: string | null
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      journals: {
        Row: {
          address: string | null
          bank_info: string | null
          code: string
          created_at: string
          currency: string
          default_apc: number
          e_issn: string | null
          email: string | null
          finance_name: string | null
          id: string
          issue: string
          language: string
          manager_name: string | null
          month: string | null
          name: string
          ojs_url: string | null
          p_issn: string | null
          phone: string | null
          publisher: string | null
          scope: string | null
          short_name: string
          updated_at: string
          volume: string
          website: string | null
          year: string
        }
        Insert: {
          address?: string | null
          bank_info?: string | null
          code: string
          created_at?: string
          currency?: string
          default_apc?: number
          e_issn?: string | null
          email?: string | null
          finance_name?: string | null
          id?: string
          issue?: string
          language?: string
          manager_name?: string | null
          month?: string | null
          name: string
          ojs_url?: string | null
          p_issn?: string | null
          phone?: string | null
          publisher?: string | null
          scope?: string | null
          short_name: string
          updated_at?: string
          volume?: string
          website?: string | null
          year?: string
        }
        Update: {
          address?: string | null
          bank_info?: string | null
          code?: string
          created_at?: string
          currency?: string
          default_apc?: number
          e_issn?: string | null
          email?: string | null
          finance_name?: string | null
          id?: string
          issue?: string
          language?: string
          manager_name?: string | null
          month?: string | null
          name?: string
          ojs_url?: string | null
          p_issn?: string | null
          phone?: string | null
          publisher?: string | null
          scope?: string | null
          short_name?: string
          updated_at?: string
          volume?: string
          website?: string | null
          year?: string
        }
        Relationships: []
      }
      loa_documents: {
        Row: {
          article_id: string | null
          authors_text: string | null
          created_at: string
          date: string
          id: string
          issue: string | null
          issue_month: string | null
          journal_name: string | null
          loa_number: string
          qr_hash: string | null
          reviewer_id: string | null
          signatory_name: string | null
          signatory_role: string | null
          status: string
          title: string | null
          verification_token: string
          volume: string | null
          year: string | null
        }
        Insert: {
          article_id?: string | null
          authors_text?: string | null
          created_at?: string
          date?: string
          id: string
          issue?: string | null
          issue_month?: string | null
          journal_name?: string | null
          loa_number: string
          qr_hash?: string | null
          reviewer_id?: string | null
          signatory_name?: string | null
          signatory_role?: string | null
          status?: string
          title?: string | null
          verification_token?: string
          volume?: string | null
          year?: string | null
        }
        Update: {
          article_id?: string | null
          authors_text?: string | null
          created_at?: string
          date?: string
          id?: string
          issue?: string | null
          issue_month?: string | null
          journal_name?: string | null
          loa_number?: string
          qr_hash?: string | null
          reviewer_id?: string | null
          signatory_name?: string | null
          signatory_role?: string | null
          status?: string
          title?: string | null
          verification_token?: string
          volume?: string | null
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loa_documents_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loa_documents_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "reviewers"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          article_id: string | null
          created_at: string
          date: string
          id: string
          invoice_id: string | null
          method: string | null
          notes: string | null
          ref_number: string | null
          sender_name: string | null
          status: string
        }
        Insert: {
          amount: number
          article_id?: string | null
          created_at?: string
          date?: string
          id?: string
          invoice_id?: string | null
          method?: string | null
          notes?: string | null
          ref_number?: string | null
          sender_name?: string | null
          status?: string
        }
        Update: {
          amount?: number
          article_id?: string | null
          created_at?: string
          date?: string
          id?: string
          invoice_id?: string | null
          method?: string | null
          notes?: string | null
          ref_number?: string | null
          sender_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          affiliation: string | null
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          affiliation?: string | null
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          affiliation?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recycle_bin: {
        Row: {
          deleted_at: string
          entity_data: Json
          entity_id: string
          entity_type: string
          id: string
        }
        Insert: {
          deleted_at?: string
          entity_data: Json
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          deleted_at?: string
          entity_data?: Json
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      reviewers: {
        Row: {
          active: boolean
          affiliation: string | null
          created_at: string
          email: string
          expertise: string | null
          id: string
          name: string
          title: string | null
        }
        Insert: {
          active?: boolean
          affiliation?: string | null
          created_at?: string
          email: string
          expertise?: string | null
          id?: string
          name: string
          title?: string | null
        }
        Update: {
          active?: boolean
          affiliation?: string | null
          created_at?: string
          email?: string
          expertise?: string | null
          id?: string
          name?: string
          title?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          article_id: string | null
          created_at: string
          depth: string
          final_recommendation: string | null
          general_comments: string | null
          id: string
          items: Json
          language: string
          reviewer_name: string | null
          reviewer_type: string
          status: string
          strengths: string[] | null
          weaknesses: string[] | null
        }
        Insert: {
          article_id?: string | null
          created_at?: string
          depth?: string
          final_recommendation?: string | null
          general_comments?: string | null
          id?: string
          items?: Json
          language?: string
          reviewer_name?: string | null
          reviewer_type?: string
          status?: string
          strengths?: string[] | null
          weaknesses?: string[] | null
        }
        Update: {
          article_id?: string | null
          created_at?: string
          depth?: string
          final_recommendation?: string | null
          general_comments?: string | null
          id?: string
          items?: Json
          language?: string
          reviewer_name?: string | null
          reviewer_type?: string
          status?: string
          strengths?: string[] | null
          weaknesses?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      signatories: {
        Row: {
          active: boolean
          affiliation: string | null
          created_at: string
          id: string
          name: string
          qr_mode: string
          reviewer_id: string | null
          role: string | null
          signature_image_url: string | null
        }
        Insert: {
          active?: boolean
          affiliation?: string | null
          created_at?: string
          id?: string
          name: string
          qr_mode?: string
          reviewer_id?: string | null
          role?: string | null
          signature_image_url?: string | null
        }
        Update: {
          active?: boolean
          affiliation?: string | null
          created_at?: string
          id?: string
          name?: string
          qr_mode?: string
          reviewer_id?: string | null
          role?: string | null
          signature_image_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signatories_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "reviewers"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      templates: {
        Row: {
          active: boolean
          created_at: string
          fields: Json
          file_url: string | null
          filename: string | null
          id: string
          journal_id: string | null
          name: string
          type: string
          version: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          fields?: Json
          file_url?: string | null
          filename?: string | null
          id?: string
          journal_id?: string | null
          name: string
          type: string
          version?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          fields?: Json
          file_url?: string | null
          filename?: string | null
          id?: string
          journal_id?: string | null
          name?: string
          type?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "templates_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "journals"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      record_payment: {
        Args: {
          _amount: number
          _invoice_id: string
          _method?: string
          _notes?: string
          _ref_number?: string
          _sender_name?: string
        }
        Returns: {
          amount: number
          article_id: string | null
          created_at: string
          date: string
          id: string
          invoice_id: string | null
          method: string | null
          notes: string | null
          ref_number: string | null
          sender_name: string | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_document: { Args: { _token: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "editor" | "reviewer" | "finance" | "author"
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
      app_role: ["admin", "editor", "reviewer", "finance", "author"],
    },
  },
} as const
