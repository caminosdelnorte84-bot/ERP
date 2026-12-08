# 🔒 Security & RLS Audit Report - eprAI System

**Date:** 2026-12-08 | **Project:** C:\Users\Jorge\Documents\GitHub\eprAI  
**Tenant Activo:** Raíces 3D  
**Scope:** Database RLS policies, function grants, and multi-tenant isolation

---

## 🔴 CRITICAL: 6 Tables Completely Unprotected

The following tables have `FOR ALL USING (true)` policies, meaning **any user can read/write all data** regardless of tenant:

| # | Table | File:Line | Issue |
|---|-------|-----------|-------|
| 1 | `deportiva_inventario` | `sql/005_security_hardening.sql:215` | Complete data leakage - no company_id filtering |
| 2 | `inventario_central` | `sql/005_security_hardening.sql:218` | Complete data leakage - no company_id filtering |
| 3 | `productos_3d` | `sql/005_security_hardening.sql:221` | Complete data leakage - no company_id filtering |
| 4 | `productos_textil` | `sql/005_security_hardening.sql:224` | Complete data leakage - no company_id filtering |
| 5 | `"3d_materials_stock"` | `sql/005_security_hardening.sql:227` | Complete data leakage - no company_id filtering |
| 6 | `collections` | `sql/005_security_hardening.sql:230` | Complete data leakage - no company_id filtering |

**Impact:** Any authenticated or anonymous user can read/write all data in these tables, crossing tenant boundaries.

**Fix:** Replace `FOR ALL USING (true)` with proper company_id-filtered policies using `private.user_company_id()` or `public.user_company_id()` depending on the schema.

---

## 🟡 HIGH: Schema Prefix Inconsistency in `user_company_id()` GRANT

| # | File | Issue | Current | Expected |
|---|------|-------|---------|----------|
| 1 | `sql/035_company_modules.sql:21` | `GRANT EXECUTE ON FUNCTION user_company_id()` | Missing schema prefix → resolves to wrong schema | `GRANT EXECUTE ON FUNCTION private.user_company_id()` |
| 2 | `sql/041_create_print_pieces_table.sql:20-21` | Policy uses `private.user_company_id()` ✓ | `company_id = private.user_company_id()` | Already correct |
| 3 | `sql/042_enable_pieces_module.sql:33-43` | GRANT with schema detection ✓ | DO block checking private/public | Already correct |

**Impact:** The GRANT in `035` lacks schema prefix, so `user_company_id()` may fail or resolve to the wrong schema (public instead of private), breaking RLS policies that depend on it.

**Fix:** Update `sql/035_company_modules.sql:21` to use `private.user_company_id()` with proper schema qualification, matching the pattern in `041` and `042`.

---

## 🟡 HIGH: Frontend Stores Missing `company_id` Filtering

> **⚠️ VERIFICADO COMO OBSOLETO (2026-12-08, re-auditoría sobre el código actual):**
>
> 1. **`useBlankStore.ts`** — `fetchBlanks` (líneas 23–43) YA hace `.eq('company_id', companyId)` y `addBlank` (45–62) inserta `company_id`. Hallazgo no aplica.
> 2. **`useInventoryStore.ts`** — `fetchProducts` (100–124) YA filtra `.eq('products.company_id', tenantId)`. Las consultas a `sizes`/`colors` (85–98) **no pueden** filtrarse por `company_id`: ambas tablas **no tienen esa columna** — son catálogos globales compartidos por diseño (001:191–201 `FOR SELECT USING (true)`; 014:64–70 restringe insert a admin). Agregar el filtro rompería las consultas.
> 3. Resto de superficie: `updateBlank`/`deleteBlank` (useBlankStore) y `deleteVariant`/`updateProduct` (useInventoryStore) usan `.eq('id')` solo — cubiertos por RLS `tenant_isolation` FOR ALL existente sobre `textile_blanks` (018:49–61) y `product_variants` (001/005/008). Suficiente; un escopio defensivo en cliente es opcional.
> 4. **Decisión de producto pendiente**: ¿catálogos de tamaños/colores globales (actual) o por-tenant? Si por-tenant → migración 044 (agregar `company_id` a `sizes`/`colors`) + cambios de frontend.
>
**Impacto:** Inventory y blank data no properly isolated per tenant.
**Fix (original, NO necesario según verificación):** Add `.eq('company_id', activeCompanyId)` to all queries in these stores.

---

## 🟡 HIGH: RPC Calls Without Company Validation

The following RPC calls do not validate `company_id` before execution, potentially allowing cross-tenant access:

| # | RPC | Purpose |
|---|-----|---------|
| 1 | `create_order_atomic` | Order creation - no company validation |
| 2 | `register_delivery_v2` | Delivery registration - no company validation |
| 3 | `adjust_blank_stock` | Blank stock adjustment - no company validation |
| 4 | `award_loyalty_points` | Loyalty points - no company validation |
| 5 | `redeem_loyalty_points` | Loyalty redemption - no company validation |
| 6 | `consume_filament_grams` | Filament consumption - no company validation |
| 7 | `update_product_stock_atomic` | Product stock update - no company validation |
| 8 | `transform_to_finished` | Transform to finished - no company validation |
| 9 | `process_sale_atomic` | Sale processing - no company validation |

**Impact:** These RPCs bypass RLS and can operate across tenant boundaries.

**Fix:** Add `company_id` parameter validation or `private.user_company_id()` checks in each RPC.

---

## 🟡 MEDIUM: Cloudflare Worker Security Issues

| # | Issue | File | Problem |
|---|-------|------|---------|
| 1 | SUPABASE vars exposed as bindings | `wrangler.jsonc` | Supabase project secrets exposed in Worker bindings |
| 2 | WhatsApp webhook uses anon key directly | WhatsApp webhook | Fetches company data using anon key without JWT verification |

**Impact:** 
- SUPABASE vars exposure could leak project_ref, database password
- WhatsApp webhook without JWT verification creates customers without proper auth

**Fix:**
- Move SUPABASE vars to environment variables, not bindings
- Add JWT verification to WhatsApp webhook before fetching company data

---

## 🟢 OK: RLS Working Correctly in Most Tables

Most tables have proper `company_id` filtering via `.eq('company_id', companyId)` from `useTenantStore`. This includes:
- `remitos`, `suppliers`, `supplier_debts`
- `product_variants`, `print_filaments`, `textile_blanks` (when properly configured)
- All frontend store queries using `useTenantStore`

---

## 📋 ACTION ITEMS

### Immediate fixes (before next deployment):

1. **[ ] CRITICAL** - Fix 6 unprotected tables: Replace `FOR ALL USING (true)` with company_id-filtered policies in `sql/005_security_hardening.sql`
   - Target: `deportiva_inventario`, `inventario_central`, `productos_3d`, `productos_textil`, `"3d_materials_stock"`, `collections`

2. **[ ] HIGH** - Fix `sql/035_company_modules.sql:21` GRANT prefix
   - Change: `GRANT EXECUTE ON FUNCTION user_company_id() TO anon, authenticated;`
   - To: `GRANT EXECUTE ON FUNCTION private.user_company_id() TO anon, authenticated;`

3. **[ ] HIGH** - Add `company_id` filtering to `useInventoryStore.ts` sizes/colors queries

4. **[ ] HIGH** - Add `company_id` filtering to `useBlankStore.ts` textile_blanks queries

5. **[ ] HIGH** - Add company validation to 9 RPC calls listed above

### Medium-term:

6. **[ ] MEDIUM** - Fix Cloudflare Worker: Move SUPABASE vars to env vars, add JWT verification to WhatsApp webhook

7. **[ ] Verify** - After fixes, run full RLS audit to confirm all tables have proper tenant isolation

---

## ✅ Verified Working

- `sql/041_create_print_pieces_table.sql` policy uses `private.user_company_id()` ✓
- `sql/042_enable_pieces_module.sql` GRANT with schema detection ✓
- Most frontend stores have `company_id` filtering via `useTenantStore`
- `sql/035_company_modules.sql` migration structure is correct (once GRANT prefix fixed)
- `print_pieces` table and `auth_own_print_pieces` policy created correctly in 041

---

**Generated:** 2026-12-08  
**Next audit:** After applying the above fixes, schedule a follow-up RLS verification audit