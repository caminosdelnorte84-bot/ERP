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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      "3d_materials_stock": {
        Row: {
          brand: string | null
          color_hex: string | null
          cost_per_kg: number | null
          id: string
          material_name: string
          remaining_grams: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          color_hex?: string | null
          cost_per_kg?: number | null
          id?: string
          material_name: string
          remaining_grams: number
          updated_at?: string | null
        }
        Update: {
          brand?: string | null
          color_hex?: string | null
          cost_per_kg?: number | null
          id?: string
          material_name?: string
          remaining_grams?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      account_movements: {
        Row: {
          amount: number
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          date: string | null
          description: string | null
          id: string
          movement_type: string
          origin_reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          date?: string | null
          description?: string | null
          id?: string
          movement_type: string
          origin_reference?: string | null
        }
        Update: {
          amount?: number
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          date?: string | null
          description?: string | null
          id?: string
          movement_type?: string
          origin_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_account_movements_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_account_movements_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_account_movements_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      business_units: {
        Row: {
          code: string
          created_at: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      client_gifts: {
        Row: {
          created_at: string | null
          customer_id: string
          delivery_date: string
          gift_type: string
          id: string
          message_tone: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          customer_id: string
          delivery_date: string
          gift_type: string
          id?: string
          message_tone: string
          notes?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          delivery_date?: string
          gift_type?: string
          id?: string
          message_tone?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_client_gifts_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_client_gifts_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      client_movements: {
        Row: {
          address: string | null
          amount: number
          concept: string | null
          created_at: string | null
          cuit: string | null
          customer_id: string | null
          description: string | null
          hint: string | null
          id: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          amount: number
          concept?: string | null
          created_at?: string | null
          cuit?: string | null
          customer_id?: string | null
          description?: string | null
          hint?: string | null
          id?: string
          type?: string | null
        }
        Update: {
          address?: string | null
          amount?: number
          concept?: string | null
          created_at?: string | null
          cuit?: string | null
          customer_id?: string | null
          description?: string | null
          hint?: string | null
          id?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_client_movements_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_client_movements_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      clients: {
        Row: {
          company_id: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_clients_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      colors: {
        Row: {
          created_at: string | null
          hex_code: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hex_code?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          hex_code?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          city: string | null
          commercial_name: string | null
          created_at: string | null
          default_currency: string | null
          email: string | null
          fiscal_condition: string | null
          id: string
          logo_url: string | null
          name: string
          notes: string | null
          phone: string | null
          postal_code: string | null
          province: string | null
          tax_id: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          commercial_name?: string | null
          created_at?: string | null
          default_currency?: string | null
          email?: string | null
          fiscal_condition?: string | null
          id?: string
          logo_url?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          tax_id?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          commercial_name?: string | null
          created_at?: string | null
          default_currency?: string | null
          email?: string | null
          fiscal_condition?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          tax_id?: string | null
          website?: string | null
        }
        Relationships: []
      }
      company_modules: {
        Row: {
          company_id: string
          enabled: boolean
          module_code: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          enabled?: boolean
          module_code: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          enabled?: boolean
          module_code?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_modules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_orders: {
        Row: {
          created_at: string | null
          customer_id: string | null
          delivery_date: string | null
          id: string
          order_type: string
          specifications: NonNullable<Json>
          status: string | null
          total_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          delivery_date?: string | null
          id?: string
          order_type: string
          specifications: NonNullable<Json>
          status?: string | null
          total_price: number
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          delivery_date?: string | null
          id?: string
          order_type?: string
          specifications?: NonNullable<Json>
          status?: string | null
          total_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_custom_orders_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_custom_orders_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      customer_debts: {
        Row: {
          address: string | null
          created_at: string | null
          cuit: string | null
          customer_id: string | null
          description: string | null
          id: string
          remaining_balance: number
          status: string | null
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string | null
          cuit?: string | null
          customer_id?: string | null
          description?: string | null
          id?: string
          remaining_balance: number
          status?: string | null
          total_amount: number
        }
        Update: {
          address?: string | null
          created_at?: string | null
          cuit?: string | null
          customer_id?: string | null
          description?: string | null
          id?: string
          remaining_balance?: number
          status?: string | null
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_customer_debts_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_customer_debts_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          balance: number | null
          company: string | null
          company_id: string | null
          created_at: string | null
          cuit: string | null
          email: string | null
          id: string
          is_supplier: boolean
          loyalty_points: number | null
          name: string
          notes: string | null
          phone: string | null
          portal_access: boolean | null
          type: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          balance?: number | null
          company?: string | null
          company_id?: string | null
          created_at?: string | null
          cuit?: string | null
          email?: string | null
          id?: string
          is_supplier?: boolean
          loyalty_points?: number | null
          name: string
          notes?: string | null
          phone?: string | null
          portal_access?: boolean | null
          type: string
        }
        Update: {
          address?: string | null
          balance?: number | null
          company?: string | null
          company_id?: string | null
          created_at?: string | null
          cuit?: string | null
          email?: string | null
          id?: string
          is_supplier?: boolean
          loyalty_points?: number | null
          name?: string
          notes?: string | null
          phone?: string | null
          portal_access?: boolean | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_customers_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_interactions: {
        Row: {
          id: string
          customer_id: string
          company_id: string
          channel: string
          direction: string
          content: string
          read: boolean
          metadata: Json | null
          whatsapp_message_id: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          customer_id: string
          company_id: string
          channel: string
          direction: string
          content: string
          read?: boolean
          metadata?: Json | null
          whatsapp_message_id?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          customer_id?: string
          company_id?: string
          channel?: string
          direction?: string
          content?: string
          read?: boolean
          metadata?: Json | null
          whatsapp_message_id?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_interactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_interactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          client_id: string | null
          company_id: string | null
          created_at: string | null
          expected_revenue: number | null
          id: string
          notes: string | null
          status: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          company_id?: string | null
          created_at?: string | null
          expected_revenue?: number | null
          id?: string
          notes?: string | null
          status?: string | null
          title: string
        }
        Update: {
          client_id?: string | null
          company_id?: string | null
          created_at?: string | null
          expected_revenue?: number | null
          id?: string
          notes?: string | null
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_deals_client_id"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_deals_client_id"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      debt_payments: {
        Row: {
          amount: number
          debt_id: string | null
          id: string
          payment_date: string | null
          payment_method: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          debt_id?: string | null
          id?: string
          payment_date?: string | null
          payment_method: string
        }
        Update: {
          amount?: number
          debt_id?: string | null
          id?: string
          payment_date?: string | null
          payment_method?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_debt_payments_debt_id"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "customer_debts"
            referencedColumns: ["id"]
          },
        ]
      }
      deliveries: {
        Row: {
          address: string
          company_id: string | null
          created_at: string | null
          customer_name: string
          id: string
          items_description: string
          notes: string | null
          phone: string | null
          status: string | null
          zone: string
        }
        ComputedFields: never
        Insert: {
          address: string
          company_id?: string | null
          created_at?: string | null
          customer_name: string
          id?: string
          items_description: string
          notes?: string | null
          phone?: string | null
          status?: string | null
          zone: string
        }
        Update: {
          address?: string
          company_id?: string | null
          created_at?: string | null
          customer_name?: string
          id?: string
          items_description?: string
          notes?: string | null
          phone?: string | null
          status?: string | null
          zone?: string
        }
        Relationships: []
      }
      deportiva_inventario: {
        Row: {
          created_at: string
          estado: string | null
          id: number
          nombre: string
          precio: number
          stock_talles: Json | null
          stock_total: number
          tecnica_estampado: string
          tela: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado?: string | null
          id?: never
          nombre: string
          precio: number
          stock_talles?: Json | null
          stock_total: number
          tecnica_estampado: string
          tela: string
        }
        Update: {
          created_at?: string
          estado?: string | null
          id?: never
          nombre?: string
          precio?: number
          stock_talles?: Json | null
          stock_total?: number
          tecnica_estampado?: string
          tela?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          company_id: string
          created_at: string | null
          description: string
          expense_date: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          company_id: string
          created_at?: string | null
          description: string
          expense_date?: string | null
          id?: string
        }
        Update: {
          amount?: number
          category?: string
          company_id?: string
          created_at?: string | null
          description?: string
          expense_date?: string | null
          id?: string
        }
        Relationships: []
      }
      inventario_central: {
        Row: {
          activo: boolean | null
          cantidad: number | null
          color: string | null
          estado_produccion: string | null
          id: number
          imagen_url: string | null
          precio: number | null
          producto_id: number | null
          sku: string | null
          talle: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean | null
          cantidad?: number | null
          color?: string | null
          estado_produccion?: string | null
          id?: never
          imagen_url?: string | null
          precio?: number | null
          producto_id?: number | null
          sku?: string | null
          talle?: string | null
          tipo?: string | null
        }
        Update: {
          activo?: boolean | null
          cantidad?: number | null
          color?: string | null
          estado_produccion?: string | null
          id?: never
          imagen_url?: string | null
          precio?: number | null
          producto_id?: number | null
          sku?: string | null
          talle?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      inventory: {
        Row: {
          color: string
          id: string
          last_updated: string | null
          product_id: string | null
          quantity: number
          size: string
        }
        ComputedFields: never
        Insert: {
          color: string
          id?: string
          last_updated?: string | null
          product_id?: string | null
          quantity: number
          size: string
        }
        Update: {
          color?: string
          id?: string
          last_updated?: string | null
          product_id?: string | null
          quantity?: number
          size?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_inventory_product_id"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_points_history: {
        Row: {
          created_at: string | null
          customer_id: string
          id: string
          order_id: string | null
          points_change: number
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          customer_id: string
          id?: string
          order_id?: string | null
          points_change: number
          reason: string
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          id?: string
          order_id?: string | null
          points_change?: number
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_loyalty_points_history_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_loyalty_points_history_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "fk_loyalty_points_history_order_id"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mockup_templates: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          print_area_height_mm: number | null
          print_area_width_mm: number | null
          product_type: string
          template_image: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          print_area_height_mm?: number | null
          print_area_width_mm?: number | null
          product_type?: string
          template_image?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          print_area_height_mm?: number | null
          print_area_width_mm?: number | null
          product_type?: string
          template_image?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mockup_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      movement_audit_log: {
        Row: {
          action: string | null
          changed_at: string | null
          changed_by: string | null
          id: string
          movement_id: string | null
          new_data: Json | null
          old_data: Json | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          changed_at?: string | null
          changed_by?: string | null
          id?: string
          movement_id?: string | null
          new_data?: Json | null
          old_data?: Json | null
        }
        Update: {
          action?: string | null
          changed_at?: string | null
          changed_by?: string | null
          id?: string
          movement_id?: string | null
          new_data?: Json | null
          old_data?: Json | null
        }
        Relationships: []
      }
      niches: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          order_id: string | null
          quantity: number
          subtotal: number | null
          unit_price: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_id?: string | null
          quantity: number
          subtotal?: number | null
          unit_price: number
          variant_id?: string | null
        }
        Update: {
          id?: string
          order_id?: string | null
          quantity?: number
          subtotal?: number | null
          unit_price?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_order_items_order_id"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_order_items_variant_id"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_templates: {
        Row: {
          advance_payment: number
          business_unit: string
          company_id: string
          created_at: string
          customer_name: string
          id: string
          items: NonNullable<Json>
          name: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_payment?: number
          business_unit?: string
          company_id: string
          created_at?: string
          customer_name: string
          id?: string
          items?: NonNullable<Json>
          name: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          advance_payment?: number
          business_unit?: string
          company_id?: string
          created_at?: string
          customer_name?: string
          id?: string
          items?: NonNullable<Json>
          name?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          activity_log: NonNullable<Json>
          advance_payment: number | null
          business_unit: string
          company_id: string | null
          created_at: string | null
          current_balance: number | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          delivery_history: Json | null
          design_approved_at: string | null
          design_client_approved: boolean | null
          design_id: string | null
          design_product: string | null
          design_quantity: number
          design_type: string | null
          design_verdict: string | null
          due_date: string | null
          id: string
          internal_notes: string | null
          items: NonNullable<Json>
          notes: NonNullable<Json>
          paid_amount: number | null
          payments: NonNullable<Json>
          photos: NonNullable<Json>
          priority: string | null
          production_stage: string | null
          status: string | null
          total_amount: number | null
        }
        ComputedFields: never
        Insert: {
          activity_log?: NonNullable<Json>
          advance_payment?: number | null
          business_unit: string
          company_id?: string | null
          created_at?: string | null
          current_balance?: number | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          delivery_history?: Json | null
          design_approved_at?: string | null
          design_client_approved?: boolean | null
          design_id?: string | null
          design_product?: string | null
          design_quantity?: number | null
          design_type?: string | null
          design_verdict?: string | null
          due_date?: string | null
          id?: string
          internal_notes?: string | null
          items: NonNullable<Json>
          notes?: NonNullable<Json>
          paid_amount?: number | null
          payments?: NonNullable<Json>
          photos?: NonNullable<Json>
          priority?: string | null
          production_stage?: string | null
          status?: string | null
          total_amount?: number | null
        }
        Update: {
          activity_log?: NonNullable<Json>
          advance_payment?: number | null
          business_unit?: string
          company_id?: string | null
          created_at?: string | null
          current_balance?: number | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          delivery_history?: Json | null
          design_approved_at?: string | null
          design_client_approved?: boolean | null
          design_id?: string | null
          design_product?: string | null
          design_quantity?: number | null
          design_type?: string | null
          design_verdict?: string | null
          due_date?: string | null
          id?: string
          internal_notes?: string | null
          items?: NonNullable<Json>
          notes?: NonNullable<Json>
          paid_amount?: number | null
          payments?: NonNullable<Json>
          photos?: NonNullable<Json>
          priority?: string | null
          production_stage?: string | null
          status?: string | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_orders_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_orders_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_orders_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "orders_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "sublimation_designs"
            referencedColumns: ["id"]
          },
        ]
      }
      packaging_supplies: {
        Row: {
          company_id: string
          current_qty: number | null
          id: string
          item_name: string
          min_alert: number | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          current_qty?: number | null
          id?: string
          item_name: string
          min_alert?: number | null
        }
        Update: {
          company_id?: string
          current_qty?: number | null
          id?: string
          item_name?: string
          min_alert?: number | null
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          created_at: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      personalization_types: {
        Row: {
          base_price: number | null
          company_id: string | null
          created_at: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          base_price?: number | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          base_price?: number | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      portal_users: {
        Row: {
          created_at: string | null
          customer_id: string
          id: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          customer_id: string
          id?: string
          role?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          id?: string
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_portal_users_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_portal_users_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      print_filaments: {
        Row: {
          brand: string
          color_hex: string | null
          color_name: string | null
          company_id: string | null
          cost_per_kg: number | null
          created_at: string
          id: string
          material: string
          min_stock_g: number
          notes: string | null
          provider: string | null
          remaining_g: number
          spool_weight_g: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string
          color_hex?: string | null
          color_name?: string | null
          company_id?: string | null
          cost_per_kg?: number | null
          created_at?: string
          id?: string
          material?: string
          min_stock_g?: number
          notes?: string | null
          provider?: string | null
          remaining_g?: number
          spool_weight_g?: number
          updated_at?: string
        }
        Update: {
          brand?: string
          color_hex?: string | null
          color_name?: string | null
          company_id?: string | null
          cost_per_kg?: number | null
          created_at?: string
          id?: string
          material?: string
          min_stock_g?: number
          notes?: string | null
          provider?: string | null
          remaining_g?: number
          spool_weight_g?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_filaments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      print_jobs_3d: {
        Row: {
          actual_cost_total: number | null
          actual_notes: string | null
          actual_time_h: number | null
          actual_weight_g: number | null
          company_id: string | null
          completed_at: string | null
          created_at: string
          est_cost_total: number | null
          est_price_total: number | null
          est_time_h: number | null
          est_weight_g: number | null
          filament_id: string | null
          filament_label: string | null
          id: string
          inputs: NonNullable<Json>
          model_id: string | null
          name: string
          printer_name: string | null
          quantity: number
          remito_id: string | null
          sale_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_cost_total?: number | null
          actual_notes?: string | null
          actual_time_h?: number | null
          actual_weight_g?: number | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          est_cost_total?: number | null
          est_price_total?: number | null
          est_time_h?: number | null
          est_weight_g?: number | null
          filament_id?: string | null
          filament_label?: string | null
          id?: string
          inputs?: NonNullable<Json>
          model_id?: string | null
          name?: string
          printer_name?: string | null
          quantity?: number
          remito_id?: string | null
          sale_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_cost_total?: number | null
          actual_notes?: string | null
          actual_time_h?: number | null
          actual_weight_g?: number | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          est_cost_total?: number | null
          est_price_total?: number | null
          est_time_h?: number | null
          est_weight_g?: number | null
          filament_id?: string | null
          filament_label?: string | null
          id?: string
          inputs?: NonNullable<Json>
          model_id?: string | null
          name?: string
          printer_name?: string | null
          quantity?: number
          remito_id?: string | null
          sale_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_jobs_3d_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_3d_filament_id_fkey"
            columns: ["filament_id"]
            isOneToOne: false
            referencedRelation: "print_filaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_3d_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "print_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_3d_remito_id_fkey"
            columns: ["remito_id"]
            isOneToOne: false
            referencedRelation: "remitos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_3d_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      print_model_files: {
        Row: {
          company_id: string | null
          created_at: string | null
          file_name: string
          format: string | null
          id: string
          kind: string
          model_id: string
          printer_name: string | null
          size_bytes: number | null
          storage_path: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          file_name: string
          format?: string | null
          id?: string
          kind?: string
          model_id: string
          printer_name?: string | null
          size_bytes?: number | null
          storage_path: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          file_name?: string
          format?: string | null
          id?: string
          kind?: string
          model_id?: string
          printer_name?: string | null
          size_bytes?: number | null
          storage_path?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "print_model_files_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_model_files_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "print_models"
            referencedColumns: ["id"]
          },
        ]
      }
      print_models: {
        Row: {
          category: string
          categories: string[]
          company_id: string | null
          created_at: string
          estimated_grams: number | null
          estimated_time_hours: number | null
          estimated_cost: number | null
          estimated_sale_price: number | null
          id: string
          imagen: string | null
          infill: number | null
          layer_height: number | null
          link_descarga: string | null
          material: string | null
          name: string
          piece_count: number | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          categories?: string[]
          company_id?: string | null
          created_at?: string
          estimated_grams?: number | null
          estimated_time_hours?: number | null
          estimated_cost?: number | null
          estimated_sale_price?: number | null
          id?: string
          imagen?: string | null
          infill?: number | null
          layer_height?: number | null
          link_descarga?: string | null
          material?: string | null
          name: string
          piece_count?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          categories?: string[]
          company_id?: string | null
          created_at?: string
          estimated_grams?: number | null
          estimated_time_hours?: number | null
          estimated_cost?: number | null
          estimated_sale_price?: number | null
          id?: string
          imagen?: string | null
          infill?: number | null
          layer_height?: number | null
          link_descarga?: string | null
          material?: string | null
          name?: string
          piece_count?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_models_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      print_pieces: {
        Row: {
          id: string
          print_job_3d_id: string
          piece_name: string
          piece_quantity: number
          piece_unit?: string | null
          company_id: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          print_job_3d_id: string
          piece_name: string
          piece_quantity: number
          piece_unit?: string | null
          company_id: string | null
          created_at?: string
        }
        Update: {
          id?: string
          print_job_3d_id?: string
          piece_name?: string
          piece_quantity?: number
          piece_unit?: string | null
          company_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_pieces_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          }
        ]
      }
      product_recipes: {
        Row: {
          created_at: string | null
          id: string
          material_id: string | null
          product_id: string | null
          quantity_required: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          material_id?: string | null
          product_id?: string | null
          quantity_required: number
        }
        Update: {
          created_at?: string | null
          id?: string
          material_id?: string | null
          product_id?: string | null
          quantity_required?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_product_recipes_material_id"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "raw_materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_product_recipes_product_id"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          base_quantity: number | null
          color_id: string | null
          finished_quantity: number | null
          id: string
          product_id: string | null
          size_id: string | null
          stock_quantity: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          base_quantity?: number | null
          color_id?: string | null
          finished_quantity?: number | null
          id?: string
          product_id?: string | null
          size_id?: string | null
          stock_quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          base_quantity?: number | null
          color_id?: string | null
          finished_quantity?: number | null
          id?: string
          product_id?: string | null
          size_id?: string | null
          stock_quantity?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_product_variants_color_id"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_product_variants_product_id"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_product_variants_size_id"
            columns: ["size_id"]
            isOneToOne: false
            referencedRelation: "sizes"
            referencedColumns: ["id"]
          },
        ]
      }
      productos_3d: {
        Row: {
          categoria: string | null
          descripcion: string | null
          id: string
          imagen: string | null
          nombre: string
          precio: number
          stock: number | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          descripcion?: string | null
          id?: string
          imagen?: string | null
          nombre: string
          precio: number
          stock?: number | null
        }
        Update: {
          categoria?: string | null
          descripcion?: string | null
          id?: string
          imagen?: string | null
          nombre?: string
          precio?: number
          stock?: number | null
        }
        Relationships: []
      }
      productos_textil: {
        Row: {
          categoria: string | null
          descripcion: string | null
          id: string
          imagen: string | null
          nombre: string
          precio: number
          stock: number | null
          tela: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          descripcion?: string | null
          id?: string
          imagen?: string | null
          nombre: string
          precio: number
          stock?: number | null
          tela?: string | null
        }
        Update: {
          categoria?: string | null
          descripcion?: string | null
          id?: string
          imagen?: string | null
          nombre?: string
          precio?: number
          stock?: number | null
          tela?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          base_price: number | null
          base_stock_qty: number | null
          category: string
          company_id: string | null
          cost: number | null
          cost_price: number | null
          created_at: string
          estimated_print_time: number | null
          finished_stock_qty: number | null
          finishing_type: string | null
          id: string
          image_path: string | null
          is_active: boolean | null
          location: string | null
          material_type: string | null
          minStock: number
          name: string
          niche_id: string | null
          notes: string | null
          price: number
          purchase_price: number | null
          sku: string
          status: string
          stock: number
          unit_cost_base: number | null
          variations: NonNullable<Json>
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          base_price?: number | null
          base_stock_qty?: number | null
          category: string
          company_id?: string | null
          cost?: number | null
          cost_price?: number | null
          created_at?: string
          estimated_print_time?: number | null
          finished_stock_qty?: number | null
          finishing_type?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean | null
          location?: string | null
          material_type?: string | null
          minStock: number
          name: string
          niche_id?: string | null
          notes?: string | null
          price: number
          purchase_price?: number | null
          sku: string
          status: string
          stock: number
          unit_cost_base?: number | null
          variations: NonNullable<Json>
          weight_grams?: number | null
        }
        Update: {
          base_price?: number | null
          base_stock_qty?: number | null
          category?: string
          company_id?: string | null
          cost?: number | null
          cost_price?: number | null
          created_at?: string
          estimated_print_time?: number | null
          finished_stock_qty?: number | null
          finishing_type?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean | null
          location?: string | null
          material_type?: string | null
          minStock?: number
          name?: string
          niche_id?: string | null
          notes?: string | null
          price?: number
          purchase_price?: number | null
          sku?: string
          status?: string
          stock?: number
          unit_cost_base?: number | null
          variations?: NonNullable<Json>
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_products_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_products_niche_id"
            columns: ["niche_id"]
            isOneToOne: false
            referencedRelation: "niches"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          company_id: string | null
          email: string | null
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      quote_items: {
        Row: {
          description: string | null
          id: string
          product_id: string | null
          quantity: number | null
          quote_id: string | null
          subtotal: number | null
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          product_id?: string | null
          quantity?: number | null
          quote_id?: string | null
          subtotal?: number | null
          unit_price?: number | null
        }
        Update: {
          description?: string | null
          id?: string
          product_id?: string | null
          quantity?: number | null
          quote_id?: string | null
          subtotal?: number | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_quote_items_product_id"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_quote_items_quote_id"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          id: string
          items: Json | null
          notes: string | null
          quote_number: string
          status: string | null
          total: number | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          quote_number: string
          status?: string | null
          total?: number | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          items?: Json | null
          notes?: string | null
          quote_number?: string
          status?: string | null
          total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_quotes_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_quotes_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      raw_materials: {
        Row: {
          brand: string | null
          category: string
          color: string | null
          company_id: string
          composition: string | null
          created_at: string | null
          id: string
          image_url: string | null
          min_stock_alert: number | null
          name: string
          stock_quantity: number | null
          supplier_code: string | null
          unit_measure: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category: string
          color?: string | null
          company_id: string
          composition?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          min_stock_alert?: number | null
          name: string
          stock_quantity?: number | null
          supplier_code?: string | null
          unit_measure: string
        }
        Update: {
          brand?: string | null
          category?: string
          color?: string | null
          company_id?: string
          composition?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          min_stock_alert?: number | null
          name?: string
          stock_quantity?: number | null
          supplier_code?: string | null
          unit_measure?: string
        }
        Relationships: []
      }
      remitos: {
        Row: {
          address: string | null
          company_id: string
          created_at: string
          customer: string | null
          date: string
          id: string
          items: NonNullable<Json>
          notes: string | null
          number: string
          order_id: string | null
          status: string
          total: number
          view_type: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          company_id: string
          created_at?: string
          customer?: string | null
          date?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          number: string
          order_id?: string | null
          status?: string
          total?: number
          view_type?: string
        }
        Update: {
          address?: string | null
          company_id?: string
          created_at?: string
          customer?: string | null
          date?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          number?: string
          order_id?: string | null
          status?: string
          total?: number
          view_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "remitos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remitos_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_transactions: {
        Row: {
          amount: number | null
          company_id: string | null
          created_at: string | null
          description: string | null
          id: string
          reseller_id: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          reseller_id?: string | null
          type?: string | null
        }
        Update: {
          amount?: number | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          reseller_id?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_reseller_transactions_resellerid"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reseller_transactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      resellers: {
        Row: {
          balance: number | null
          company_id: string | null
          created_at: string | null
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          balance?: number | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_resellers_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sahumerio_aromas: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          nombre: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          nombre: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          nombre?: string
        }
        Relationships: [
          {
            foreignKeyName: "sahumerio_aromas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sahumerio_ingredientes: {
        Row: {
          categoria: string
          company_id: string | null
          cost_per_unidad: number
          created_at: string
          id: string
          min_stock: number | null
          nombre: string
          notas: string | null
          proveedor: string | null
          stock: number
          unidad: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          company_id?: string | null
          cost_per_unidad?: number
          created_at?: string
          id?: string
          min_stock?: number | null
          nombre: string
          notas?: string | null
          proveedor?: string | null
          stock?: number
          unidad?: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          company_id?: string | null
          cost_per_unidad?: number
          created_at?: string
          id?: string
          min_stock?: number | null
          nombre?: string
          notas?: string | null
          proveedor?: string | null
          stock?: number
          unidad?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sahumerio_ingredientes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sahumerio_jobs: {
        Row: {
          actual_cost_total: number | null
          actual_notes: string | null
          company_id: string | null
          completed_at: string | null
          created_at: string
          customer_id: string | null
          est_cost_total: number | null
          est_price_total: number | null
          id: string
          inputs: NonNullable<Json>
          name: string
          quantity: number
          remito_id: string | null
          sahumerio_id: string | null
          sahumerio_label: string | null
          sale_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_cost_total?: number | null
          actual_notes?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          est_cost_total?: number | null
          est_price_total?: number | null
          id?: string
          inputs?: NonNullable<Json>
          name?: string
          quantity?: number
          remito_id?: string | null
          sahumerio_id?: string | null
          sahumerio_label?: string | null
          sale_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_cost_total?: number | null
          actual_notes?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          est_cost_total?: number | null
          est_price_total?: number | null
          id?: string
          inputs?: NonNullable<Json>
          name?: string
          quantity?: number
          remito_id?: string | null
          sahumerio_id?: string | null
          sahumerio_label?: string | null
          sale_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sahumerio_jobs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sahumerio_jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sahumerio_jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "sahumerio_jobs_remito_id_fkey"
            columns: ["remito_id"]
            isOneToOne: false
            referencedRelation: "remitos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sahumerio_jobs_sahumerio_id_fkey"
            columns: ["sahumerio_id"]
            isOneToOne: false
            referencedRelation: "sahumerios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sahumerio_jobs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sahumerio_receta_items: {
        Row: {
          cantidad: number
          company_id: string | null
          created_at: string
          id: string
          ingrediente_id: string
          sahumerio_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          company_id?: string | null
          created_at?: string
          id?: string
          ingrediente_id: string
          sahumerio_id: string
          updated_at?: string
        }
        Update: {
          cantidad?: number
          company_id?: string | null
          created_at?: string
          id?: string
          ingrediente_id?: string
          sahumerio_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sahumerio_receta_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sahumerio_receta_items_ingrediente_id_fkey"
            columns: ["ingrediente_id"]
            isOneToOne: false
            referencedRelation: "sahumerio_ingredientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sahumerio_receta_items_sahumerio_id_fkey"
            columns: ["sahumerio_id"]
            isOneToOne: false
            referencedRelation: "sahumerios"
            referencedColumns: ["id"]
          },
        ]
      }
      sahumerios: {
        Row: {
          aroma: string | null
          company_id: string | null
          cost_price: number | null
          created_at: string
          id: string
          min_stock: number
          name: string
          notes: string | null
          provider: string | null
          sale_price: number | null
          stock_qty: number
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aroma?: string | null
          company_id?: string | null
          cost_price?: number | null
          created_at?: string
          id?: string
          min_stock?: number
          name: string
          notes?: string | null
          provider?: string | null
          sale_price?: number | null
          stock_qty?: number
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          aroma?: string | null
          company_id?: string | null
          cost_price?: number | null
          created_at?: string
          id?: string
          min_stock?: number
          name?: string
          notes?: string | null
          provider?: string | null
          sale_price?: number | null
          stock_qty?: number
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sahumerios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          business_unit: string | null
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          date: string | null
          id: string
          items: Json | null
          payment_method: string | null
          status: string | null
          total: number | null
          total_amount: number | null
        }
        ComputedFields: never
        Insert: {
          business_unit?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          date?: string | null
          id?: string
          items?: Json | null
          payment_method?: string | null
          status?: string | null
          total?: number | null
          total_amount?: number | null
        }
        Update: {
          business_unit?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          date?: string | null
          id?: string
          items?: Json | null
          payment_method?: string | null
          status?: string | null
          total?: number | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      services: {
        Row: {
          category: string | null
          company_id: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          price: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          price?: number | null
        }
        Update: {
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_services_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sizes: {
        Row: {
          created_at: string | null
          id: string
          label: string | null
          name: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          label?: string | null
          name: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          label?: string | null
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          color_id: string | null
          created_at: string | null
          id: string
          product_id: string | null
          quantity: number
          reason: string | null
          size_id: string | null
        }
        ComputedFields: never
        Insert: {
          color_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          quantity?: number
          reason?: string | null
          size_id?: string | null
        }
        Update: {
          color_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          quantity?: number
          reason?: string | null
          size_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_color_id_fkey"
            columns: ["color_id"]
            isOneToOne: false
            referencedRelation: "colors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_size_id_fkey"
            columns: ["size_id"]
            isOneToOne: false
            referencedRelation: "sizes"
            referencedColumns: ["id"]
          },
        ]
      }
      sublimation_designs: {
        Row: {
          atribucion_requerida: boolean | null
          background: string | null
          bundle_count: number | null
          category: string
          company_id: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          designer: string | null
          dimensions: string | null
          dpi: number | null
          file_format: string | null
          file_size_mb: number | null
          id: string
          imagen: string | null
          license_date: string | null
          license_file: string | null
          license_type: string | null
          link_descarga: string | null
          name: string
          notes: string | null
          origin: string | null
          platform: string | null
          pod_nivel: string | null
          pod_permitido: boolean | null
          price: number | null
          project_dest: string | null
          purchase_date: string | null
          status: string
          tags: string | null
          updated_at: string | null
          url_original: string | null
          ventas_limit: number | null
        }
        ComputedFields: never
        Insert: {
          atribucion_requerida?: boolean | null
          background?: string | null
          bundle_count?: number | null
          category?: string
          company_id?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          designer?: string | null
          dimensions?: string | null
          dpi?: number | null
          file_format?: string | null
          file_size_mb?: number | null
          id?: string
          imagen?: string | null
          license_date?: string | null
          license_file?: string | null
          license_type?: string | null
          link_descarga?: string | null
          name: string
          notes?: string | null
          origin?: string | null
          platform?: string | null
          pod_nivel?: string | null
          pod_permitido?: boolean | null
          price?: number | null
          project_dest?: string | null
          purchase_date?: string | null
          status?: string
          tags?: string | null
          updated_at?: string | null
          url_original?: string | null
          ventas_limit?: number | null
        }
        Update: {
          atribucion_requerida?: boolean | null
          background?: string | null
          bundle_count?: number | null
          category?: string
          company_id?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          designer?: string | null
          dimensions?: string | null
          dpi?: number | null
          file_format?: string | null
          file_size_mb?: number | null
          id?: string
          imagen?: string | null
          license_date?: string | null
          license_file?: string | null
          license_type?: string | null
          link_descarga?: string | null
          name?: string
          notes?: string | null
          origin?: string | null
          platform?: string | null
          pod_nivel?: string | null
          pod_permitido?: boolean | null
          price?: number | null
          project_dest?: string | null
          purchase_date?: string | null
          status?: string
          tags?: string | null
          updated_at?: string | null
          url_original?: string | null
          ventas_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sublimation_designs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sublimation_jobs: {
        Row: {
          actual_cost_total: number | null
          actual_notes: string | null
          blank_id: string | null
          blank_label: string | null
          company_id: string | null
          completed_at: string | null
          created_at: string
          design_id: string | null
          est_cost_total: number | null
          est_price_total: number | null
          id: string
          inputs: NonNullable<Json>
          name: string
          quantity: number
          remito_id: string | null
          sale_id: string | null
          size_label: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_cost_total?: number | null
          actual_notes?: string | null
          blank_id?: string | null
          blank_label?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          design_id?: string | null
          est_cost_total?: number | null
          est_price_total?: number | null
          id?: string
          inputs?: NonNullable<Json>
          name?: string
          quantity?: number
          remito_id?: string | null
          sale_id?: string | null
          size_label?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_cost_total?: number | null
          actual_notes?: string | null
          blank_id?: string | null
          blank_label?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string
          design_id?: string | null
          est_cost_total?: number | null
          est_price_total?: number | null
          id?: string
          inputs?: NonNullable<Json>
          name?: string
          quantity?: number
          remito_id?: string | null
          sale_id?: string | null
          size_label?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sublimation_jobs_blank_id_fkey"
            columns: ["blank_id"]
            isOneToOne: false
            referencedRelation: "textile_blanks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sublimation_jobs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sublimation_jobs_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "sublimation_designs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sublimation_jobs_remito_id_fkey"
            columns: ["remito_id"]
            isOneToOne: false
            referencedRelation: "remitos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sublimation_jobs_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_debts: {
        Row: {
          amount: number
          company_id: string
          created_at: string | null
          description: string
          due_date: string
          id: string
          paid_amount: number | null
          status: string
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string | null
          description: string
          due_date: string
          id?: string
          paid_amount?: number | null
          status: string
          supplier_id?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string | null
          description?: string
          due_date?: string
          id?: string
          paid_amount?: number | null
          status?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_supplier_debts_supplier_id"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          category: string | null
          company_id: string
          contact_person: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          company_id: string
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          company_id?: string
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      textile_blanks: {
        Row: {
          color: string | null
          company_id: string | null
          cost_price: number
          created_at: string
          id: string
          imagen: string | null
          min_stock: number
          name: string
          notes: string | null
          provider: string | null
          size: string | null
          stock_qty: number
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          company_id?: string | null
          cost_price?: number
          created_at?: string
          id?: string
          imagen?: string | null
          min_stock?: number
          name: string
          notes?: string | null
          provider?: string | null
          size?: string | null
          stock_qty?: number
          type?: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          company_id?: string | null
          cost_price?: number
          created_at?: string
          id?: string
          imagen?: string | null
          min_stock?: number
          name?: string
          notes?: string | null
          provider?: string | null
          size?: string | null
          stock_qty?: number
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "textile_blanks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string | null
          customer_id: string | null
          description: string | null
          id: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          customer_id?: string | null
          description?: string | null
          id?: string
          type?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          customer_id?: string | null
          description?: string | null
          id?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_transactions_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_transactions_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_customer_balances"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      treasury: {
        Row: {
          amount: number
          business_unit: string | null
          category: string | null
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          date: string | null
          description: string | null
          id: string
          notes: string | null
          payment_method: string | null
          status: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_unit?: string | null
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          date?: string | null
          description?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          status?: string | null
          type?: string | null
        }
        Update: {
          amount?: number
          business_unit?: string | null
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          date?: string | null
          description?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          status?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_treasury_customer_id"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      worker_tasks: {
        Row: {
          company_id: string
          created_at: string | null
          description: string
          id: string
          price_per_unit: number
          quantity: number
          status: string
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          description: string
          id?: string
          price_per_unit: number
          quantity: number
          status: string
          worker_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          description?: string
          id?: string
          price_per_unit?: number
          quantity?: number
          status?: string
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_worker_tasks_worker_id"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      workers: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          name: string
          phone: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          phone?: string | null
          role: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          phone?: string | null
          role?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_customer_balances: {
        Row: {
          company_id: string | null
          current_balance: number | null
          customer_id: string | null
          customer_name: string | null
          total_debt: number | null
          total_paid: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fk_customers_company_id"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      v_treasury_summary: {
        Row: {
          company_id: string | null
          net_balance: number | null
          total_expense: number | null
          total_income: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      adjust_blank_stock: {
        Args: { p_blank_id: string; p_delta: number }
        Returns: number
      }
      award_loyalty_points: {
        Args: {
          p_customer_id: string
          p_order_id?: string
          p_points: number
          p_reason: string
        }
        Returns: undefined
      }
      completar_lote_sahumerio: {
        Args: { p_cantidad: number; p_sahumerio_id: string }
        Returns: Json
      }
      consume_filament_grams: {
        Args: { p_filament_id: string; p_grams: number }
        Returns: number
      }
      consume_sahumerio_stock: {
        Args: { p_qty: number; p_sahumerio_id: string }
        Returns: number
      }
      create_order_atomic:
        | { Args: { order_payload: Json }; Returns: Json }
        | { Args: { p_items: Json[]; p_order: Json }; Returns: string }
      delete_product_variation:
        | {
            Args: { p_product_id: string; p_variation_id: string }
            Returns: undefined
          }
        | { Args: { p_variant_id: string }; Returns: undefined }
      process_personalization_atomic:
        | {
            Args: { p_order_id: string; p_personalizations: Json[] }
            Returns: undefined
          }
        | {
            Args: { p_quantity: number; p_variant_id: string }
            Returns: undefined
          }
      process_pos_sale_atomic: {
        Args: {
          p_cart: Json[]
          p_company_id: string
          p_customer_id: string | null
          p_payment_method: string
          p_total: number
        }
        Returns: string
      }
      process_sale_atomic: {
        Args: {
          cart_items: Json[]
          customer_id_param: string
          total_amount_param: number
        }
        Returns: undefined
      }
      redeem_loyalty_points: {
        Args: { p_customer_id: string; p_points: number; p_reason: string }
        Returns: undefined
      }
      register_delivery_v2: {
        Args: { p_deliveries: Json; p_log_entry?: Json; p_order_id: string }
        Returns: undefined
      }
      register_partial_delivery:
        | {
            Args: { p_delivery_data: Json; p_order_id: string }
            Returns: undefined
          }
        | {
            Args: {
              p_items_delivered?: Json
              p_notes?: string
              p_order_id: string
              p_quantity: number
            }
            Returns: undefined
          }
      reserve_inventory_stock: {
        Args: { p_quantity: number; p_variant_id: string }
        Returns: undefined
      }
      transform_to_finished: {
        Args: { p_quantity: number; p_variant_id: string }
        Returns: undefined
      }
      update_product_stock_atomic:
        | {
            Args: {
              p_new_stock: number
              p_product_id: string
              p_variation_id?: string
            }
            Returns: undefined
          }
        | {
            Args: { p_delta: number; p_field: string; p_variant_id: string }
            Returns: undefined
          }
      upsert_stock: {
        Args: {
          p_color_id: string
          p_product_id: string
          p_quantity: number
          p_size_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      user_role: "admin" | "editor" | "viewer"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: ["admin", "editor", "viewer"],
    },
  },
} as const
