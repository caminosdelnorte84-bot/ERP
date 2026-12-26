# Resumen: Sistema EPR/ERP + CRM con IA agéntica

> **Propósito:** resumen vivo del material de investigación sobre el sistema (EPR/ERP + CRM + IA agéntica). Se actualiza con cada nueva sección que el usuario proporciona.
> **Convención:** los términos correctos son **ERP** (no "EPR") y **CRM** (no "CMR").

*Última actualización: 2026-12-26 — incluye las secciones 1 a 22 y la implementación del Panel BI (§11.5).*

---

## 1. Módulos estándar de un ERP

Un ERP centraliza funciones operativas y financieras en una única base de datos, dividido en módulos:

| # | Módulo | Alcance clave |
|---|--------|---------------|
| 1 | Finanzas y Contabilidad | GL, AR, AP, activos fijos, impuestos, presupuestos, multimoneda; cierre contable |
| 2 | Inventario y Almacenes (WMS) | stock, SKUs, trazabilidad de lotes, recuentos cíclicos, multi-bodega |
| 3 | Compras y Cadena de Suministro (SCM) | órdenes de compra (PO), proveedores, logística, planeamiento de demanda |
| 4 | Ventas y Gestión Comercial | cotizaciones, pedidos de clientes, facturación |
| 5 | Recursos Humanos y Nómina (HRM) | expedientes, control de tiempos, onboarding, nómina |
| 6 | Producción y Fabricación (MRP) | planeamiento, BOM, shop floor, rutas de fabricación |
| 7 | Bancos y Tesorería | cuentas, cajas, billeteras virtuales, saldos en tiempo real |
| 8 | CRM y E-commerce | oportunidades, atención al cliente, tienda web |
| 9 | BI y Analítica | dashboards, informes en tiempo real, KPIs y márgenes |
| 10 | Proyectos y Servicios | contabilidad por proyecto, facturación por hitos, órdenes de campo |

## 2. Integración ERP↔CRM: ciclo Order-to-Cash (O2C)

Conecta el *front-office* (CRM) con el *back-office* (ERP). 5 etapas:

1. **MDM / Registro Dorado**: prospecto → cliente; los datos pasan al maestro de clientes del ERP, evitando duplicados y errores de facturación.
2. **Cotización → Orden de Venta**: un `Closed-Won` en el CRM (tras CPQ) detona el envío; el ERP lo convierte en una Orden de Venta formal.
3. **Validaciones automáticas**: disponibilidad de inventario (*Available-to-Promise*) + límite de crédito del comprador.
4. **Despacho y facturación**: el WMS hace picking/packing; en el *Post Goods Issue* se deduce el inventario, se registra el COGS, se emite la factura y se crea el asiento en Cuentas por Cobrar (AR).
5. **Cobro → CRM**: al cobrar se salda la factura y el CRM ajusta la línea de crédito del cliente.

**Mapeo de datos** (ej. `Account_ID` del CRM ↔ `Customer_No` del ERP; `Quote_ID` ↔ `Sales_Order_ID`) + **transformación** (fechas, divisas, tipografías).

**Beneficio:** visibilidad 360° para ventas en tiempo real (stock, despacho, saldos, historial) y reducción del DSO (Días de Ventas Pendientes de Cobro).

## 3. IA agéntica en la integración CRM-ERP

De sincronización periódica a **orquestación en tiempo real**:

1. **Arquitecturas agénticas / "headless"**: los agentes son "usuarios" que leen y ejecutan tareas entre el CRM y el ERP vía APIs; el protocolo **MCP** permite compartir contexto con las bases de datos.
2. **Automatización de hand-offs**: la IA lee datos no estructurados (contratos, correos de pedido), los clasifica y los estructura en el ERP.
3. **Nativos vs orquestación**: Agentforce, Copilot Studio, SAP Joule, Oracle Fusion Agents (nativos) vs n8n/Make/desarrollo a medida para pilas mixtas (ej. HubSpot + Odoo o Business Central).
4. **Gobernanza human-in-the-loop**: reglas de negocio migradas al **backend transaccional** (no solo UI) + principio **draft-first**: el agente prepara borradores y un humano aprueba antes de publicar o facturar.

## 4. Tareas concretas de la IA agéntica en los hand-offs del O2C

El cuello de botella está en los traspasos entre sistemas desconectados (CRM, correo, portales, PDF), no dentro del ERP. 6 capacidades:

1. **Interpretación de no estructurados**: contratos firmados, correos de pedido, *remittance advice* → reglas de precios, prorrateos y desglose estructurados en el ERP.
2. **Validación inteligente de pedidos**: el agente consulta saldo vencido, límite de crédito y ATP; propone *"Aceptar"*, *"Aceptar parcialmente"* o *"Requiere aprobación de finanzas"*.
3. **Gobernanza draft-first**: el agente **nunca emite facturas finales ni modifica precios maestros**; solo crea borradores, con aprobación humana.
4. **Cash application**: vincula pagos recibidos con facturas abiertas en el AR, reduciendo el *unapplied cash*.
5. **Impacto en KPIs**: menos errores de facturación y menor DSO.
6. **Sin reemplazar al ERP**: operación vía APIs; el ERP sigue siendo *System of Record* con *audit log* de cada transacción.

---

## 5. SAP Business One vs Odoo: elección para pyme

La decisión depende de la **madurez operativa**, el presupuesto y el nivel de flexibilidad requerido.

| Criterio | SAP Business One | Odoo |
| --- | --- | --- |
| **Filosofía** | Control, rigor y centralización de procesos | Flexibilidad, escalabilidad y adaptabilidad modular |
| **Modelo de software** | Propietario tradicional con licenciamiento | Código abierto (*open-source*) modular |
| **Implementación** | Estructurada y orientada al orden desde el día uno | Gradual; empezar pequeño y ampliar después |
| **Punto fuerte** | Trazabilidad y visión seria para operaciones exigentes | Ecosistema amplio (TPV, tienda web y marketing) |

- **SAP Business One — perfil ideal:** pymes consolidadas, más allá de la improvisación, con operaciones complejas (compras, inventario multi-ubicación). Fortalezas: control y centralización; decisiones estratégicas sobre contexto operativo confiable. Consideración: implementación formal y licenciamiento/mantenimiento rígido.
- **Odoo — perfil ideal:** pymes que quieren empezar liviano, digitalizar procesos clave y escalar a su propio ritmo. Fortalezas: arquitectura modular open-source; unifica contabilidad, ventas, inventario y CRM, extendiéndose nativamente a e-commerce, POS y marketing. Consideración: la libertad de personalización exige criterio; activar demasiados módulos sin lógica operativa clara crea un sistema excesivamente complejo.

**Relevancia para eprAI:** el perfil Odoo es el más cercano al proyecto — modular, open-source, con CRM + inventario + POS + e-commerce en un solo entorno. SAP Business One es el extremo opuesto: pymes ya consolidadas que priorizan control y trazabilidad rígida.

---

## 6. Capa ejecutiva: arquitectura, gobernanza y economía de la implementación

Resumen ejecutivo del panorama 2026: la transición de IA generativa a **IA agéntica** y la convergencia ERP↔CRM. Gasto global en IA proyectado a superar los **$2 trillones en 2026**; la madurez de datos y la gobernanza marcan la diferencia entre pilotos estancados y despliegues corporativos.

### 6.1 Delimitación funcional ERP vs CRM
- **ERP** = *back-office*: finanzas, inventario, cadena de suministro; prioridad en eficiencia interna y cumplimiento regulatorio.
- **CRM** = *front-office*: ventas, marketing, soporte; prioridad en acelerar ingresos y retención.
- Interdependencia: una conversión en CRM genera demanda sobre la cadena del ERP; la falta de fluidez puede colapsar el almacén.

**Dos arquitecturas posibles:**
| Enfoque | Ejemplos | Pros | Contras |
| --- | --- | --- | --- |
| Suite unificada (*all-in-one*) | Oracle NetSuite, Microsoft Dynamics 365, SAP S/4HANA | Base de código compartida, sin middleware, registro único de cliente | Menor profundidad funcional por módulo |
| Best-of-breed (especializada) | Salesforce + SAP/Epicor | Máxima sofisticación por departamento | Alta complejidad: APIs e iPaaS a desarrollar y mantener |

### 6.2 Transición a IA agéntica y paradigma *headless*
- Mercado de IA agéntica: de **$5.2 billones (2024)** a **$196.6 billones (2034)**, CAGR **43.8%**.
- **ERP/CRM headless**: la UI deja de ser el único acceso; los agentes operan sobre las APIs y las reglas de negocio se trasladas a la capa de servicios central.
- Estándares abiertos como **MCP** permiten que los agentes lean/escriban datos corporativos vía llamadas estandarizadas.
- **Vulnerabilidad estructural:** muchas validaciones (límites de crédito, topes de descuento) vivían solo en la UI. Un agente que opera por APIs las omite. Hay que **refactorizar los controles al backend y a la base de datos**.

### 6.3 Gobernanza y control: seis pilares
Brecha crítica: **71%** de los ejecutivos planea desplegar IA agéntica a corto plazo, pero solo **21%** tiene marcos formales de gobernanza/riesgo/control.

1. **Acceso directo a producción** vía APIs seguras (no exportaciones ni archivos estáticos).
2. **Escritura con validación previa** (test deterministas antes de tocar la BD).
3. **Usuarios de servicio con menor privilegio** (nunca credenciales de admin).
4. **Trazabilidad auditable** (lectura, acción propuesta, aprobador, cambio escrito).
5. **Aprobación humana obligatoria** en pasos críticos (crédito, precio, contabilización).
6. **Recuperación e idempotencia** (colas de reintento + claves de transacción únicas, sin escrituras duplicadas).

**Regla fiscal:** un agente **nunca emite ni contabiliza facturas solo**. Patrón **draft-first** + aprobación humana. Crítico en jurisdicciones con normativa estricta (SAF-T PT, QR/ATCUD en Portugal): una factura emitida es un documento tributario inalterable; un error del agente es una contingencia legal.

### 6.4 TCO y modelos de licenciamiento
**Primer año (estructura del TCO):**
| Componente | % del total |
| --- | --- |
| Servicios profesionales (consultoría + integración) | 35–55% |
| Licenciamiento / suscripción SaaS | 15–35% |
| Integraciones con terceros | 10–25% |
| Capacitación y gestión del cambio | 5–15% |

**Rangos de inversión:**
- **Pyme (100–500 empleados):** $150k–$750k el primer año; TCO a 3 años $230k–$920k.
- **Enterprise:** desde $500k, puede superar $5M.
- El **70%** de implementaciones de ERP no cumple sus objetivos originales (por replicar vicios operativos a medida). **Fit-to-standard** (<15% de personalización) corta costos hasta 40%.
- **Fin del *per-seat pricing*:** Gartner estima ~$234 billones en software empresarial expuestos al cambio hacia **créditos de consumo** (Copilot/Flex Credits, AI Units) o métricas transaccionales hacia 2030.

### 6.5 Conclusiones / pasos recomendados
El valor no está en una herramienta aislada sino en articular los sistemas de operaciones e ingresos.
- **Establecer MDM** de clientes centralizado antes de interconectar CRM↔ERP.
- **Auditar reglas de validación** (crédito, precio, descuento) para que vivan en las APIs del backend, no solo en la UI.
- **Fit-to-standard:** <15% de personalización de código.
- **draft-first** en toda transacción con impacto fiscal/contable generada por agentes.
- **Revisar contratos de software** para anticipar el paso de suscripción por usuario a consumo/créditos de IA.

**Relevancia para eprAI:** el TCO indica que el valor está en **datos y gobernanza**, no en la licencia. Prioridades: (1) datos maestros de clientes, (2) reglas de negocio en el backend, (3) minimalismo (*fit-to-standard*), (4) *draft-first* en facturación.

---

## 7. Empresa de personalización 3D: arquitectura especializada y O2C de 8 etapas

Aplicación de las secciones 1–6 al dominio concreto de impresión 3D y manufactura bajo demanda. La cadena de valor recorre tres capas:

```
[FRONT-OFFICE]    Configurador 3D · POS · CRM 360
        │  (Web APIs / Servicios Web)
[CONTROL Y GOBERNANZA]  Reglas de negocio en APIs · Mínimo privilegio · Auditoría · Idempotencia · Human-in-the-loop
        │  (Intercambio normalizado / mapeado)
[BACK-OFFICE]     Núcleo ERP: WMS · MRP · Contabilidad
```

### 7.1 Módulos esenciales en 3D

| Módulo | Función en el dominio 3D | Usuarios |
| --- | --- | --- |
| Configurador 3D / E-commerce | Captura geometría, materiales, colores, acabados; consulta compatibilidad, precios dinámicos y stock (ATP) antes de confirmar | Clientes / Ventas |
| POS / TPV | Táctil, modo offline con sincronización diferida; balanza de resinas/filamentos, impresora de tickets, escáner de código de barras | Tienda |
| CRM 360 | Historial, cotizaciones, archivos CAD, marketing multicanal (email, SMS, redes) con ROI por campaña | Ventas / Marketing |
| Productos y Activos 3D | Catálogo unificado; parámetros de personalización (tolerancias, relleno) y servicios (escaneado, modelado, post-procesado) | Producto |
| WMS / Inventario | Resinas, filamentos, polvos metálicos; trazabilidad por lotes; ATP multi-localización | Almacén |
| Producción / MRP | Archivo 3D → BOM + ruta de fabricación; conectividad con impresoras 3D; órdenes de trabajo y shop floor | Planta |
| Terceros | Datos maestros: clientes, contactos, proveedores | Administración |
| Comercial y Pedidos | Cotización → orden de venta → orden de compra | Ventas / Compras |
| Financiero y Contable | Libro mayor, AR/AP, rentabilidad por línea, conciliación bancaria | Finanzas |

### 7.2 Mapeo de datos: 3 ejemplos concretos
- **Mapeo**: `CustID` (ERP) ↔ `Customer Number` (CRM); `ShippingAddress` ↔ `DeliveryAddress`.
- **Transformación**: "EUR 1.500,00" (string del CRM) → `1500.00` (numérico para contabilidad).
- **Normalización**: "España" / "ES" / "Spain" → código ISO "ES" antes de aplicar reglas fiscales o de envío.

### 7.3 O2C en personalización 3D (8 etapas)
1. **Alta de cliente + crédito**: validación fiscal, historial, límite de crédito formal (CRM/ERP).
2. **Captura del pedido 3D**: configurador/POS/CRM; el CAD y las especificaciones se vinculan a la orden de venta.
3. **Validación y stock**: ATP de materias primas (WMS) + capacidad de maquinaria (MRP) → fecha de entrega.
4. **Factura en borrador**: tramos de cobro por hitos o anticipos según reglas comerciales.
5. **Entrega de factura**: borrador aprobado → portal del cliente o flujo de AP (pasarela, email).
6. **Cobranza (AR)**: alertas automáticas de vencimiento, salud del crédito comercial.
7. **Pago y aplicación de caja**: remesa bancaria ↔ facturas abiertas.
8. **Conciliación y reportes**: cierre en libro mayor, conciliación bancaria, KPIs DSO y CEI.

### 7.4 Plataformas agénticas y modelos de cobro

| Plataforma | Modelo de consumo |
| --- | --- |
| Salesforce Agentforce | Flex Credits (Data 360) |
| SAP Joule | AI Units (SAP BTP) |
| MS Copilot Studio + Agente de Pedidos de BC | Conectores nativos sobre Dataverse |
| Oracle AI / Fusion Agents | Procesos cruzados finanzas + SCM + CX |
| n8n / orquestación | Sistemas heterogéneos sin conector nativo |

### 7.5 Facturación segura y cumplimiento fiscal
- **Draft-first**: un agente o script **nunca** ejecuta solo `makeOrder`/`makeInvoice`/`post`; el borrador espera aprobación humana.
- Un documento fiscal emitido es **irretractable**: un error exige nota de crédito y rectificación de libros oficiales.
- **Normativas citadas**: Bangladesh (NBR, formato MUSHUK-6.3: BIN comprador y vendedor, desglose VAT y SD, número de factura con fecha y hora); Portugal (Portaria 195/2020 / SAF-T: QR + ATCUD obligatorios, archivo de auditoría fiscal).

**Relevancia para eprAI:** este material describe el propio dominio de eprAI (taller de impresión 3D + sublimación): configurador 3D → selección de material/acabado (PLA/PETG, cerámica/polímero); POS offline + balanza → pesaje de filamento y ventas de mostrador; trazabilidad por lotes → bobinas y resinas; MRP → BOM por pieza personalizada; post-procesado térmico → sublimación a 180°C. El O2C de 8 etapas con factura en borrador es el patrón *draft-first* (§4 y §6) aplicado al taller.

---

## 8. Capa Best-of-Breed: plataformas complementarias al ERP/CRM

Más allá del ERP (*back-office*) y del CRM (*front-office*), una arquitectura Best-of-Breed compone la pila con **8 familias** de soluciones especializadas. Coste estructural: cada integración entrante exige mantenimiento continuo (iPaaS), el trade-off que la compara contra all-in-one ya anticipa (§6.1).

| # | Categoría | Ejemplos | Función clave |
| --- | --- | --- | --- |
| 1 | Integración / Middleware (iPaaS) | Boomi, MuleSoft, Make, n8n | Interconecta las APIs del ERP, CRM y apps externas; evita la desincronización de datos |
| 2 | E-Commerce + POS | Shopify, Magento, BigCommerce, terminales POS | Tienda B2B/B2C y mostrador; stock en tiempo real y pedidos entrantes → facturación/despacho automáticos |
| 3 | BI & Analítica (Data Warehouse) | Power BI, Tableau, DWH | Paneles ejecutivos, proyecciones financieras y análisis en tiempo real sobre datos combinados ERP+CRM |
| 4 | WMS avanzado | WMS especializado | *Bin tracking*, rutas de *picking* optimizadas, coordinación con transportistas |
| 5 | Pagos + Cumplimiento fiscal (Tax/EDI) | Stripe, ACH, EDI, Avalara, Vertex | Cobros fluidos, intercambio electrónico de datos e impuestos calculados automáticamente por venta |
| 6 | IA agéntica y automatización | Agentes vía API | Conciliación de pagos bancarios, contratos en PDF, excepciones de cadena de suministro |
| 7 | Adopción digital (DAP) | Knowmore | Asistencia guiada sobre la interfaz: capacitación acelerada y menos resistencia al cambio |
| 8 | Marketing + RR. HH. | Mailchimp, Klaviyo, ADP, Workday | *Email marketing* y nómina/talento integrados al núcleo |

Notas de lectura:

- **iPaaS como pegamento**: sin él el Best-of-Breed se rompe por desincronización; es el mantenimiento continuo y el bloque más gordo del TCO (integración 35–55%, §6.4).
- **WMS especializado (categoría 4)** solo paga su coste con operaciones logísticas intensivas; una PME puede quedarse con el WMS del propio ERP (§1).
- **DAP (categoría 7)** es la contraparte operativa de la *change management* (5–15% del TCO, §6.4): guía al usuario sobre la misma pantalla del software.
- **Categoría 6** aplica los 6 pilares de gobernanza (§6.3): los agentes de conciliación y excepciones siguen el mismo patrón *draft-first* / *human-in-the-loop* (§4, §7.5).

**Relevancia para eprAI:** pila mínima viable para el taller: (1) n8n/iPaaS pegando POS + e-commerce al ERP, (2) BI con 3 paneles (DSO, rentabilidad por línea, stock crítico de filamento/resina), (3) DAP para capacitar sin parar la producción. Stripe/ACH + un tax motor local cubren cobros e impuestos sin EDI (el EDI pesa solo con clientes corporativos grandes).

---

## 9. iPaaS / Middleware: la capa de orquestación (detalle)

Detalle de la familia 1 de §8. Una **iPaaS** (*Plataforma de Integración como Servicio*) o **BPA** (*middleware* de procesos de negocio) es el orquestador central entre sistemas heterogéneos (ERP, CRM, WMS, e-commerce): en vez de integraciones punto a punto frágiles y costosas, una infraestructura unificada que gobierna flujos de datos, transforma información e interconecta apps por **APIs, servicios Web o webhooks**.

### 9.1 Cinco componentes clave
1. **Mapeo visual de datos (*Data Mapping*)**: drag-and-drop; ej. `ShippingAddress` (CRM) ↔ `DeliveryAddress` (ERP).
2. **Transformación y normalización** (antes de escribir en el receptor, para evitar fallos de validación):
   - *Formato*: `DD/MM/YYYY` → `YYYY-MM-DD`; divisas y decimales.
   - *Normalización de valores*: "USA" / "U.S." / "Estados Unidos" → "US".
   - *Picklists*: `Prospecto` (CRM) → `Nuevo` (ERP).
   - *Limpieza de texto*: espacios en blanco, símbolos no permitidos, Regex.
3. **Motor de reglas de negocio y validación** (integridad contable/operativa): *si* Lead = Calificado *→* crear cliente en ERP; *si* crédito en ERP = En Espera *→* bloquear nuevas órdenes en CRM; validación de tipos, longitudes, sintaxis y obligatorios **antes** de escribir en la base de destino.
4. **Conectores preconstruidos**: esquemas y metadatos automáticos para Salesforce, HubSpot, Dynamics 365, SAP, Odoo, Sage y RDBMS.
5. **Monitoreo en tiempo real + errores + idempotencia**: tableros de *payloads* rechazados, alertas de API, *audit logs*, reintento con clave única para no duplicar registros si cae la red (pilar 6 de §6.3).

### 9.2 Tiempo real vs. lotes
- **Tiempo real (event-driven / webhooks)**: evento en origen → webhook → ERP al instante. Uso: stock ATP, facturación, aprobación de crédito.
- **Lotes programados (batch)**: transacciones acumuladas en intervalos (ej. 2:00 AM). Uso: catálogos masivos, reportes ejecutivos, consolidación financiera.

### 9.3 Panorama por pila tecnológica
| Categoría | Plataformas | Escenario |
| --- | --- | --- |
| Low-code / BPA para pymes | Make, Zapier, n8n, BPA Platform | Multi-fabricante (HubSpot↔Odoo/BC); **n8n** autoalojado (*On-Premises*) para control total de APIs |
| Enterprise | MuleSoft, Boomi, SAP Integration Suite, Power Automate | Entornos complejos (Salesforce↔S/4HANA, multicloud); SOAP/OData y máxima seguridad |
| Middleware a la medida | Agentes/scripts Python o Node.js | Legados y propietarios sin conector estándar, solo APIs custom |

### 9.4 El middleware en la era de la IA agéntica
Regla: **el modelo propone, la iPaaS valida y ejecuta**. El agente (Agentforce, Copilot Studio, agentes sobre n8n) interpreta intención de correos o contratos en lenguaje natural y *propone* la acción comercial; la iPaaS es quien ejecuta las **validaciones deterministas en código** y la llamada API definitiva al ERP/CRM de forma segura. Es la materialización técnica del *draft-first* y la validación pre-escritura de §6.3: la IA nunca toca el sistema de registro directamente.

**Relevancia para eprAI:** n8n autoalojado encaja con la pila del taller (low-cost, control total). Los 5 componentes son el plano de la integración POS/configurador 3D → ERP: webhooks en tiempo real para stock ATP y crédito, lotes nocturnos para consolidación financiera, y el motor de reglas como capa donde viven las validaciones antes de escribir a la base (la misma capa donde luego se encajarían los agentes, §4).

---

## 10. E-Commerce y POS: los canales de ingresos en tiempo real (detalle)

Detalle de la familia 2 de §8. E-commerce y POS (TPV) son los dos canales *front-office* de captura de ingresos en tiempo real. Bien integrados al ERP/CRM (*back-office* financiero-operativo), convierten la operación en una arquitectura **omnicanal unificada**.

### 10.1 E-commerce ↔ ERP
- **O2C con pago anticipado**: el cliente paga *upfront*; secuencia **Orden de Venta → Despacho (Fulfillment) → Venta de Contado**. La tienda autoriza la tarjeta al comprar y captura los fondos al procesar/despachar: sin cotizaciones, análisis de crédito ni facturación a plazo (a diferencia del B2B convencional de §2).
- **Sincronización de inventario (ATP)**: el ERP alimenta la tienda con el stock real disponible; al confirmar la compra, descuenta o reserva al instante del almacén central o sucursal asignada, evitando **sobreventa (overselling)** entre canales digital y físico.
- **Contabilidad y facturación automatizadas**: al liquidarse el pago por la pasarela (Stripe, PayPal, etc.), el ERP emite solo el comprobante fiscal, registra el asiento de cobro y abona la reducción de inventario + COGS, sin intervención manual.

### 10.2 POS ↔ ERP
- **Venta directa en una transacción**: la orden, el cobro (efectivo, tarjetas, billeteras), la baja de inventario y el ticket/factura se ejecutan en una única **Cash Sale**.
- **Operativa offline + hardware**: UI táctil captura ventas en modo **desconectado** si cae la red y las sincroniza al restablecerse; se conecta a balanzas, impresoras de tickets, lectores de código de barras y cajones monederos (ej. Odoo POS).
- **CRM y fidelización**: en caja se identifica al cliente en el CRM, se aplican tarifas/promos, se acumulan **puntos de fidelidad** y se registra el historial de consumo para marketing.

### 10.3 Modelos de arquitectura
| Modelo | Enfoque | Trade-off |
| --- | --- | --- |
| **Unificada (suite nativa)** | Odoo / NetSuite (SuiteCommerce): web + tienda + POS dentro del mismo ecosistema ERP/CRM | Base de datos central compartida; sin mantenimiento de middleware |
| **Descentralizada (Best-of-Breed + middleware)** | Shopify / Magento + POS de terceros conectados al ERP (SAP, Dynamics) por APIs/iPaaS (§9) | Máxima especialización por canal; exige mapeo de datos riguroso (sin clientes duplicados ni inconsistencias de facturación/inventario) |

### 10.4 Beneficios operativos y financieros
- **Omnicanalidad real (Click & Collect)**: compra online + retiro o devolución en tienda física, con inventario y contabilidad sincronizados en tiempo real.
- **Fin del reingreso manual**: nadie transcribe tickets a fin de jornada; se eliminan descuadres de caja y errores humanos.
- **Cierre contable acelerado**: ventas presenciales y digitales alimentan libro mayor y tesorería al instante → conciliaciones bancarias diarias y visibilidad inmediata del flujo de caja.

**Relevancia para eprAI:** el taller es exactamente este caso: mostrador (POS) + configurador 3D + tienda online potencial. Un POS tipo Odoo **offline con balanza** encaja en el mostrador (pesar filamento/resina por cliente), y los puntos de fidelidad encajan con el cliente de sublimación recurrente (tazas, polímero, cerámica). Si se elige la suite unificada (§5: perfil Odoo), no hace falta middleware; si se agrega tienda online dedicada, n8n (§9) sincroniza ATP y la facturación automatizada. *Click & Collect* = comprar online y retirar en el taller.

---

## 11. BI & Data Warehouse: el cerebro analítico (detalle)

Detalle de la familia 3 de §8. El **Data Warehouse (DW)** y el **BI** consolidan la información dispersa del ERP (transacciones internas: finanzas, compras, inventario) y del CRM (interacciones comerciales: contactos, ventas, soporte) y la transforman en **conocimiento estratégico** para la toma de decisiones.

### 11.1 Data Warehouse: la única fuente de la verdad
Repositorio centralizado para análisis e informes, con histórico estructurado de múltiples sistemas:
- **Elimina silos**: unifica las bases de datos de ERP, CRM, e-commerce y pasarelas de pago bajo un modelo multidimensional uniforme (antes, cada departamento tenía su "versión de los hechos").
- **Normalización y saneamiento (ETL/ELT)**: *Extracción, Transformación, Carga* limpia, desduplica y estandariza; garantiza que métricas como *"Ingresos Netos"* o *"Cliente Activo"* se calculen con las mismas reglas en toda la organización.
- **Preserva el rendimiento transaccional**: los reportes analíticos pesados se corren sobre el DW, no sobre el ERP/CRM de producción (no frenan la operación diaria).

### 11.2 BI: dashboards y KPIs (las 3 capas de análisis)
Interfaz visual (Power BI, Tableau o analítica nativa del ERP) sobre el DW:
1. **Descriptivo (¿qué pasó?)**: métricas consolidadas en tiempo real — ventas, stock, P&L, cuentas por cobrar; ej. *pipeline* del CRM junto con facturación y margen real del ERP en un solo panel.
2. **Diagnóstico (¿por qué?)**: *drill-down* del indicador a la transacción individual; ej. caer el margen por costo de materia prima (ERP) o por descuentos excesivos del comercial (CRM).
3. **Predictivo/IA (¿qué pasará?)**: patrones de compra, proyección de demanda de inventario, *churn*; ej. predecir flujo de caja con el historial de cobro y el **DSO** del O2C (§2, §7.3).

### 11.3 KPIs cruzados ERP+CRM de alto impacto
| Área | KPIs | Valor integrado |
| --- | --- | --- |
| Rentabilidad por cliente | LTV, margen neto por cuenta | Costo de adquisición y soporte (CRM) + COGS y facturación real (ERP) |
| Cartera / O2C | DSO, *aging* de cartera | Términos de crédito aprobados en ventas ↔ pagos reales en tesorería |
| Cadena de suministro | Rotación de stock, previsión de demanda | Oportunidades en fase avanzada del CRM → proyección de compras e inventario del ERP |

### 11.4 IA generativa en BI
Automatiza la redacción de informes, resume desviaciones de métricas y **responde preguntas de negocio en lenguaje natural** sin escribir SQL.

**Relevancia para eprAI:** es exactamente la "pila mínima" de §8.3 (3 paneles): **DSO + aging de cartera** (cartera de sublimación a crédito), **rentabilidad por línea** (PLA vs PETG vs tazas vs polímero: margen neto por cuenta), y **stock crítico de filamento/resina** (previsión de demanda desde las oportunidades del CRM). El DW aísla la carga analítica del ERP en producción y los KPIs cruzados (LTV del cliente recurrente de sublimación) son la métrica que la fidelización de §10 alimenta. La IA generativa encaja con la era agéntica: el taller pregunta *"¿con qué cliente me queda más cartera?"* en natural; el análisis, nunca la decisión final (HITL, §6.3).

### 11.5 Implementación en eprAI (`PanelBi.tsx`)
La página `src/modules/home/pages/PanelBi.tsx` implementa las 3 capas de análisis sobre datos reales del sistema:

- **Descriptivo (KPI cards):** tesorería con ingresos/egresos del mes actual y anterior (comparativo %), total de caja del período, top 3 deudores y saldo por cobrar.
- **Diagnóstico (gráficos):** barras mensuales de ingresos vs egresos con drill-down a las últimas transacciones; listado de deudores ordenado por saldo.
- **Predictivo (proyección):** regresión lineal por mínimos cuadrados sobre la serie de flujo de caja de los últimos 6 meses, proyectando 3 meses adelante (`linearForecast`). Devuelve `null` si la serie tiene < 3 puntos o denominador degenerado.

**Reglas de integridad (correcciones aplicadas):**
1. **Solo caja liquidada:** se filtran los movimientos por estado — solo `COMPLETED` cuenta para tesorería; `PENDING` y `CANCELLED` se excluyen (mismo criterio que `TreasuryDashboard.tsx`). Sin esto, pedidos pendientes o cancelados contaminaban los totales de caja.
2. **Deudores sin proveedores:** el "top 3 deudores" excluye cuentas con `is_supplier`; solo clientes con saldo > 0. Sin esto, proveedores con saldo a favor aparecían como deudores.
3. **Guard de carrera entre empresas:** tras el `await` de Supabase, se verifica que `activeCompanyId` no haya cambiado antes de escribir en el store (mismo patrón en `useCrmStore.fetchBalances`). Sin esto, un cambio rápido de empresa podía dejar datos de la empresa anterior en pantalla.

Verificado con `npx tsc --noEmit` (sin errores). El criterio `COMPLETED`/`PENDING`/`CANCELLED` es la convención canónica del módulo de tesorería del taller.

---

## 12. WMS: control de almacén en tiempo real (detalle)

Detalle de la familia 4 de §8. El **WMS** controla las operaciones físicas del almacén. Diferencia clave: el **ERP** gestiona el inventario desde la perspectiva financiera/contable; el **WMS** administra la **ubicación física exacta**, las rutas de movimiento y la **ejecución operativa en tiempo real**.

### 12.1 Funciones principales

- **Trazabilidad por ubicaciones (bin tracking y slotting)**: inventario a nivel de pasillo, estante y contenedor (*bin*); asigna ubicaciones según rotación, volumen o condiciones de almacenamiento.
- **Picking & packing**: listas de recolección priorizadas por oleadas (*wave picking*), lotes o zonas para reducir desplazamientos internos.
- **PGI (Post Goods Issue)**: confirmación de la salida física de los bienes; notifica de inmediato al ERP para **reducir inventarios contables**, registrar el **COGS** y habilitar la **factura** del O2C (§2, §4).
- **Cycle counts**: auditorías continuas e intradías por ubicaciones o categorías, sin paralizar la planta para cierres masivos.
- **Putaway**: reglas automáticas que guían dónde almacenar la mercancía recién recibida según capacidad disponible.

### 12.2 Periféricos y tecnologías asociadas

Terminales **RF** con lectores de **código de barras/RFID** (guían al operario paso a paso y validan cada escaneo), **voice picking / pick-to-light**, integración **TMS** (etiquetas de envío, guías, rastreo de entregas) y robótica **AGV/AMR** para traslado de pallets o cajas.

### 12.3 Dos modalidades de implementación

1. **Módulos WMS integrados en suites ERP**: NetSuite WMS (bins, cycle counts y pick/pack/ship atados a las finanzas), SAP EWM (alta complejidad logística) y Dynamics 365 WMS.
2. **WMS Best-of-Breed especializados**: Manhattan, Blue Yonder (JDA) e Infor — centros de distribución masivos con automatización intensiva.

### 12.4 Flujo en el O2C

El ERP emite la **outbound delivery** (nace de la Sales Order) → el WMS ejecuta picking/empaque/despacho → el WMS retroalimenta al ERP → **factura formal + cuenta por cobrar**. El PGI es el hand-off físico-contable de la etapa 4 del O2C.

**Relevancia para eprAI y el taller:** no hay centro de distribución; hay una **nave pequeña de materiales**, y los conceptos aplican a escala: **bins = estantes** (filamentos PLA/PETG/resina por color, tazas cerámicas y polímero por tamaño); **slotting = lo de alta rotación cerca de la bancada** (PLA y tazas de uso diario vs. polímero menos frecuente); **picking = armado del pedido** (materiales + piezas semiterminadas para sublimar); **PGI = despacho o entrega del pedido**, que dispara la baja de inventario y el COGS (tinta, papel y energía ya cargados en el precio); **cycle count = conteo físico semanal de filamento** para no quedarse a mitad de una impresión de un pedido grande. Sin RF ni AGV: el "periférico" es una **etiqueta QR/código de barras por bobina y tazo** y la app del ERP como terminal. Conecta con el stock crítico de filamento/resina (§11) y el COGS de la etapa 4 del O2C de 3D (§7).

---

## 13. Pagos, Fiscal y EDI: validación normativa y recaudación (detalle)

Detalle de la familia 5 de §8. **Pasarelas de Pago + Motores Fiscales (Tax Engines) + EDI** = el núcleo de validación normativa, facturación y recaudación financiera del ERP/CRM; cierran el ciclo O2C (§2) en su etapa de recaudación.

### 13.1 Pasarelas de pago y cobranza

Stripe / Authorize.Net + procesadores **ACH y Wire**: automatizan el ingreso de liquidez conectando el front-office con la contabilidad del ERP.

- **Medios y fricción**: tarjetas, transferencias ACH, **enlaces de pago embebidos** en la factura electrónica.
- **Cash application**: la pasarela emite *Payment Notification* → el ERP registra el comprobante en `AR_CASH_RECEIPTS_ALL` (Receipt_ID + Amount_Paid + Remittance_Ref) y lo cruza con la factura abierta → **conciliación automática** que elimina el *unapplied cash*.
- **Reconocimiento de ingresos ASC 606 / NIIF 15**: suscripciones, recurrentes y consumo → el motor convierte términos de contrato en asientos normativos sin hojas de cálculo.

### 13.2 Motores de cumplimiento fiscal (Avalara, Vertex, auditoría SOX)

- **Cálculo dinámico en tiempo real**: durante la orden/factura, evalúa jurisdicción del comprador, origen de despacho, categoría del producto y certificados de exención → inyecta `Tax_Amount` en `RA_CUSTOMER_TRX_LINES_ALL` antes del total.
- **Factura electrónica obligatoria**: la transacción se convierte en XML/JSON normativo, se **firma digitalmente** y se transmite a autoridades/proveedores autorizados para **timbrado y validación previa** a la entrega al cliente.

### 13.3 EDI (intercambio máquina a máquina con trading partners)

| Documento | Función |
| --- | --- |
| **850** | Purchase Order → módulo de ventas del proveedor |
| **855** | Confirmación de pedido (PO Acknowledgment) |
| **856 (ASN)** | Aviso de despacho: lotes y empaque antes de la llegada física |
| **810** | Factura comercial → cuentas por pagar del cliente |

El reingreso manual es la principal causa de discrepancias O2C; el EDI validado en middleware (familia 1, §9) estandariza origen/destino y evita **short-pays** y notas de crédito no planificadas.

### 13.4 Flujo integrado

`[Cliente/B2B] --(850/E-commerce)--> [ERP: orden] → [Cálculo fiscal (Tax_Amount)] → [Facturación] --(810)--> cliente ; [Cobro pasarela/ACH] + remesa → [AR_CASH_RECEIPTS_ALL] = conciliación automática.`

**Relevancia para eprAI y el taller:** la **facturación electrónica obligatoria** es el caso exacto de Argentina: la orden del ERP se transforma en factura normativa, se firma y se timbra ante **ARCA** antes de entregarla (ver §6.4 y §7 fiscal BD/PT). La **cash application automática** mata el "efectivo no aplicado": el pago de la transferencia bancaria llega, y el ERP la cruza solo con la factura abierta por la remesa (elimina el paso manual de identificar "¿de qué cliente era esto?"). El **enlace de pago embebido** en la factura = el cliente paga con un clic desde el PDF. **EDI** hoy no aplica (no hay trading partners B2B industriales), pero la estructura 850/810 anticipa el día en que el taller venda a una cadena o cadena de sublimadores. Reconocimiento de ingresos **ASC 606** aplica si aparece facturación por consumo o suscripción (ej. planes de impresión mensual para clientes recurrentes de sublimación).

---

## 14. DAP: Plataforma de Adopción Digital (detalle)

Detalle de la familia 7 de §8. Una **DAP** es una capa intuitiva superpuesta a cualquier aplicación empresarial (ERP, CRM, web) que da guías interactivas en pantalla e instrucciones contextuales en tiempo real (*in-app guidance*): el empleado aprende **dentro del propio sistema**, mientras trabaja.

### 14.1 Los 3 pilares de una DAP

1. **In-app guidance**: recorridos paso a paso, ventanas emergentes y ayudas contextuales según la pantalla/campo en el que se está.
2. **Simuladores de software**: escenarios de práctica inmersivos para ejercitar flujos **sin tocar los datos reales** del ERP.
3. **Analítica de uso (usage analytics)**: rastrea cómo interactúan los usuarios, detecta dónde cometen errores, se detienen o abandonan → mide la **adopción real** (hasta 87% de tasa).

### 14.2 Componentes típicos (ej. Knowmore)

- **Guía directa (K-NOW)**: superpuesta a la app, asistencia contextual bajo demanda.
- **Estudio/simulación (K-STUDIO)**: donde se diseñan las simulaciones y guías personalizadas.
- **Analítica/diagnóstico (K-VALUE)**: métricas de uso, cuellos de botella, efectividad de la capacitación por departamento.

### 14.3 Aportes específicos a un ERP

1. **Go-live training**: el personal opera el ERP desde el **día uno**, reduciendo la parálisis operativa post-despliegue.
2. **Migraciones complejas**: guía la adaptación a nuevas pantallas (ej. SAP S/4HANA + Fiori).
3. **Reducción de errores e higiene de datos**: guía campo a campo al cargar proveedores, órdenes de compra y facturas → previene fallos de transcripción en el back-office.
4. **Change management**: reduce la resistencia a abandonar sistemas heredados y planillas, acelerando la destreza digital.

**Relevancia para eprAI y el taller:** eprAI **no adopta un DAP comercial** (Knowmore, etc.) — la capa de onboarding la puede construir nativa: tooltips contextuales, un "tour" de pantalla por módulo y un **modo simulador** (conmutar a datos de prueba para practicar sin tocar `pedidos.md` ni el stock real). Lo que sí importa del concepto: **medir la fricción** — si un operario se queda atascado en el alta de un cliente o en la emisión de la factura, eso es un defecto de UX del ERP que hay que corregir en el propio eprAI, no parchear con una capa externa. Y el **go-live sin parálisis** es el objetivo exacto del despliegue: el taller opera el ERP desde el día uno porque las guías contextuales viven dentro de la app (ver §5 gobernanza y §6 capa ejecutiva). El **usage analytics** (dónde se detiene un usuario) es el mismo instrumento que la capa de IA agéntica usa para detectar y ofrecer ayuda proactiva ([[ai-agentic-erp-crm-integration]]).

---

## 15. Marketing y RRHH: automatización comercial y de talento (detalle)

Detalle de la familia 8 de §8. Dos bloques de herramientas especializadas que el ERP + CRM no cubre con el mismo nivel de profundidad y que se integran por sus datos:

- **Automatización de marketing** (Mailchimp, Klaviyo, ActiveCampaign): entregabilidad, personalización en tiempo real y segmentación por comportamiento de compra, por encima de la gestión comercial básica que ya trae el CRM.
- **Gestión de RRHH / nómina (HCM)** (Workday, ADP, BambooHR): complejidad fiscal multi-país, beneficios y talento, por encima del control de personal y nómina básica de los módulos nativos del ERP.

**Flujos de datos del marketing:**

- **Sincronización por comportamiento de compra**: la plataforma recibe transacciones de la tienda online y del ERP (productos, monto, frecuencia) y dispara secuencias automáticas de *cross-selling*, reposición y reactivación.
- **Recuperación de carritos abandonados**: ante un evento de navegación no finalizado, envía mensajes personalizados con incentivo para completar la venta.
- **Lead scoring de retorno**: las interacciones de las campañas (aperturas, clics, descargas) vuelven a la ficha del cliente del CRM y se convierten en *lead score* para priorizar el contacto comercial.

**Flujos de datos del RRHH al ERP financiero:**

- **Asientos contables de nómina en el General Ledger (GL)**: al cerrar cada ciclo de pago, el software de nómina genera el asiento automático de salarios, deducciones e impuestos patronales.
- **Cuentas por Pagar (AP)**: obligaciones hacia entidades tributarias, seguridad social, pensiones y proveedores de beneficios.
- **Distribución por centros de costo / proyectos**: imputa horas y salarios a la contabilidad analítica, asignando el costo laboral exacto a cada línea de producción.
- **Maestro de empleados (Employee Master Data)**: la plataforma es la fuente de personal; altas y bajas propagan al ERP los ajustes de aprobaciones, límites de gasto y roles de seguridad.

**Arquitectura y gobernanza**: marketing se conecta por **API en tiempo real / webhooks** (puntos de contacto: CRM, e-commerce, catálogo y ventas del ERP) con cumplimiento de protección de datos y consentimientos (opt-in/out). RRHH viaja por **lotes programados o middleware (iPaaS, §9)** (puntos: GL, AP y centros de costo del ERP) y restringe los salarios individuales: al ERP solo llegan datos contables agregados.

**Relevancia para eprAI y el taller:**

- **Marketing**: el encaje natural es la **fidelización y recurrencia** de §10 — un cliente de sublimación que compró hace 60 días recibe una campaña automatizada ("¿taza para el nuevo aniversario?"), alimentada con los datos de venta del CRM/POS; Klaviyo/Mailchimp consumen el *lead score* y el historial del cliente y disparan el flujo sin intervención manual. Para el CRM del taller: **segmentación por tipo de cliente** (B2B: empresas que piden tazas al por mayor con su logo vs. B2C: pedidos individuales) y flujos de recuperación de carritos abandonados (pedido iniciado y no pagado en el e-commerce, §10). El *lead score* de retorno es además la señal con que el agente comercial del CRM (§3–§4) prioriza a quién contactar.
- **RRHH / nómina**: el taller **no integra ADP ni Workday hoy** — son plataformas de empresa con plantel; con 1–5 personas la nómina se resuelve con el proveedor de sueldos local (en Argentina, la **libreta digital** o un servicio tipo Factura/Planilla local). Lo que sí aplica del concepto, a escala: la **distribución por centros de costo** — el **costo de mano de obra** como partida de costo del pedido en el ERP (horas-hombre de impresión + sublimación por pedido) — que hoy suele quedarse fuera del COGS y **distorsiona la rentabilidad por línea** (§11, KPIs cruzados); y el **maestro de empleados** simplificado, que decide quién aprueba compras y quién tiene acceso al sistema.

---

## 16. Arquitecturas de IA agéntica: qué agente elegir según el stack (detalle)

Detalle de la familia 6 de §8 (IA agéntica), complementa §3 y §4. Tres formas de implementar un agente y cuándo conviene cada una, más una matriz de diagnóstico para decidir.

### 1. Agentes nativos de proveedor (*vendor-native*)

Agentes integrados por el fabricante dentro de su propio ecosistema: **Salesforce Agentforce**, **Microsoft Copilot Studio** y el *Sales Order Agent* de Business Central, **SAP Joule**, **HubSpot Agent Hub**.

- **Cuándo conviene:** el proceso nace y termina dentro de un solo fabricante (100% Microsoft, 100% Salesforce).
- **Ventajas:** conexión nativa e inmediata en el mismo *tenant*, hereda permisos y roles de usuario sin construir middleware.
- **Límites:** su alcance se detiene cuando el flujo debe leer/escribir en un ERP o CRM de *otro* fabricante; suelen tarificar por créditos de consumo (*Copilot Credits*, *Flex Credits*).

### 2. Capa de orquestación (*iPaaS / workflow automation*)

Automatización con componentes de IA — **n8n, Make, Zapier, Microsoft Power Automate** — como puente entre sistemas (el mismo n8n On-Premises de §9).

- **Cuándo conviene:** pymes y medianas con **stack mixto de varios proveedores** (p. ej. HubSpot + Microsoft Business Central / Odoo / Sage) y reglas de proceso estandarizadas.
- **Ventajas:** conectores visuales *low-code/no-code*; **human-in-the-loop** (pausa el flujo en Slack/Teams/correo antes de autorizar una escritura en el ERP); **n8n** puede **autoalojarse On-Premises** para cumplir privacidad / GDPR.
- **Límites:** si el ERP no tiene conector nativo (SAP Business One, sistemas contables locales) se resuelve con integración manual vía API HTTP.

### 3. Agentes personalizados en código (*custom-coded*)

Desarrollo a medida (Python, TypeScript) sobre APIs de LLM (GPT, Claude, Gemini) con conectores HTTP/SOAP y marcos de orquestación agéntica como **LangGraph**.

- **Cuándo conviene:** la lógica de decisión **es** el negocio (evaluación de crédito avanzada, reglas complejas de inventario, márgenes dinámicos) o el flujo toca **3+ sistemas heterogéneos** / ERPs legados que solo exponen SOAP.
- **Ventajas:** control total sobre reglas de negocio, **idempotencia** (evita transacciones duplicadas) y *audit log* completo; independencia del bloqueo de proveedores (*vendor lock-in*).
- **Límites:** exige un equipo de ingeniería para desarrollo, pruebas, monitoreo e infraestructura.

### Matriz de diagnóstico

| Pregunta de evaluación | Si la respuesta es… | Enfoque recomendado |
|---|---|---|
| 1. ¿CRM y ERP son del mismo fabricante? | Sí (todo Microsoft o SAP) | **Agente nativo del proveedor** |
| 2. ¿Stack mixto con reglas estándar? | Sí (HubSpot + Odoo / Business Central) | **Capa de orquestación (n8n / Make)** |
| 3. ¿Reglas de negocio complejas o 3+ sistemas? | Sí | **Agente personalizado en código** |
| 4. ¿Los datos deben quedarse en servidores propios? | Sí (Privacidad / GDPR) | **n8n autoalojado o agente personalizado** |

**Relevancia para eprAI y el taller:**

- eprAI **no es un stack monolítico de un solo fabricante** — es una app propia (React + TypeScript) que orquesta módulos del taller. Por la matriz, cae en **fila 2**: stack mixto con reglas estandarizadas → **capa de orquestación** (n8n, el mismo de §9). Es el punto de apoyo donde el agente agéntica de eprAI se integra: n8n como puente *draft-first* que conecta el POS/CRM con el ERP y expone los hand-offs de O2C (§2, §7).
- **Fila 3 se activa** en el caso del taller cuando la lógica de decisión es el negocio: **precio y margen dinámico por pedido** (combina material PLA/PETG, horas de impresión, tamaño y cantidad) — ahí sí conviene un **agente personalizado en código (TypeScript, LangGraph)** con *idempotencia* y *audit log*, más que un agente nativo de un ERP que no conoces.
- **Fila 4 (GDPR/privacidad)**: los datos de clientes del taller (pedidos, sublimación de logos de terceros, contacto) **quedan en la infraestructura propia** — n8n autoalojado o agente personalizado. Eso descarta nubes SaaS que exijan migrar la base de clientes del taller.
- **Nunca elige el agente nativo** (fila 1) porque eprAI no va a correr sobre Salesforce/ADP/Workday — el encaje del §15 ya lo dejó claro: el taller opera a su escala, con su propio ERP propio + CRM.

---

## 17. Integración con Supabase: cómo conectan sistemas externos a la base de datos (detalle)

Patrones de la arquitectura de **Supabase** (PostgreSQL + Data API/PostgREST + Realtime + Edge Functions) para que un CRM, ERP, microservicio o tarea en segundo plano se conecte a la base de datos de forma segura y eficiente. Cinco vías:

1. **Conexión TCP directa (puerto 5432)** — backend, microservicios y procesos ERP/CRM con clientes PostgreSQL nativos u ORMs (Prisma, Drizzle).
   - **Supavisor** multiplexa las conexiones hacia Postgres y evita agotar `max_connections`, con dos modos:
     - *Session Mode*: para aplicaciones de servidor persistentes y ORMs de larga duración.
     - *Transaction Mode*: para funciones Serverless, microservicios efímeros y endpoints de API con consultas SQL rápidas.
2. **Clave de servidor `service_role` (bypass de RLS)** — cuando un CRM/ERP consume la Data API (PostgREST) o los SDKs desde un entorno seguro, se identifica con la clave **`service_role`** (o *secret key*), que tiene `bypassrls` (omite las políticas de Seguridad a Nivel de Fila / RLS y da acceso administrativo total). Regla dura: **solo en variables de entorno del servidor, nunca en el frontend**.
3. **Integración por eventos (Supabase → CRM/ERP)**:
   - **Webhooks por `pg_net`**: disparadores (*triggers*) en Postgres con la extensión asíncrona **pg_net**; encola peticiones HTTP/S y solo las despacha al `COMMIT`, sin bloquear el hilo de la base de datos.
   - **Realtime**: el sistema externo se suscribe por **WebSockets** al registro WAL de Postgres (`postgres_changes`) y reacciona en vivo a `INSERT` / `UPDATE` / `DELETE`.
4. **Capa intermedia con Edge Functions** — para transformar datos, validar *payloads* o custodiar *API keys* de terceros (p. ej. Stripe o servicios de terceros) entre el sistema externo y la base de datos.
5. **Foreign Data Wrappers (FDW)** — PostgreSQL consulta directamente bases de datos externas, almacenes de datos o SaaS (BigQuery, Snowflake, ClickHouse, Stripe, HubSpot) **como si fueran tablas locales**, vía SQL.

**Relevancia para eprAI y el taller:**

- eprAI ya corre sobre **Supabase** (Postgres + PostgREST + Realtime), así que estos 5 patrones **son la receta exacta** de cómo la capa agéntica (§3–§4, §16) y las integraciones (§9 iPaaS) hablan con la base de datos del taller.
- **El agente draft-first escribe con `service_role`** y **el cliente del taller lee/escribe bajo RLS** — la separación "backend administrativo vs usuario del taller" es literal el bypass de RLS: el agente propone el pedido, la capa de orquestación valida y ejecuta contra Postgres con la clave de servidor, mientras la UI del operario usa sus permisos por fila.
- **Realtime (WAL → WebSockets)** es el canal natural para las **alertas de stock crítico de filamento/resina** (§11, 3 paneles mínimos del taller) y el **tablero de producción de la nave**: el operario ve el pedido que entra en impresión sin recargar la pantalla.
- **`pg_net` webhooks al `COMMIT`** es el disparador exacto del **PGI (despacho → COGS + factura, §12/§13)**: al confirmar el asiento de despacho, se notifica al módulo fiscal sin bloquear la escritura.
- **FDW** es el puente a **Stripe** (pasarela de §13) y a los paneles BI de §11: consultar ventas de Stripe "como tabla local" para los KPIs cruzados, sin mover la base de clientes del taller.

---

## 18. La plataforma Supabase (detalle): arquitectura modular, seguridad RLS/CLS, auth SSR, extensiones y pgTAP

**Supabase** es una plataforma modular de código abierto construida directamente sobre **PostgreSQL**: sin abstracción opaca — los datos permanecen en Postgres con ACID completo y la seguridad se delega en *Grants* + **RLS** (Row-Level Security).

### 18.1 Componentes de la arquitectura

| Componente | Función |
|---|---|
| API Gateway (Envoy/Kong) | Ingreso y enrutamiento del servicio completo |
| **PostgREST** | API REST *reflectiva*: introspecciona el esquema y genera los endpoints automáticamente |
| **GoTrue** | Autenticación: emite y valida los JWT |
| **Realtime** | Escrito en Elixir/Phoenix; escucha el **WAL** de Postgres y emite eventos por WebSockets |
| **Supavisor** | Multiplexa las conexiones a Postgres (pooling) |
| Studio | UI de administración TypeScript sobre el esquema y los datos |

Cuatro principios: **aislamiento** (cada servicio independiente), **integración** (comparten el mismo Postgres), **extensibilidad** (extensiones de Postgres como plug-ins) y **portabilidad** (export por pg_dump/CSV, sin lock-in, nube o self-hosted en Docker).

### 18.2 Modelo de seguridad RLS + CLS
- Tres roles: **`anon`**, **`authenticated`** y **`service_role`** (con `bypassrls`; estrictamente privado).
- En las políticas usar `auth.uid()` / `auth.jwt()` leyendo **`app_metadata`** — nunca `user_metadata` (el cliente puede alterarlo).
- **CLS (Column-Level Security)**: restringe qué columnas se pueden editar (`revoke update ... ; grant update (col1, col2) ...`).
- **Índices B-tree obligatorios** en todas las columnas usadas en `USING` / `WITH CHECK`.
- Envolver llamadas a funciones en un `SELECT` (`(select auth.uid()) = user_id`) para que el optimizador las evalúe una vez como *initPlan* y las cachee por statement.

### 18.3 Auth SSR (@supabase/ssr, Next.js)
- Sesiones en **cookies HTTP**, no localStorage; `createBrowserClient` / `createServerClient` con `getAll`/`setAll` sobre cookies; `proxy.ts` (llamado `middleware.ts` en Next.js 15 o anterior) interviene en cada petición; flujo **PKCE**.
- Usar **`getClaims()`** (valida la firma del JWT y renueva sesiones expirables) — NUNCA `getSession()` (lee la cookie sin revalidar → falsificación de sesión).
- Fijar las cabeceras de cache devueltas (Cache-Control/Expires/Pragma) para que un CDN no cachee la respuesta `Set-Cookie` y mezcle sesiones de usuarios. Descartar `@supabase/auth-helpers-nextjs` (deprecated).

### 18.4 Supavisor: tres modos de conexión

| Modo | Uso | Limitación |
|---|---|---|
| Directo | CLI, migraciones, DDL, admin | Escalabilidad limitada |
| **Transacción** | Serverless, API, Edge Functions (recomendado) | Sin `PREPARE` continuo, sin tablas temp, sin `SET` de sesión persistente |
| Sesión | Servidores persistentes, ORMs de larga duración | Vincula la conexión física por vida del cliente |

### 18.5 Extensiones de Postgres destacadas
- **pgvector**: embeddings y RAG; operadores L2 `<->`, inner negativo `<#>`, coseno `<=>`; **HNSW** (grafo, mejor rendimiento de lectura, se crea de inmediato) vs **IVFFlat** (listas invertidas, necesita datos existentes para entrenar centroides); `halfvec` para vectores de 2000–4000 dims.
- **pg_net**: HTTP/S asíncrono encolado dentro de Postgres, despachado solo al **COMMIT** (no bloquea; a diferencia de extensiones HTTP síncronas) — es la base de los webhooks de base de datos.
- **pg_graphql**: GraphQL *reflectivo*; funciones SQL IMMUTABLE/STABLE → Query, VOLATILE → Mutation; se personaliza con directivas `@graphql` sin tocar el esquema.

### 18.6 pgTAP: tests de seguridad en CI
- CLI de Supabase: `supabase init` / `start` / `db diff` (pg-delta, ignorando objetos internos) / `db reset` (aplica migraciones + `seed.sql`).
- Tests de RLS unitarios en SQL (`supabase/tests/tabla_rls_test.sql`) ejecutados con `supabase test db`; cada test se aísla en una transacción que termina en **ROLLBACK**; se simula el contexto con `set local role authenticated;` + `set local request.jwt.claim.sub = '<uuid>';`.
- Mapeo de aserciones: falta de *Grant* o falla de `WITH CHECK` → error de Postgres **42501** → validar con `throws_ok`; denegación por filtro `USING` → la consulta devuelve **cero filas** → chequear con `is_empty` en statements con `RETURNING`.

### 18.7 Cinco pasos de cierre recomendados
1. Migrar a **@supabase/ssr** (cookies).
2. Revalidar sesiones con **`getClaims()`** en cada petición.
3. **Índices B-tree** en todas las columnas usadas por RLS.
4. **Supavisor en modo Transacción** para cargas serverless.
5. **pgTAP en CI/CD**: tests de RLS antes de cada deploy.

**Relevancia para eprAI y el taller:**

- eprAI **ya corre sobre Supabase** (§17): PostgREST es la Data API que consume la app, GoTrue la auth de operadores y clientes, y Realtime el canal de las alertas de stock crítico de filamento/resina (§11, §17).
- **pgvector** es el hogar natural del **RAG de la capa agéntica** (§3, §16): embeddings de pedidos pasados, archivos CAD de clientes y materiales de sublimación — "buscá un pedido parecido a este" sin retocar el esquema.
- **RLS/CLS** es el modelo de seguridad por fila del taller: quién ve y modifica qué cliente/pedido; con CLS se bloquean las columnas fiscales (totales de factura, precios) para que no se editen desde la UI sin pasar por el flujo draft-first con `service_role` del agente.
- **pgTAP en CI** es la versión taller del pilar 2 de gobernanza (§6.3, "escritura con validación previa"): cada cambio de esquema corre tests de RLS para que una política rota no deje a un cliente viendo el pedido de otro.
- **Portabilidad** (pg_dump, self-hosted Docker) cierra con la línea de privacidad de §16: los datos del taller pueden quedarse en infraestructura propia si el volumen lo justifica.

---

## 19. Conectar un ERP a Supabase vía Supavisor (detalle): modos, puertos y cadena de conexión

### 19.1 Selección de modo

| Modo | Cuándo | Soporta |
|---|---|---|
| **Session** | ERP tradicional: servidor persistente, ORM de larga duración (recomendado en ese caso) | `SET`, tablas temporales, `PREPARE` |
| **Transaction** | Microservicios efímeros, Serverless, endpoints de API con CRUD rápido | No: `SET`, tablas temp, `PREPARE` continuo |
| **Directo** | Solo CLI, migraciones, DDL y admin | — |

### 19.2 Cadena de conexión (Connection Pooling)
- Desde **Dashboard → Project Settings → Database → Connection Pooling**.
- **Host**: subdominio del pooler (ej. `aws-0-[region].pooler.supabase.com`).
- **Puertos**: **6543 = Transaction Mode**; **5432 = Directo/Session**.
- **Usuario**: `postgres.[PROJECT_REF]` (la referencia del proyecto permite el enrutamiento dentro de Supavisor).
- **Base de datos**: `postgres`.

```
postgres://postgres.[PROJECT_REF]:[PASSWORD]@[POOLER_HOST]:6543/postgres?pgbouncer=true
```

### 19.3 Seguridad y permisos
- El backend confiable usa el rol **admin/service**: `service_role` da **`bypassrls`** (§17) — solo en el servidor, nunca en el frontend.
- En SQL directo por el pooler, el usuario debe tener **`GRANT`s sobre el esquema**: el pooler no hereda los privilegios del usuario admin.

**Relevancia para eprAI y el taller:**

- Es la receta exacta para los **nodos Postgres de n8n** (§9, §16) y cualquier Edge Function o worker que haga consultas directas a Supabase: **Transaction Mode (6543)** para ejecución efímera, con usuario pooler con GRANTs y `service_role` reservado para las escrituras del agente draft-first.
- El taller **no corre hoy un ERP de servidor persistente** (la app es React + TypeScript sobre Supabase), así que el **Transaction Mode** es el default correcto: una conexión física por transacción y sin riesgo de agotar `max_connections` al sumar automatizaciones (alertas de stock, webhooks PGI, §17).
- El puerto **5432 (Session Mode)** queda reservado para el día en que el taller necesite un backend de larga duración (cola de impresión residente, MRP con transacciones largas que usen tablas temp y `SET`).

---

## 20. Supavisor Transaction Mode: cómo funciona y cuándo elegirlo (detalle)

### 20.1 Cómo multiplexa
Supavisor asigna una conexión física de PostgreSQL **solo durante la ejecución de la transacción SQL**; al terminar, la libera al instante al pool para que la use otra solicitud. Evita agotar el límite estricto de `max_connections` del motor en arquitecturas con alto volumen de peticiones o servicios efímeros.

### 20.2 Parámetros de conexión
- **Puerto**: **6543** (pooler, modo transacción).
- **Host**: subdominio del pooler de la instancia (`aws-0-[region].pooler.supabase.com`).
- **Usuario**: `postgres.[PROJECT_REF]` · **BD**: `postgres`.
- **URI**: `postgres://postgres.[PROJECT_REF]:[PASSWORD]@[POOLER_HOST]:6543/postgres?pgbouncer=true`

### 20.3 Restricciones técnicas (las conexiones físicas cambian entre transacciones)
1. **Sin variables de sesión (`SET`)**: no se conservan entre transacciones posteriores.
2. **Sin tablas temporales**: las creadas dentro de una transacción no persisten en consultas siguientes.
3. **Sin `PREPARE` continuo**: las prepared statements no sobreviven entre distintas transacciones.
- **Nota para ORMs y drivers**: si el cliente (Prisma, Drizzle, drivers JDBC) usa *prepared statements* o caché de consultas por defecto, **desactivar el prepared-statement caching** en el conector o incluir **`pgbouncer=true`** en la URI.

### 20.4 Transaction vs. Session: cuándo elegir
- **Transaction (6543)**: microservicios efímeros, funciones Serverless, Edge Functions o endpoints de API con consultas CRUD rápidas.
- **Session (5432)**: monolito tradicional de servidor persistente que usa intensivamente tablas temporales, variables de sesión `SET` o estado continuo por conexión.

**Relevancia para eprAI y el taller:**

- Todo el acceso directo a Supabase del taller es efímero (nodos n8n, Edge Functions, workers cortos) → **Transaction Mode 6543** es el default para todos.
- El truco concreto para el stack TypeScript de eprAI: si se introduce **Prisma/Drizzle**, configurarlo sin *prepared-statement caching* (o `pgbouncer=true` en la URI), o las primeras consultas fallarán contra el pooler.
- A escala del taller (1–5 operadores, poco volumen) funciona como red de seguridad a costo cero: previene la sorpresa de `max_connections` cuando crezca el set de automatizaciones (alertas de stock, webhooks PGI, capa agéntica — §17).

---

## 21. Integración de un ERP en Supabase: capa de red, ciclo transaccional y arquitectura de eventos (detalle)

Flujo técnico a nivel de red, transacciones y seguridad; es el complemento mecánico de §18 / §19 / §20.

### 21.1 Multiplexación de red con Supavisor
- En un Postgres tradicional, cada socket TCP entrante hace que el SO genere un **proceso hijo `postgres` dedicado** → consume memoria y agota el límite `max_connections` bajo microservicios o picos.
- **Supavisor** (pooler nativo de la nube, escrito en Elixir) actúa como **proxy inverso de nivel 7**: intercepta las conexiones TCP del ERP y las multiplexa sobre un conjunto optimizado de conexiones físicas persistentes hacia Postgres.

### 21.2 Ciclo de vida de la conexión en Modo Transacción (puerto 6543)
- **Asignación efímera**: Supavisor mantiene un pool de conexiones físicas en espera; cuando el ERP envía una consulta o abre una transacción (`BEGIN` explícito o una sentencia SQL individual), toma una conexión física libre y la asigna a esa petición.
- **Liberación inmediata**: en el momento del `COMMIT` o `ROLLBACK` (o al terminar la sentencia), desvincula la conexión física del cliente y la devuelve al instante al pool.
- **Implicaciones de protocolo** (refuerza §20.3):
  1. **Sin variables de sesión (`SET`)**: las consultas consecutivas pueden procesarse en procesos físicos distintos → `SET time_zone`, `SET search_path` se pierden entre transacciones.
  2. **Sin tablas temporales**: la vida de la tabla temp = el proceso backend; no queda accesible entre transacciones distintas.
  3. **Sin `PREPARE` continuos**: el plan de la *prepared statement* vive en la memoria del proceso individual; al cambiar de proceso físico, las declaraciones preparadas fallan. → Los ORMs deben **desactivar el caching de sentencias preparadas** o incluir **`pgbouncer=true`** en la URI.

### 21.3 Flujo de autenticación, privilegios y bypass de RLS
1. **Gateway e introspección**: la petición HTTP/REST cruza la puerta de enlace (Envoy/Kong), autenticada por **GoTrue**; **PostgREST** introspecciona el esquema relacional y convierte el HTTP en SQL nativo.
2. **Grants y RLS**: al entrar a Postgres, el motor evalúa primero los **Grants** sobre tablas/columnas y luego las políticas RLS.
3. **Bypass `service_role`**: el backend confiable autenticado con la clave de servicio lleva **`bypassrls`** → el planificador omite la evaluación de RLS y lee/escribe sin filtrar por token (solo en servidor, jamás en el frontend — §18.2, §19.3).

### 21.4 Arquitectura orientada a eventos (sin penalizar la transacción)
- **Disparadores asíncronos (pg_net)**: se encolan HTTP/HTTPS (`net.http_post` dentro de triggers PL/pgSQL) y se despachan **únicamente al `COMMIT`** — el evento no sale si la transacción falla o revierte.
- **Captura de cambios vía WAL (Realtime)**: el servidor Realtime (Elixir/Phoenix) se conecta al **WAL** de Postgres; ante un `INSERT/UPDATE/DELETE` (`postgres_changes`) decodifica el evento y lo retransmite por **WebSockets**, evitando *polling*.

**Relevancia para eprAI y el taller:**

- **El gating por `COMMIT` de pg_net es la misma lógica del draft-first fiscal** (§12/§13): el webhook PGI (despacho → COGS + factura) o la notificación a n8n se dispara solo si la transacción del pedido quedó confirmada — **cero efectos colaterales** en un intento que falla.
- **Realtime sobre el WAL** es el motor de las alertas de stock crítico de filamento/resina (§11, §17): llega empujado por el WAL, sin *polling* ni latencia.
- **La multiplexación** explica por qué las automatizaciones del taller (n8n + Edge Functions lanzando muchas consultas cortas) no agotan `max_connections` a escala 1–5 personas: el pool recicla conexiones físicas.
- El taller **no** corre un ERP monolítico con backend persistente, así que el ciclo de vida efímero de §21.2 describe su caso real, no una restricción abstracta.

---

## 22. Supabase SSR en Next.js v16: auth, cookies `getAll`/`setAll` y políticas de seguridad (detalle)

Plan de arquitectura para el front SSR + la capa RLS/CLS anti-filtración; profundiza §18.3 / §18.7.

### 22.1 Auth SSR y flujo PKCE
- Se abandona el flujo implícito de SPA; se usa **PKCE**: GoTrue emite el **Auth Code** en parámetros de búsqueda (no en el fragmento hash accesible desde el cliente); el servidor lo intercambia con `exchangeCodeForSession` por el par JWT (access corto + refresh largo) guardado en **cookies HTTP cifradas**.
- **Regla de aislamiento**: el cliente de Supabase **NUNCA** se instancia a nivel de módulo ni en globales persistentes (Node/Edge). En entornos serverless el contexto de petición se reutiliza → una instancia global filtra sesión/cookies entre usuarios concurrentes. Se crea **por cada** request handler / Server Component / Server Action / proxy.
- **Credenciales**: client + SSR usan solo `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (diseñadas para ir al navegador; el acceso lo restringe RLS). La clave **`service_role` / secret** (con `bypassrls`) está **prohibida** en el navegador y en componentes del servidor expuestos al cliente; solo en tareas administrativas aisladas sin token activo.

### 22.2 Deprecaciones y matriz de migración

| Patrón / objeto | Estado | Reemplazo |
|---|---|---|
| `@supabase/auth-helpers-nextjs` | Obsoleto / incompatible | `@supabase/ssr` (`createBrowserClient` / `createServerClient`) |
| `cookies.get()` / `set()` / `remove()` | Obsoleto | `cookies.getAll()` y `setAll()` (operación atómica sobre la colección completa) |
| Instanciación a nivel de módulo | Anti-patrón | Instanciación *scoped* por petición HTTP |
| Modificar `user_metadata` | Riesgo (el cliente lo altera) | Guardar en `app_metadata` o tabla de `public` |

### 22.3 `proxy.ts` (Next.js v16)
- El `middleware.ts` de v15 se llama ahora **`proxy.ts`** y exporta una función asíncrona `proxy` (en `src/` → `src/proxy.ts`; sin `src/` → raíz junto a `package.json`). En v15 o anterior se llamaba `middleware.ts`; mantener el nombre viejo en v16 hace que **el manejador no se ejecute en silencio** → sesiones que no se refrescan y desconexiones aleatorias.
- La función intercepta cada petición, valida/renueva el JWT y propaga las cabeceras al Server Component y a la respuesta.
- Implementación de `setAll`: (1) actualizar el request en vuelo con `request.cookies.set(name, value)`; (2) reinstantiar `supabaseResponse = NextResponse.next({ request })` y aplicar `supabaseResponse.cookies.set(...)`; (3) propagar las cabeceras devueltas por `setAll` (`Cache-Control`, `Expires`, `Pragma`) con `supabaseResponse.headers.set(...)`.
- **Regla de oro**: entre `createServerClient` y la llamada a `getClaims()` (o `getUser()`) **no debe ejecutarse NINGÚN código intermedio** (condicionales, async, queries) → es la causa principal de cierres de sesión intermitentes.
- Si se construye una respuesta personalizada, **clonar manualmente** cookies y cabeceras de `supabaseResponse` antes de devolverla (si no, la respuesta pierde la cookie de refresh y la sesión se desincroniza).
- **Matcher de exclusión**: excluir `_next/static`, `_next/image`, `favicon.ico` y medios (`.svg/.png/.jpg/.jpeg/.gif/.webp`) para no validar auth sobre recursos estáticos.

### 22.4 Elegir método de verificación: `getClaims` vs `getUser` vs `getSession`

| Método | Mecanismo | Latencia | Caso de uso |
|---|---|---|---|
| `getClaims()` | Validación local de JWT (WebCrypto / JWKS, en caché); refresca auto si vence | Nula / mínima | Proteger páginas SSR, proxy y Server Actions (**default**) |
| `getUser()` | Llamada HTTP remota a GoTrue; usuario 100% actualizado | Alta | Cambios críticos de cuenta, validación estricta |
| `getSession()` | Lectura cruda de cookie / storage; **sin validar firma** | Nula | Solo reenviar tokens crudos a APIs de terceros — **nunca** para decidir autorización |

### 22.5 RLS + CLS: directrices obligatorias de alto rendimiento
- Verificación en dos etapas: primero **Grants** (DDL/DML) → si falta, error **42501** antes de evaluar lógica; luego **RLS** como `WHERE` implícitos.
- Roles: `anon` (sin JWT), `authenticated` (JWT válido, incluidos los anónimos de Supabase Auth con `is_anonymous = true`), `service_role` (`bypassrls`, nunca al navegador).
1. **Cláusula `TO` explícita** (`TO authenticated` / `TO anon`): sin ella la política cae en `public` y carga el motor de evaluación para usuarios anónimos innecesariamente.
2. **Wrapping en `SELECT`**: `(select auth.uid()) = user_id` → el optimizador corre un *initPlan*, evalúa la función una vez por statement y la cachea (no por fila).
3. **Índices B-tree** en todas las columnas de `USING` / `WITH CHECK` (`user_id`, `tenant_id`, `owner_id`): sin ellos, *Seq Scans* que degradan al escalar.
4. **Prohibido `user_metadata` en RLS**: el cliente lo puede sobre-escribir vía API de perfil; usar **`app_metadata`** (solo editable con clave de servicio) o una tabla de roles en `public`.
5. **Anticipar recursión (error 42P17)**: dos tablas consultándose mutuamente con `EXISTS` en sus políticas → bucle infinito → `42P17: infinite recursion detected in policy for relation`.
- **CLS por `revoke`/`grant` de columnas** (ej. `revoke update on ... from authenticated; grant update (titulo, contenido, es_privado) on ... to authenticated;`): denegación a nivel de transacción. En lecturas con CLS **no usar `SELECT *`**: enumerar las columnas autorizadas.

### 22.6 Anti-filtración de sesión en CDN / caches / serverless
- **Riesgo**: si una CDN/proxy (Vercel Edge, Cloudflare, CloudFront) cachea la respuesta que trae `Set-Cookie`, otros usuarios reciben la sesión del primero → secuestro de cuenta.
- **Mitigación nativa `@supabase/ssr` v0.10.0+**: `setAll` devuelve un objeto `headers` (`Cache-Control`, `Expires`, `Pragma`) que **obligatoriamente** debe aplicarse a la respuesta del proxy. Manual: `Cache-Control: private, no-store`.
- **CloudFront** (no basta `Cache-Control` si la *Cache Policy* está mal): (1) **Minimum TTL = 0** (si > 0, ignora `no-store`); (2) inyectar `Cache-Control: no-cache="Set-Cookie"`; (3) en rutas dinámicas (`/proxy`, `/auth/*`, `/login`) asociar la política administrada `CachingDisabled` (o todos los TTL en 0).
- **Serverless / warm start**: las variables a nivel de módulo sobreviven entre peticiones → instanciar el cliente y no retener `user` en globales; solo efímero dentro de cada renderizado / Server Action.

### 22.7 Tests de seguridad con pgTAP (CI/CD)
- Scripts `.sql` en `supabase/tests/`; cada test en `begin; ... rollback;` (aislamiento: los registros ficticios se destruyen sin contaminar la BD).
- Simular contexto: `set local role authenticated;` + `set local request.jwt.claim.sub = '<uuid>';`; aserción de negación por `USING`/filtro → **cero filas** → `is_empty`; falta de *Grant* / `WITH CHECK` → **42501** → `throws_ok`.
- Ejecutar con `supabase test new` / `supabase test db` en el canal CI/CD.

**Relevancia para eprAI y el taller:**

- **eprAI hoy es React + TypeScript (no Next.js)**: este §22 es la referencia **si el stack migra a Next.js v16** (o si se usa Next.js para el panel B2B del cliente). Lo transferible hoy a cualquier React: **RLS/CLS viven en la BD, no en el código**, y **`service_role` jamás va al navegador**.
- **Per-request client + sin globales** aplica a las Edge Functions y nodos n8n del taller (§9, §17): nunca retener una sesión/usuario en memoria compartida entre peticiones.
- **`getClaims()` como default** es la regla para la app del taller (valida firma local y refresca solo si vence) — más rápido que `getUser()` y seguro, a diferencia de `getSession()`.
- **El checklist `TO` + B-tree + `app_metadata`** es el filtro que debe pasar cada política RLS que se escriba para pedidos/clientes del taller, para que un cliente no vea el pedido de otro (pilar 2 de gobernanza, §6.3).
- **`Cache-Control: private, no-store` / TTL 0 en CloudFront** importa si el taller sirve el panel tras una CDN: evita que la cookie de sesión de un operador se sirva a otro.
- **pgTAP en CI** = la prueba automatizada de que la política RLS de pedidos sigue siendo correcta en cada deploy (misma idea que §18.7, con el script `begin/rollback` + `set local role` como plantilla).

---

## Pendiente de documentar (llega con el material nuevo)

- [ ] (aquí van las próximas secciones que me pases)
