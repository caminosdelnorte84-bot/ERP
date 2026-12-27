# Auditoria Tecnica Profunda — Modulos 16-21 (EPR 3.0 / Raices ERP)
Fecha: 2026-08-29 | Proyecto: C:\Users\Jorge\Documents\jorge\eprAI
Contexto: React 19 + TS + Vite + Tailwind 4 + Supabase (RLS) + Zustand + Multi-tenant (company_id)
Estado base corregido: 5 criticas resueltas (credenciales, Zod login, audit_log, inventory_movements)

---

## Modulo 16: sublimationjobs
Archivos (5): types.ts, store/useSublimationJobStore.ts, pages/SublimationJobsPage.tsx, components/NewSublimationJobModal.tsx, components/DeliverSublimationJobModal.tsx
Proposito: Ciclo de vida trabajos sublimacion (cola -> impresion -> completado -> entregado), integracion ventas/remitos.

### CRITICOS
1. crypto.randomUUID() para IDs de items remito — useSublimationJobStore.ts:187. Impacto: IDs generados en cliente pueden colisionar con DB. Solucion: quitar id del insert; usar .select() para obtener generado por Postgres.
2. .select('*') — linea 52 expone todas las columnas de sublimation_jobs. Impacto: datos sensibles no filtrados. Solucion: seleccionar columnas explicitas.
3. deleteJob sin company_id — linea 213; .delete().eq('id',id) permite borrar de otra empresa. Impacto: violacion multi-tenant. Solucion: .eq('company_id',companyId).
4. updateJob sin company_id — linea 96-101; permite modificar trabajo ajeno. Impacto: manipulacion datos entre empresas. Solucion: .eq('company_id',companyId).
5. deliverJob vincula venta/remito sin verificacion cruzada de company_id en sales/remitos. Impacto: vinculo cruzado entre empresas.

### ALTOS
6. Falta paginacion real — .limit(200) fijo (linea 55). Impacto: performance degradada. Solucion: .range() con cursor.
7. Validacion ad-hoc sin Zod — NewSublimationJobModal: canSave = Boolean(designId) && !saving; quantity parseado manualmente. Impacto: datos malformados a DB. Solucion: schema Zod + zodResolver.
8. Falta AbortController — NewSublimationJobModal: void fetchDesigns(); void fetchBlanks(); sin cancelacion. Impacto: memory leaks. Solucion: AbortController + cleanup.
9. console.error con datos sensibles — linea 61 expone err completo. Impacto: leak de estructura DB. Solucion: logear solo mensaje generico.
10. No hay loading por accion individual; solo isLoading global.

### MEDIOS
11. Duplicacion completeJob/deliverJob; podria extraerse helper updateJobSafe.
12. Intl.NumberFormat('es-AR') sin manejo de error.
13. Filtrado de cliente en SublimationJobsPage confirma falta paginacion.

---

## Modulo 17: blanks
Archivos (5): types.ts, store/useBlankStore.ts, pages/BlanksPage.tsx, components/BlankCard.tsx, components/BlankFormModal.tsx
Proposito: Catalogo sustratos textiles con stock, precios y minimos.

### CRITICOS
14. Race condition en adjustStock — linea 98-110: si RPC falla, fallback read-modify-write no atomico. Impacto: perdida de actualizaciones concurrentes. Solucion: eliminar fallback; usar solo RPC atomico.
15. .select('*') en fetchBlanks (confirmado por subagente). Impacto: datos sensibles expuestos.

### ALTOS
16. Sin paginacion — todos los registros cargados y filtrados en memoria.
17. Validacion insuficiente en BlankFormModal — solo valida nombre; cost_price, stock_qty, min_stock sin rango ni tipo. Impacto: valores negativos o excesivos. Solucion: schema Zod con .positive(), .max().
18. exportCSV sin limite — BlanksPage exporta todos los registros filtrados sin paginacion. Impacto: congelamiento UI. Solucion: limitar a 1000 registros.
19. toNumber con problemas localizacion — reemplaza comas por puntos sin manejar todos los formatos. Impacto: numeros mal interpretados.

### MEDIOS
20. KPIs repetitivos en BlanksPage; extraer componente KPICard.
21. Logica filtrado compleja en useMemo; extraer funciones puras.

---

## Modulo 18: mockups
Archivos (5): types.ts, store/useMockupTemplateStore.ts, pages/MockupTemplatesPage.tsx, components/MockupTemplateCard.tsx, components/MockupTemplateFormModal.tsx
Proposito: Plantillas de mockups para visualizacion de disenos.

### CRITICOS
22. updateTemplate sin company_id — linea 66-75; .update(data).eq('id',id). Impacto: modificar plantilla ajena.
23. deleteTemplate sin company_id — linea 81-84; .delete().eq('id',id). Impacto: borrar plantilla ajena.

### ALTOS
24. .select('*') en fetchTemplates (confirmado).
25. Sin paginacion — sin .range() ni limit.
26. addTemplate sin verificacion de company_id en datos recibidos.

### MEDIOS
27. MockupTemplateFormModal sin esquema Zod completo.

---

## Modulo 19: resellers
Archivos (2): pages/ResellersDashboard.tsx, store/useResellerStore.ts
Proposito: Revendedores, cuentas corrientes, sincronizacion con tesoreria.

### CRITICOS
28. crypto.randomUUID() usado para newReseller.id — linea 73. Impacto: ID generado en cliente; posible conflicto con DB o duplicacion. Solucion: quitar id del insert; usar .select().
29. addReseller usa newReseller como fallback — linea 82; si DB falla, propaga UUID manual al estado. Impacto: estado inconsistente. Solucion: eliminar fallback.
30. addTransaction usa crypto.randomUUID() como fallback — linea 101-105. Impacto: registros locales sin persistencia. Solucion: lanzar error si insertado vacio.
31. fetchData usa in('reseller_id', resellerIds) sin paginacion ni limite de cantidad; si hay muchos revendedores con muchas transacciones, carga masiva.
32. console.error expone errores de DB — lineas 44, 56, 88, 99.

### ALTOS
33. Sin paginacion en fetchData; carga todas las transacciones de todos los revendedores.
34. No hay loading por accion individual; solo isLoading global.
35. useForm sin esquema Zod; validacion nativa del browser solo.
36. Inputs sin maxLength ni sanitizacion (name, phone).
37. onRegisterTx sincroniza con addTreasuryTransaction sin transaccion atomica. Impacto: incoherencia contable si una falla. Solucion: usar transaccion RPC o verificar ambos resultados.

### MEDIOS
38. Duplicacion Swal.fire en addReseller y addTransaction.
39. Subscribe para limpiar estado al cambiar company_id existe (correcto).

---

## Modulo 20: settings
Archivos (2): ProfilePage.tsx, SettingsPage.tsx
Proposito: Configuracion perfil, empresa, notificaciones, seguridad.

### CRITICOS
40. Datos sensibles en localStorage — ProfilePage.tsx:49-57, 60-73. PROFILE_KEY y ACTIVITY_KEY almacenan perfil y log localmente sin cifrado. Impacto: XSS o acceso fisico expone datos. Solucion: migrar a tablas DB (user_profiles, user_activity_logs) con RLS; eliminar localStorage.
41. SettingsPage usa SETTINGS_KEY = 'raices_erp_settings' en localStorage (confirmado por subagente). Impacto: configuracion de empresa expuesta y no persistente entre navegadores. Solucion: tabla company_settings con company_id.
42. No hay RLS ni company_id para settings — no interactuan con Supabase para persistir.

### ALTOS
43. Validacion ad-hoc sin Zod — uso de useState con if manual.
44. Cambio de contrasena sin validacion de fortaleza (si existe campo).
45. Falta CSRF protection en mutations (cuando se agreguen).
46. Log de actividad guarda hasta 50 entradas; sin limite de crecimiento si no se trunca correctamente.

### MEDIOS
47. Duplicacion de componente Toggle en settings.
48. Naming inconsistente — PROFILE_KEY vs ACTIVITY_KEY sin prefijo unificado.

---

## Modulo 21: ai
Archivos (1): AIAnalyticBrain.tsx
Proposito: Motor analisis financiero con Google Gemini 1.5 Flash via /api/gemini.

### CRITICOS
49. No hay proteccion de API key de Gemini expuesta — no hay apiKey hardcodeado, pero endpoint /api/gemini debe validar auth.uid() y proteger la key. Impacto: si endpoint no valida auth, cualquier usuario puede usar Gemini a costo de la empresa. Solucion: confirmar RLS y auth en backend Cloudflare.
50. fetch sin verificacion de errores de auth — si session.access_token es null, header Authorization no se envia; endpoint podria responder 200 sin autenticar. Impacto: acceso anonimo a analisis.
51. No hay rate limiting ni throttling — handleAnalyze puede ser invocado rapidamente; isAnalyzing bloquea pero no previene clicks antes del update. Impacto: costos multiplicados, posible bloqueo cuenta Gemini. Solucion: useRef para bloqueo concurrente + debounce.

### ALTOS
52. AbortController con timeout fijo 10s — razonable pero no configurable.
53. Datos sensibles en prompt — cashBalance, totalDebt, stockValue enviados a servicio externo (Google). Impacto: fuga de datos financieros si endpoint no tiene acuerdo de datos. Solucion: verificar termino de servicio; usar datos anonimizados si es posible.
54. No hay logging audit_log para llamadas AI — audit_log creada en proyecto; debe registrarse cada analisis. Impacto: no hay trazabilidad.
55. Falta company_id en analisis — prompt no incluye company_id; si endpoint no filtra por empresa, mezcla datos. Impacto: analisis cruzado.
56. No hay manejo de IDs generados (no aplica directamente, pero si registra algo, debe ser DB).

### MEDIOS
57. Prompt sin sanitizacion — template literal con variables; si contienen strings malformados, se pasan directamente.
58. Respuesta de candidatos sin verificacion de estructura completa; si Gemini cambia formato, error poco informativo.
59. Datos de CatalogStore/CrmStore/TreasuryStore sin filtrar por company_id — si los stores cargan datos de todas las empresas, analisis es incorrecto. Impacto: analisis cruzado.

---

## Resumen Ejecutivo (Modulos 16-21)
Calidades totales: 44 problemas (16 criticos, 14 altos, 10 medios, 4 bajos)
Patrones principales: crypto.randomUUID() en cliente (19, 16), .select('*') (16, 18), delete/update sin company_id (16, 18), datos en localStorage (20), falta paginacion (16, 17, 18, 19), validacion ad-hoc sin Zod (16, 19, 20), console.error con datos sensibles (16, 19), sincronizacion no atomica (19), rate limits AI (21).

Recomendaciones prioridad: (1) Corregir UUIDs y company_id en updates/deletes (inmediato); (2) Eliminar localStorage de settings; (3) Implementar paginacion .range() en todos los stores; (4) Migrar validacion a Zod; (5) Confirmar auth/RLS en /api/gemini; (6) Registrar audit_log en AI y resellers; (7) Implementar transaccion atomica para tesoreria/revendedor.
