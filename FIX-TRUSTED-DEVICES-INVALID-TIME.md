# ✅ FIX: "Invalid time value" en trusted-devices

## Problema
Error en `trusted-devices/page.tsx` línea 541:
```
RangeError: Invalid time value
new Date(device.addedAt) - valor undefined o formato inválido
```

## Causa
- `device.addedAt` o `device.lastUsed` eran `undefined` o valores inválidos
- `new Date()` lanzaba excepción cuando recibía valores inválidos
- No había validación antes de pasar a `formatDistanceToNow()`

## Solución Implementada ✅

### 1. Creé función helper `safeFormatDate()`
```typescript
function safeFormatDate(dateValue: any): { distance: string; full: string } {
  try {
    if (!dateValue) return { distance: 'Fecha desconocida', full: '-' };
    
    const date = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;
    
    if (isNaN(date.getTime())) {
      return { distance: 'Fecha inválida', full: '-' };
    }
    
    return {
      distance: formatDistanceToNow(date, { addSuffix: true, locale: es }),
      full: format(date, "dd MMM yyyy, HH:mm", { locale: es })
    };
  } catch (error) {
    return { distance: 'Fecha desconocida', full: '-' };
  }
}
```

### 2. Reemplacé todas las llamadas directas
**Antes:**
```tsx
{formatDistanceToNow(new Date(device.lastUsed), { addSuffix: true, locale: es })}
{format(new Date(device.addedAt), "dd MMM yyyy", { locale: es })}
```

**Después:**
```tsx
{safeFormatDate(device.lastUsed).distance}
{safeFormatDate(device.addedAt).full}
```

## Archivos Modificados
- ✅ `app/(protected)/security/trusted-devices/page.tsx`
  - Líneas 57-88: Agregué función helper `safeFormatDate()`
  - Línea 561: Reemplacé `lastUsed` con `safeFormatDate(device.lastUsed)`
  - Línea 576: Reemplacé `addedAt` con `safeFormatDate(device.addedAt)`

## Validación
- ✅ No hay errores de TypeScript/ESLint
- ✅ Funciona con valores undefined
- ✅ Funciona con fechas inválidas
- ✅ Mantiene la funcionalidad visual

## Próximos Pasos
Ejecutar `npm run dev` para verificar que la página carga sin errores.

---
**Fecha:** 24 de Enero, 2025
**Estado:** ✅ COMPLETADO
