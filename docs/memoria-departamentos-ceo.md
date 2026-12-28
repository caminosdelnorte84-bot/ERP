# Memoria estratégica — Estructura de departamentos del taller

**Para:** el CEO del taller (Jorge). **De:** la arquitectura EPR/ERP+CRM+IA que venimos documentando.
**Objetivo:** que el CEO arme los departamentos operativos del taller sobre la columna vertebral del sistema, sin escatimar recursos. Cada departamento tiene una sola cabeza responsable, KPIs medibles, el módulo del sistema que lo sostiene y los recursos concretos.

> Convención del material: se escribe "EPR/CMR" pero los términos correctos son **ERP/CRM**.
> Referencias `§n` apuntan a las secciones de `docs/epr-crm-resumen.md`.

## Principios transversales (no se negocian)

1. **Una sola fuente de verdad:** todo vive en eprAI (Supabase = system of record). Ningún departamento lleva su propio Excel suelto como dato oficial (§1, §11, §17).
2. **El modelo propone, la iPaaS valida y ejecuta:** la IA agéntica genera el borrador (cotización, pedido, factura, movimiento de almacén); la capa de orquestación (n8n on-prem) valida contra reglas y stock y **recién ahí COMMIT** (§9, §21).
3. **Draft-first fiscal:** nada que mueva dinero o stock se escribe confirmado de golpe; nace como *draft* y lo cierra la validación (§6, §7).
4. **Governance de 6 pilares + fin del per-seat:** la gobernanza es del sistema (RLS, auditoría, aprobaciones), no de cabezas humanas en cada paso (§6).
5. **Alertas por eventos, no por polling:** stock crítico y anomalías fiscales se disparan por Realtime/WAL + webhooks en COMMIT (§21).

---

## 1) Comercial / Ventas
- **Misión:** convertir leads en pedidos validados sin fricción.
- **Responsable:** 1 Lead de Ventas (cabeza única; en el taller, puede ser el propio CEO hasta contratar).
- **KPIs:** % conversión lead→pedido; ciclo lead→pedido; % de pedidos que pasan la validación agéntica a la primera; ticket promedio por canal.
- **Lo cubre:** §2 (cotización→orden de venta del O2C), §3 (IA agéntica CRM-ERP), §4 (validación agéntica de pedidos), §10 (canales e-com + POS + click & collect).
- **Recursos:** módulo CRM + motor de cotización en eprAI; agente agéntico de validación de pedidos; canal POS/e-com unificado; datos de fidelidad.

## 2) Marketing
- **Misión:** demanda recurrente y retención, no solo ventas spot.
- **Responsable:** 1 Marketer (part-time / freelance; el taller escala, no el marketing).
- **KPIs:** MQLs por mes; tasa de apertura/clic de email; costo por lead; % de clientes que repiten (retención).
- **Lo cubre:** §15 (flujos de email marketing: Klaviyo/Mailchimp/ActiveCampaign), §10 (fidelización), §11 (KPIs cruzados).
- **Recursos:** plataforma de email + automatización; segmentación por el master de clientes del CRM; panel de retención del BI.

## 3) Producción (3D + Sublimación)
- **Misión:** transformar orden de trabajo en producto entregado, a parámetros fijos.
- **Responsable:** 1 Jefe de Producción (opera impresoras + sublimadora).
- **KPIs:** % pedidos entregados en plazo; utilización de máquinas; merma/defectos por lote; lead time orden→producto listo.
- **Lo cubre:** §7 (arquitectura 3D, O2C de 8 etapas, fiscal draft-first BD/PT), §12 (hand-off contable PGI de producción→almacén).
- **Recursos:** órdenes de trabajo en eprAI; parámetros fijos de sublimación **registrados en el sistema, no en la cabeza** (cerámica 180 s / polímero 120 s a 180 °C); validación de material PLA≠PETG antes de imprimir.

## 4) Almacén
- **Misión:** inventario exacto y rastreo por bobina, cero stockout de insumo.
- **Responsable:** 1 Lead de Almacén.
- **KPIs:** exactitud de inventario (cycle count); % stockout de insumo crítico; velocidad de picking; utilización de espacio (slots).
- **Lo cubre:** §12 (WMS: bins/slotting, picking, PGI, cycle counts, putaway; **QR por bobina** para el taller), §21 (alertas de stock por Realtime/WAL).
- **Recursos:** módulo WMS con bin/slotting; etiqueta QR por bobina; alertas en tiempo real de reabastecimiento.

## 5) Finanzas / Contabilidad
- **Misión:** cobrar, timbrar y cerrar sin errores fiscales.
- **Responsable:** 1 Contador/CFO (externo o interno; la cabeza es una sola persona con firma).
- **KPIs:** DSO (días de cobranza); % de facturas timbradas bien a la primera (ARCA); precisión del cash application; COGS por línea de producto.
- **Lo cubre:** §13 (pasarelas + cash application AR_CASH_RECEIPTS_ALL; fiscal timbrado ARCA; ASC 606/NIIF 15), §6 (gobernanza fiscal), §15 (payroll→GL/AP/centros de costo).
- **Recursos:** motor fiscal ARCA + timbrado; cash application agéntica; libro mayor por centros de costo; COGS ligado a producción y almacén.

## 6) RRHH / Talento
- **Misión:** gente correctamente mapeada a costo, para que el COGS sea real.
- **Responsable:** 1 HR Lead (part-time; a escala de taller cubre nómina y centros de costo).
- **KPIs:** % de horas de cada operario mapeado a un centro de costo; costo de mano de obra por pedido; rotación; tiempo de onboarding.
- **Lo cubre:** §15 (HCM: flujos de nómina→GL/AP/centros de costo + master de empleados; costo de mano de obra entra en COGS), §13 (COGS).
- **Recursos:** master de empleados; captura de horas por orden de trabajo; integración nómina→GL en tiempo real (o lotes vía iPaaS).

## 7) Soporte / Adopción + Inteligencia
- **Misión:** que cada usuario nuevo se apure solo y el CEO vea el negocio sin fricción.
- **Responsable:** 1 Lead de Soporte/Adopción (puede ser el mismo administrador del sistema).
- **KPIs:** % de usuarios que completan onboarding sin ayuda; tiempo de resolución de ticket; NPS; % de decisiones del CEO apoyadas en el panel.
- **Lo cubre:** §14 (DAP: onboarding nativo, simuladores, usage analytics — en eprAI es capa del producto, no algo comercial aparte), §11 (los 3 paneles mínimos: ventas, producción, caja), §16 (capa agéntica fila 2: orquestación).
- **Recursos:** capa de onboarding nativa en eprAI; 3 paneles BI (descriptivo→diagnóstico→predictivo); agente de soporte.

---

## Infraestructura compartida (el "no escatimar recursos")
- **System of record:** Supabase (PostgreSQL + RLS) — §17, §18. Conectores: Supavisor Transaction Mode para la app; `service_role` **solo** en backend, nunca en el cliente (§19, §20, §22).
- **Orquestación agéntica:** n8n on-prem como capa de orquestación (fila 2 de la matriz §16): propone→valida→ejecuta, COMMIT solo tras validación.
- **Eventos:** pg_net + Realtime/WAL para alertas de stock y fiscal en COMMIT (§21).
- **BI/DW:** un data warehouse como única fuente de verdad para los paneles de todos los departamentos (§11).

## Gobernanza (aplica a todos los departamentos)
- RLS por rol + auditoría de accesos (§18, §22); cada movimiento fiscal es draft→validado→comitado (§6, §7); aprobaciones por monto donde hay riesgo (§6).

## Secuencia de armado (pasos pequeños, 5–10 min cada uno)
1. **Semana 1:** fijar a las 7 cabezas responsables (una sola persona por departamento, aunque sea part-time) — ✅ hecho, ver sección 6.
2. **Semana 2–3:** poner §3 y §4 (Comercial) sobre CRM + validación agéntica.
3. **Semana 4:** Almacén §12 con QR por bobina + alertas de stock §21.
4. **Semana 5:** Producción §7 (órdenes + parámetros fijos registrados).
5. **Semana 6:** Finanzas §13 (fiscal ARCA + cash application).
6. **Semana 7:** RRHH §15 (mapeo de horas→centros de costo→COGS).
7. **Semana 8:** Soporte §14 + los 3 paneles §11.

**Regla de operación:** antes de tocar un pedido, consultar `pedidos.md`. Si un paso está incompleto o con duda, se marca *bloqueado* y se avisa — no se adivina. Priorizar terminar los departamentos simples sobre perfeccionar los complejos.

## 6. Cabezas responsables — Semana 1 (fijadas 2026-12-26)

Una sola persona por departamento. A esta escala (1–5 personas) se cubre cada cabeza, no se deja hueco ("no escatimar recursos"): Jorge retiene los frentes finos y se contratan las cabezas que requieren firma o especialización.

| # | Departamento | Cabeza | Estado |
|---|---|---|---|
| 1 | Comercial / Ventas | Jorge (CEO) — el trabajo pesado lo hace la validación agéntica + n8n | ✅ Fijada |
| 2 | Marketing | **Jorge interinamente** ("por ahora soy yo"); el freelance ingresa cuando el CRM genere volumen de leads (§2) | ⚠️ Interino |
| 3 | Producción 3D + Subli | **Jorge interinamente** ("por ahora soy yo"); se contrata al operario senior cuando el volumen lo justifique | ⚠️ Interino |
| 4 | Almacén | **Jorge interinamente** — misma cabeza que Producción (doble gorra estructural: nave chica, QR por bobina) | ⚠️ Interino |
| 5 | Finanzas / Contabilidad ARCA | **Jorge (CEO) interino** — "no existe contador por ahora, soy yo": firma ARCA, cash application y cierre; el contador externo se contrata cuando el volumen lo exija (perfil abajo) | ⚠️ Interino |
| 6 | RRHH / Talento | **Jorge** part-time (el contador externo se suma al corte de nómina cuando ingrese; perfil en §6) | ✅ Fijada (estructural) |
| 7 | Soporte / Adopción | Jorge (admin del sistema) | ✅ Fijada |

**Orden de nombramiento (actualizado 2026-12-26):** **Todas las cabezas las cubre Jorge interinamente** ("por ahora soy yo"), incluyendo Producción+Almacén (#3/#4) y Finanzas. No hay ninguna contratación obligatoria hoy. Contrataciones futuras, en orden de aparición: 1º **marketing freelance** (entra cuando el CRM genere volumen de leads, §2) → 2º **operario senior** (cubre #3 y #4 cuando la producción exija especialización) → 3º **contador externo**, solo cuando el volumen fiscal lo justifique (perfil abajo).

### Perfil del contador externo (para cuando se lo contrate)

- **Fiscal ARCA:** experiencia con e-Factura (timbrado, CUIT, emisión) y reportes ARCA; firma única de lo fiscal (§13).
- **Cash application:** revisa y aprueba los drafts que arma el agente agéntico (AR_CASH_RECEIPTS_ALL); él firma el cierre, el sistema propone (§9).
- **SLA mensual:** cierre de mes, reporte de anomalías, conciliación de cobros; ve el negocio en el panel BI §11.
- **Costo:** tarifa mensual fija (no por factura) — "no escatimar recursos": senior que firme, aunque sea part-time.
- **Onboarding en eprAI:** rol RLS "finanzas" en Supabase; **nunca** `service_role` ni acceso directo a la BD (§22).

**Regla:** doble gorra está permitida; doble responsabilidad no — cada departamento tiene exactamente una cabeza; la #4 nunca tiene dos.

## Opcional (no por defecto)
- Jorge cubre Marketing los primeros meses y el freelance ingresa recién con volumen (cambia el orden de nombramiento del default).
- Separar Marketing de Comercial en 2 personas cuando el volumen lo justifique.
- Contratar HR Lead en planta (hoy part-time).
- Pasar de orquestación n8n a agentes en código (LangGraph, fila 3 de §16) solo si la validación agéntica exige lógica que n8n no cubre.
