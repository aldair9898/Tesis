# Importación Masiva de Puestos - Guía de Uso

> ⚠️ **NOTA**: Esta funcionalidad es temporal y está diseñada exclusivamente para la carga inicial de múltiples puestos (más de 100). No es parte de las características permanentes del sistema.

## Ubicación

La funcionalidad de importación masiva se encuentra en:
- **Ruta**: `Centro de Pruebas > Importación Masiva de Puestos`
- **Menú**: TEST → Centro de Pruebas

## Formato de Datos

El formato esperado para la importación es CSV delimitado por tuberías (|):

```
Nombre Puesto | slug_puesto | Descripción (opcional)
```

### Componentes:
1. **Nombre Puesto**: Nombre legible del puesto (requerido)
2. **slug_puesto**: Identificador único en minúsculas sin espacios (requerido)
3. **Descripción**: Descripción breve del puesto (opcional)

### Ejemplo:
```
Gerente General | manager_general | Gestión general de la empresa
Analista de Sistemas | analyst_systems | Análisis y soporte de sistemas
Contador | contador | Gestión contable
```

## Proceso de Importación

### Paso 1: Abrir el diálogo
Haga clic en el botón "Importar Masivo (Temporal)"

### Paso 2: Preparar los datos
- Copie la lista de puestos que desea crear
- Cada línea debe contener un puesto en el formato especificado
- Péguelos en el área de texto del diálogo

### Paso 3: Validar
- Haga clic en "Validar puestos"
- Se mostrará una tabla con vista previa de todos los puestos a importar
- Verifique que los datos sean correctos

### Paso 4: Importar
- Haga clic en "Importar [número] puestos"
- Una barra de progreso mostrará el avance
- El sistema creará cada puesto uno por uno

### Paso 5: Completado
- Se mostará un mensaje con los puestos creados exitosamente
- Si hubo errores, se mostará el número de fallos

## Restricciones

- **Slug único**: Cada slug debe ser único. Si intenta crear un puesto con un slug que ya existe, fallará.
- **Validación de formato**: Si una línea no tiene al menos 2 campos separados por |, será ignorada
- **Caracteres especiales**: Los slugs deben ser válidos para URLs (sin espacios, caracteres especiales)
- **Máximo por sesión**: Sin límite establecido, pero se recomienda importar en lotes de 50-100 para evitar timeouts

## Ejemplo de Archivo Completo

Vea el archivo `BULK-IMPORT-ROLES-EXAMPLE.txt` para una lista completa de aproximadamente 100+ puestos de ejemplo que puede usar o adaptar.

## Manejo de Errores

Si algún puesto falla durante la importación:
1. Se registrará el error
2. La importación continuará con los demás puestos
3. Al final, verá un resumen de éxitos y fallos
4. Revise la consola del navegador para detalles técnicos

## Eliminación de la Funcionalidad

Una vez haya cargado todos los puestos necesarios:
1. Esta funcionalidad puede ser removida del código
2. Está diseñada como temporal
3. Se recomienda eliminarla después del período de carga inicial

Para eliminar, simplemente:
- Elimine el componente `BulkRoleImportDialog` de `role-list.tsx`
- Elimine el estado `bulkImportOpen`
- Elimine el botón "Importar Masivo (Temporal)"
- Elimine el archivo `bulk-role-import-dialog.tsx`

## Ventajas

✅ Carga rápida de múltiples puestos
✅ Validación previa antes de importar
✅ Barra de progreso en tiempo real
✅ Gestión de errores con reportes
✅ Vista previa de datos antes de confirmar

## Limitaciones

⚠️ Solo para carga inicial
⚠️ No actualiza puestos existentes, solo crea nuevos
⚠️ Sin permisos asignados en importación (deben asignarse manualmente después)
⚠️ Temporal - será removida en versiones futuras

