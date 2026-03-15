# 🔒 Módulo de Seguridad - Actividad de Usuarios

## 📋 Descripción General

El módulo de **Actividad de Usuarios** proporciona un registro auditable y detallado de todas las acciones realizadas en el sistema. Está diseñado siguiendo los estándares de la plantilla **Metronic** para garantizar máxima legibilidad y facilitar auditorías de seguridad.

## 🎯 Propósito

- **Auditoría Completa:** Registrar todas las acciones realizadas por usuarios
- **Investigación:** Facilitar búsquedas rápidas de actividades específicas
- **Cumplimiento:** Mantener trazabilidad para requisitos regulatorios
- **Seguridad:** Detectar y investigar actividades sospechosas

## 📂 Ubicación

```
app/(protected)/security/activity/
├── page.tsx                      # Renderización servidor
└── security-activity-client.tsx  # Componente interactivo
```

## ✨ Características Principales

### 📊 Estadísticas en Tiempo Real
- **Total de Actividades:** Contador de todos los registros
- **Inicios de Sesión:** Número de logins exitosos
- **Usuarios Activos:** Cantidad de usuarios únicos
- **Última Actividad:** Cuándo fue la última actividad registrada

### 🔍 Búsqueda Avanzada
- Busca simultáneamente en: usuario, email, acción, descripción, IP
- Filtrado por tipo de acción (Login, Crear, Actualizar, Eliminar, etc.)
- Búsqueda en tiempo real sin necesidad de botón

### 📋 Tabla Optimizada
- Alternancia de colores para mejor legibilidad
- Efecto hover para interactividad
- Información estratificada (nombre + email como subtítulo)
- Truncado inteligente de textos largos

### 🔍 Detalles Completos
Modal con 5 secciones organizadas:
1. **👤 Información del Usuario** - Nombre, email, ID
2. **⚡ Información de la Actividad** - Tipo, fecha, hora
3. **📝 Descripción** - Detalles completos de la acción
4. **🌐 Información Técnica** - IP, navegador, dispositivo
5. **📊 Datos Adicionales** - Metadatos JSON (si existen)

### 📤 Exportación
Exporta datos a múltiples formatos:
- **CSV** - Para hojas de cálculo
- **Excel (XLSX)** - Con formateo mejorado
- **PDF** - Para informes impresos

### 🔄 Controles
- Botón de actualización para recargar datos
- Estadísticas memoizadas para máximo rendimiento
- Filtros optimizados sin recálculos innecesarios

## 🎨 Diseño Visual

### Paleta de Colores
- **Primary (#667eea)** - Acciones principales
- **Success (#10b981)** - Login/éxito
- **Info (#0ea5e9)** - Información general
- **Warning (#f59e0b)** - Alertas/técnico

### Componentes
- Tarjetas de estadísticas con iconografía
- Tabla con headers descriptivos (emojis incluidos)
- Modales organizados en secciones coloreadas
- Badges para tipos de acción

## 🚀 Funcionalidades

### Caso 1: Búsqueda de Usuario
```
1. Escribir nombre en campo de búsqueda
2. Tabla se filtra instantáneamente
3. Hacer clic en "Ver detalles"
4. Revisar información completa en modal
```

### Caso 2: Auditoría de Cambios
```
1. Filtrar por acción "Actualizar"
2. Revisar cambios realizados
3. Exportar datos a Excel
4. Generar reporte
```

### Caso 3: Investigación de Seguridad
```
1. Revisar estadísticas iniciales
2. Buscar por IP sospechosa
3. Revisar todas las actividades desde esa IP
4. Acceder a detalles técnicos completos
```

## 📊 Tipos de Acciones

| Icono | Acción | Color | Descripción |
|-------|--------|-------|-------------|
| 🚪 | Login | Verde | Inicios de sesión exitosos |
| 🚪 | Logout | Gris | Cierres de sesión |
| ➕ | Crear | Azul | Nuevos registros |
| ✏️ | Actualizar | Naranja | Modificaciones |
| 🗑️ | Eliminar | Rojo | Eliminaciones |
| 👁️ | Ver | Púrpura | Accesos a datos |

## 🔧 Utilidades

El archivo `app/lib/security-utils.ts` proporciona funciones reutilizables:

```typescript
// Formato de fecha relativo
formatDateTime('2026-01-24T16:45:30') → "Hace 3m"

// Formato de fecha completo
formatDateTimeLong('2026-01-24T16:45:30') → "24 Ene 2026, 16:45:30"

// Traducción de acciones
translateAction('login_success') → "Inicio de Sesión Exitoso"

// Icono para acción
getActionIcon('login_success') → "entrance-left"

// Color para badge
getActionColor('login_success') → "bg-green-100 text-green-800..."

// Parsear user agent
parseUserAgent(userAgent) → { browser: "Chrome", os: "Windows" }

// Validar fecha
isValidDate('2026-01-24') → true
```

## 🎓 Casos de Uso para Auditores

### Rastrear Actividad de Usuario Específico
1. Ir a Seguridad > Actividad de Usuarios
2. Buscar el nombre del usuario
3. Revisar todas sus acciones en la tabla
4. Hacer clic en "Ver detalles" para profundizar

### Auditoría de Cambios en Período Específico
1. Filtrar por acción "Actualizar"
2. Revisar qué se modificó
3. Verificar quién lo hizo y cuándo
4. Exportar a Excel para documentación

### Investigación de Incidente de Seguridad
1. Buscar por IP o usuario sospechoso
2. Revisar el historial completo
3. Identificar patrón de comportamiento
4. Exportar datos como evidencia

### Revisión de Accesos Especiales
1. Filtrar por acciones de "Ver/Consultar"
2. Revisar quién accedió a qué datos
3. Verificar autorización
4. Documentar en reporte

## 💡 Tips para Auditoría

1. **Búsqueda Rápida:** Usa la barra de búsqueda para encontrar datos específicos
2. **Filtros Combinados:** Usa búsqueda + filtro de acción juntos
3. **Detalles Completos:** Siempre revisa el modal para información técnica
4. **Exportación:** Usa Excel para análisis adicional o informes
5. **Patrones:** Busca patrones de comportamiento sospechosos

## 🔐 Información Mostrada

### Por Actividad:
- ✅ Usuario (nombre + email)
- ✅ Acción realizada (con tipo)
- ✅ Descripción de la acción
- ✅ Fecha y hora (formato legible)
- ✅ Dirección IP del cliente
- ✅ Navegador/Dispositivo usado
- ✅ Metadatos adicionales (si existen)

### Información Técnica:
- ✅ IP source
- ✅ User Agent string
- ✅ Timestamp exacto
- ✅ Session ID (si aplica)
- ✅ Device fingerprint (si aplica)

## 📈 Performance

- **Estadísticas:** Memoizadas con `useMemo` para recálculo eficiente
- **Filtrado:** En memoria, sin requests adicionales
- **Tabla:** Renderiza solo registros filtrados
- **Modal:** Lazy-loaded cuando se abre
- **Búsqueda:** En tiempo real sin debounce (datos en cliente)

## 🛠️ Instalación/Requisitos

### Dependencias
```
✅ Next.js 16.0.2+
✅ React 18+
✅ Tailwind CSS
✅ shadcn/ui
✅ KeenIcon library
✅ date-fns (para formateo de fechas)
```

### Setup
```bash
# Ya está incluido en el proyecto
# Solo navega a: /security/activity
```

## 📝 Datos Requeridos

La interfaz `UserActivity` requiere:
```typescript
{
  id: string;                    // ID único del registro
  userId: string;                // ID del usuario
  userName: string;              // Nombre del usuario
  userEmail: string;             // Email del usuario
  action: string;                // Tipo de acción (ej: login_success)
  description: string;           // Descripción de la actividad
  ipAddress: string;             // IP de origen
  userAgent: string;             // User agent del navegador
  timestamp: Date | string;      // Fecha/hora de la actividad
  metadata?: Record<string, any>; // Datos adicionales opcionales
}
```

## 🔄 Flujo de Datos

```
1. page.tsx (servidor) obtiene datos con getUserActivity()
2. Renderiza estructura Metronic (Toolbar, Breadcrumb)
3. Pasa datos al cliente: SecurityActivityClient
4. Cliente calcula estadísticas con useMemo
5. Usuario puede:
   - Buscar/filtrar en tiempo real
   - Ver detalles en modal
   - Exportar datos
```

## 📞 Soporte

### Problemas Comunes

**Tabla vacía:**
- Verificar que hay datos en la base de datos
- Revisar permisos de lectura del usuario
- Revisar filtros aplicados

**Fechas inválidas:**
- Usar formato ISO 8601: `2026-01-24T16:45:30Z`
- Sistema valida automáticamente

**Búsqueda no funciona:**
- Verificar que los datos existan en campos indexables
- Búsqueda es case-insensitive

**Modal se corta:**
- Es responsive, debería ajustarse a pantalla
- Usar scroll si contenido es muy largo

## 📚 Documentación Adicional

- [SECURITY-ACTIVITY-TECHNICAL.md](./SECURITY-ACTIVITY-TECHNICAL.md) - Documentación técnica para developers
- [SECURITY-ACTIVITY-VISUAL-GUIDE.html](./SECURITY-ACTIVITY-VISUAL-GUIDE.html) - Guía visual interactiva
- [SECURITY-ACTIVITY-MODULE-REDESIGN.md](./SECURITY-ACTIVITY-MODULE-REDESIGN.md) - Resumen de cambios

## 📊 Estadísticas del Módulo

| Métrica | Valor |
|---------|-------|
| Componentes creados | 2 |
| Utilidades creadas | 1 archivo |
| Funciones de utilidad | 8 |
| Tarjetas de estadísticas | 4 |
| Secciones en modal | 5 |
| Formatos de exportación | 3 |
| Tipos de acción soportados | 21 |

## ✅ Checklist de Auditoría

- [ ] ¿Se muestran todas las actividades requeridas?
- [ ] ¿Los timestamps son correctos?
- [ ] ¿Los usuarios están correctamente identificados?
- [ ] ¿Se pueden filtrar por acción?
- [ ] ¿Se pueden ver detalles completos?
- [ ] ¿Se puede exportar a múltiples formatos?
- [ ] ¿La búsqueda funciona en todos los campos?
- [ ] ¿Las estadísticas son precisas?
- [ ] ¿Funciona en móvil/tablet?
- [ ] ¿Hay información técnica completa disponible?

## 🎓 Tutoriales

### Tutorial 1: Búsqueda Básica
[Ver guía visual](./SECURITY-ACTIVITY-VISUAL-GUIDE.html#caso-1)

### Tutorial 2: Auditoría de Cambios
[Ver guía visual](./SECURITY-ACTIVITY-VISUAL-GUIDE.html#caso-2)

### Tutorial 3: Investigación de Seguridad
[Ver guía visual](./SECURITY-ACTIVITY-VISUAL-GUIDE.html#caso-3)

---

**Estado:** ✅ Producción  
**Versión:** 1.0.0  
**Última Actualización:** 24 de Enero 2026  
**Mantenedor:** Security Team  

**Contacto:** Para soporte o mejoras, contactar al equipo de seguridad.
