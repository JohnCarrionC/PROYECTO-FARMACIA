# 🏥 FarmaCare - API REST & Sistema de Ventas de Farmacia (Lotes, Vencimientos y FEFO)

Sistema integral y robusto para la gestión de farmacias y boticas desarrollado con **Node.js**, **Express.js**, **Sequelize ORM** y base de datos **MySQL** (compatible con **XAMPP**). 

Incorpora control estricto de trazabilidad sanitaria por **Lotes (`Batch`)**, fechas de **Vencimiento (`expiry_date`)**, algoritmo de rotación de inventario **FEFO (*First Expired, First Out*)**, validación de **Recetas Médicas**, control de transacciones **ACID** y un **Dashboard Administrativo / POS** interactivo.

---

## 🌟 Características Principales del Sistema

1. **Algoritmo de Rotación Sanitaria FEFO (*First Expired, First Out*)**:
   * Al registrar una venta, el sistema asigna y descuenta automáticamente el inventario de los lotes más próximos a caducar, optimizando la rotación y reduciendo mermas por vencimiento.
2. **Bloqueo Sanitario de Medicamentos Vencidos**:
   * Prohibición y validación a nivel de base de datos y backend que impide la dispensación o venta de lotes caducados (`expiry_date < hoy`).
3. **Trazabilidad Farmacéutica Completa**:
   * Cada línea de la boleta de venta (`SaleDetail`) se vincula tanto al medicamento como al lote exacto (`Batch`) del cual fue extraído.
4. **Control de Fármacos bajo Receta Médica (`requiresPrescription`)**:
   * Si el carrito contiene medicamentos que requieren receta (ej. antibióticos, psicotrópicos, antihipertensivos), el sistema exige el registro del médico tratante y n° de colegiatura médica (CMP).
5. **Transacciones ACID con Bloqueos de Fila (`transaction.LOCK.UPDATE`)**:
   * Garantiza la integridad del inventario ante ventas concurrentes, previniendo condiciones de carrera.
6. **Anulación de Boletas con Reintegro de Lotes**:
   * Posibilidad de anular transacciones, devolviendo automáticamente las unidades vendidas a sus lotes de origen.
7. **Semáforo Sanitario de Vencimientos**:
   * Clasificación visual y por API de lotes en 4 estados:
     * 🟢 **Óptimo**: Vence en más de 90 días.
     * 🟡 **Advertencia**: Vence entre 31 y 90 días.
     * 🔴 **Crítico**: Vence en 30 días o menos.
     * ⛔ **Caducado**: Fecha expirada (apto para retiro o cuarentena).
8. **Autocreación de Base de Datos y Sembrado Automático**:
   * El sistema verifica y crea la base de datos `pharmacy_sales_db` e inserta medicamentos reales, lotes con distintas fechas y pacientes iniciales.
9. **Documentación Interactiva con Scalar y Colección Postman**:
   * Visualizador OpenAPI de última generación con **Scalar API Reference** en `/api-docs` y archivo JSON de **Postman** (`pharmacy_api_postman_collection.json`) listo para importar.

---

## 🗄️ Estructura del Modelo de Datos (Relaciones)

* **`Medicine` (Medicamentos / Fármacos)**: Nombre comercial, principio activo (genérico), categoría terapéutica, presentación, laboratorio fabricante, precio de venta, costo, stock mínimo de alerta y bandera de receta médica obligatoria.
* **`Batch` (Lotes)**: Relacionado (N:1) con `Medicine`. Registra número de lote, fecha de fabricación, fecha de vencimiento, stock inicial, stock actual y estado (`AVAILABLE`, `EXPIRED`, `DEPLETED`, `QUARANTINE`).
* **`Customer` (Pacientes / Clientes)**: Documento de identidad único (DNI/Cédula), nombre, teléfono, email, seguro de salud (EsSalud, Rímac, Pacífico, Sanitas, Particular) y registro de alergias.
* **`Sale` (Ventas / Boletas)**: Cabecera con número correlativo (ej. `BOL-000001`), paciente asociado, fecha, método de pago, datos de receta médica, subtotal, IGV (18%) y total.
* **`SaleDetail` (Detalle de Venta)**: Ítems dispensados con claves foráneas a `Sale`, `Medicine` y `Batch`, registrando cantidad, precio unitario y subtotal.

---

## 🚀 Requisitos Previos e Instalación

1. **Node.js** (versión 18 o superior recomendada).
2. **XAMPP** (Módulo MySQL activo).

### Pasos de Instalación:

1. **Iniciar MySQL en XAMPP**:
   * Abre el Panel de Control de XAMPP e inicia el servicio de **MySQL** (puerto configurado: `3308`).
2. **Instalar dependencias**:
   ```bash
   npm install
   ```
3. **Variables de entorno (`.env`)**:
   El proyecto incluye configuración automática en el archivo `.env`:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3308
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=pharmacy_sales_db
   NODE_ENV=development
   ```

---

## 💻 Ejecución del Proyecto

* **Modo Desarrollo** (con recarga automática):
  ```bash
  npm run dev
  ```
* **Modo Producción**:
  ```bash
  npm start
  ```

Al iniciar, el servidor creará la base de datos `pharmacy_sales_db`, sincronizará las tablas y sembrará el catálogo farmacéutico de prueba.

---

## 🖥️ Acceso al Dashboard y Documentación

### 1. Panel Web & Punto de Venta (POS)
Abre tu navegador en:
👉 [http://localhost:3000](http://localhost:3000)

* **Dashboard**: KPIs de facturación, lotes por vencer, stock crítico y últimas ventas.
* **Medicamentos**: Catálogo completo con filtros por receta médica, principio activo y stock bajo.
* **Lotes & Caducidad**: Monitoreo con semáforo de riesgo e ingreso de nuevos lotes.
* **Pacientes**: Directorio con seguros de salud y alertas de alergias.
* **Dispensar (POS)**: Punto de venta con cálculo de IGV, validación de recetas y despacho FEFO.
* **Boletas & Ventas**: Historial con emisión de boleta farmacéutica imprimible y anulación.

### 2. Documentación Interactiva con Scalar (OpenAPI 3.0)
👉 [http://localhost:3000/api-docs](http://localhost:3000/api-docs) (O el esquema JSON puro en [http://localhost:3000/openapi.json](http://localhost:3000/openapi.json))

### 3. Colección de Postman
Importa en Postman el archivo:
📁 `pharmacy_api_postman_collection.json` (incluye carpetas organizadas con todas las peticiones listas).

---

## 📡 Tabla Resumen de Endpoints Principales

| Recurso | Método | Endpoint | Descripción |
| :--- | :--- | :--- | :--- |
| **Medicamentos** | `GET` | `/api/medicines` | Lista fármacos con stock disponible vigente (filtros: `?category=`, `?genericName=`, `?requiresPrescription=`, `?lowStock=`, `?search=`) |
| | `GET` | `/api/medicines/:id` | Detalle del medicamento con desglose de sus lotes |
| | `POST` | `/api/medicines` | Registrar nuevo fármaco (soporta lote inicial) |
| | `PUT` | `/api/medicines/:id` | Actualizar datos del fármaco |
| | `DELETE` | `/api/medicines/:id` | Eliminar fármaco y sus lotes |
| | `GET` | `/api/medicines/categories` | Obtener categorías terapéuticas únicas |
| **Lotes** | `GET` | `/api/batches` | Lista todos los lotes con días restantes y semáforo |
| | `GET` | `/api/batches/expiring-soon` | Alerta sanitaria: Lotes que vencen en los próximos N días (`?days=60`) |
| | `GET` | `/api/batches/expired` | Lotes caducados para retiro |
| | `POST` | `/api/batches` | Registrar entrada de nuevo lote |
| | `PUT` | `/api/batches/:id/status` | Cambiar estado de lote (`AVAILABLE`, `QUARANTINE`, `EXPIRED`, `DEPLETED`) |
| **Pacientes** | `GET` | `/api/customers` | Directorio de pacientes (búsqueda: `?search=`) |
| | `POST` | `/api/customers` | Registrar nuevo paciente con DNI y seguro |
| | `GET` | `/api/customers/:id` | Detalle del paciente con historial de compras |
| | `PUT` | `/api/customers/:id` | Actualizar datos de paciente |
| | `DELETE` | `/api/customers/:id` | Eliminar paciente |
| **Ventas / POS** | `POST` | `/api/sales` | Registrar venta con **despacho FEFO automático**, bloqueo de caducados y verificación de receta médica |
| | `GET` | `/api/sales` | Historial de boletas emitidas con paciente y lotes |
| | `GET` | `/api/sales/:id` | Detalle completo de boleta farmacéutica |
| | `PUT` | `/api/sales/:id/cancel` | Anular boleta y **reintegrar stock a los lotes originales** |
| **Dashboard** | `GET` | `/api/dashboard/stats` | KPIs consolidado, alertas sanitarias y lotes por vencer |
