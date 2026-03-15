# Documentación Técnica - Módulo de Seguridad: Actividad

## 📂 Estructura de Archivos

```
app/
├── (protected)/
│   └── security/
│       └── activity/
│           ├── page.tsx                      # Server component
│           └── security-activity-client.tsx  # Client component
└── lib/
    └── security-utils.ts                     # Utilidades compartidas
```

## 🔧 Archivos Principales

### 1. `page.tsx` - Componente Servidor

**Propósito:** Renderización servidor-side con datos iniciales

**Responsabilidades:**
- Obtener actividades desde `getUserActivity()` action
- Renderizar estructura Metronic (Toolbar, Breadcrumb)
- Pasar datos al componente cliente

**Código:**
```typescript
export default async function SecurityActivityPage() {
  const activities = await getUserActivity(50);
  
  return (
    <>
      <Container>
        <Toolbar>
          {/* Header con título, descripción, breadcrumb */}
        </Toolbar>
      </Container>
      
      <SecurityActivityClient initialActivities={activities} />
    </>
  );
}
```

### 2. `security-activity-client.tsx` - Componente Cliente

**Propósito:** Interactividad, filtrado, búsqueda y modales

**States Principales:**
```typescript
const [activities] = useState<UserActivity[]>(initialActivities);
const [searchTerm, setSearchTerm] = useState('');
const [filterAction, setFilterAction] = useState('all');
const [exportDialogOpen, setExportDialogOpen] = useState(false);
const [viewDialogOpen, setViewDialogOpen] = useState(false);
const [selectedActivity, setSelectedActivity] = useState<UserActivity | null>(null);
```

**Hooks Utilizados:**
- `useState` - Gestión de estado local
- `useMemo` - Memoización de estadísticas
- `useToast` - Notificaciones

**Funciones Principales:**

#### `handleExport()`
Genera notificación y maneja exportación de datos
- Valida formato seleccionado
- Filtra actividades según parámetros
- Notifica resultado

#### `handleViewDetails(activity)`
Abre modal de detalles
- Establece actividad seleccionada
- Abre dialog

#### `filteredActivities`
Calculo dinámico de actividades visibles
```typescript
const filteredActivities = activities.filter(activity => {
  const matchesSearch = 
    userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ipAddress.includes(searchTerm);
  
  const matchesAction = filterAction === 'all' || 
    action.toLowerCase().includes(filterAction.toLowerCase());

  return matchesSearch && matchesAction;
});
```

### 3. `security-utils.ts` - Utilidades

**Funciones Exportadas:**

#### `formatDateTime(date: Date | string | null): string`
Formatea a tiempo relativo
```typescript
// Ejemplos:
"Ahora mismo"
"Hace 5m"
"Hace 2h"
"Hace 1d"
"24 Ene 2026"
```

#### `formatDateTimeLong(date: Date | string | null): string`
Formatea a fecha completa
```typescript
// Ejemplo: "24 Ene 2026, 16:45:30"
```

#### `translateAction(action: string): string`
Traduce acciones a español
```typescript
{
  'login_success': 'Inicio de Sesión Exitoso',
  'logout': 'Cierre de Sesión',
  'user_created': 'Usuario Creado',
  // ... más traducciones
}
```

#### `getActionIcon(action: string): string`
Retorna nombre de icono KeenIcon
```typescript
'login_success' → 'entrance-left'
'logout' → 'exit-right'
'user_created' → 'plus-circle'
// ... etc
```

#### `getActionColor(action: string): string`
Retorna clases Tailwind para colorear badges
```typescript
'login_success' → 'bg-green-100 text-green-800 border-green-200'
'logout' → 'bg-gray-100 text-gray-800 border-gray-200'
// ... etc
```

#### `parseUserAgent(userAgent: string | null): { browser: string; os: string }`
Parsea user agent string
```typescript
return { 
  browser: 'Chrome' | 'Safari' | 'Firefox' | ...,
  os: 'Windows' | 'macOS' | 'Linux' | ...
}
```

#### `isValidDate(date: any): boolean`
Valida si una fecha es válida
```typescript
isValidDate('2026-01-24') // true
isValidDate('fecha invalida') // false
isValidDate(null) // false
```

## 🎨 Componentes UI Utilizados

```typescript
// shadcn/ui components
import { Card, CardContent, CardHeader, CardTitle }
import { Container }
import { Button }
import { Input }
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue }
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle }
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow }
import { Badge }
import { Label }

// Iconos
import { KeenIcon } from '@/components/keenicons'
import { Activity, Clock, TrendingUp, AlertCircle } from 'lucide-react'
```

## 🎯 Interfaz UserActivity

```typescript
interface UserActivity {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  description: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date | string;
  metadata?: Record<string, any>;
}
```

## 📊 Estructura de Estadísticas (useMemo)

```typescript
const stats = useMemo(() => {
  const totalActivities = activities.length;
  const loginCount = activities.filter(a => 
    a.action.toLowerCase().includes('login')
  ).length;
  const uniqueUsers = new Set(
    activities.map(a => a.userId)
  ).size;
  const lastActivityTime = activities[0]?.timestamp 
    ? new Date(activities[0].timestamp) 
    : null;
  
  return { totalActivities, loginCount, uniqueUsers, lastActivityTime };
}, [activities]);
```

**Dependencias:** `[activities]`  
**Uso:** Se recalcula solo cuando `activities` cambia

## 🎨 Estructura de Estilos Tailwind

### Tarjetas de Estadísticas
```tsx
<Card className="shadow-sm border-0">
  <CardContent className="pt-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-primary">Título</p>
        <p className="text-2xl font-bold mt-2">{valor}</p>
        <p className="text-xs text-gray-500 mt-1">Descripción</p>
      </div>
      <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary">
        <Icono />
      </div>
    </div>
  </CardContent>
</Card>
```

### Tabla
```tsx
<div className="overflow-x-auto border rounded-lg border-gray-200">
  <Table>
    <TableHeader className="bg-gray-50 border-b border-gray-200">
      {/* Headers con emojis */}
    </TableHeader>
    <TableBody>
      {/* Filas con alternancia */}
    </TableBody>
  </Table>
</div>
```

### Modal de Detalles
```tsx
<div className="border-l-4 border-{color} pl-4 py-2 bg-{color}/5 rounded-r-lg">
  <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
    <Icono />
    Título de Sección
  </h3>
  {/* Contenido */}
</div>
```

## 🔄 Flujo de Datos

```
page.tsx (Server)
    ↓
    ↓ initialActivities (prop)
    ↓
SecurityActivityClient (Client)
    ↓
    ├─ Estadísticas (useMemo)
    │   └─ totalActivities, loginCount, uniqueUsers, lastActivityTime
    ├─ Búsqueda (searchTerm)
    ├─ Filtro de Acción (filterAction)
    └─ filteredActivities → Table
        └─ Modal de Detalles (onclick)
```

## 🧪 Testing Recomendado

### Tests Unitarios
```typescript
// security-utils.test.ts
describe('formatDateTime', () => {
  it('should format recent dates as relative', () => {
    const now = new Date();
    const result = formatDateTime(now);
    expect(result).toBe('Ahora mismo');
  });
});

describe('translateAction', () => {
  it('should translate login_success to Spanish', () => {
    const result = translateAction('login_success');
    expect(result).toBe('Inicio de Sesión Exitoso');
  });
});

describe('getActionIcon', () => {
  it('should return correct icon for login action', () => {
    const result = getActionIcon('login_success');
    expect(result).toBe('entrance-left');
  });
});
```

### Tests de Componentes
```typescript
// security-activity-client.test.tsx
describe('SecurityActivityClient', () => {
  it('should display statistics cards', () => {
    const { getByText } = render(
      <SecurityActivityClient initialActivities={mockActivities} />
    );
    expect(getByText('Total de Actividades')).toBeInTheDocument();
  });

  it('should filter activities by search term', () => {
    const { getByDisplayValue } = render(
      <SecurityActivityClient initialActivities={mockActivities} />
    );
    const searchInput = getByDisplayValue('');
    fireEvent.change(searchInput, { target: { value: 'juan' } });
    // Verificar que se filtra correctamente
  });
});
```

## 📈 Optimizaciones de Performance

1. **Memoización de Estadísticas**
   - `useMemo` para calcular stats una sola vez
   - Se recalcula solo si `activities` cambia

2. **Filtrado Eficiente**
   - `filteredActivities` calcula sobre array en memoria
   - No hace requests adicionales

3. **Renderizado Condicional**
   - Modal solo renderiza cuando `selectedActivity` está set
   - Dialog components lazy-loaded por UI library

4. **Truncado de Textos**
   - `maxWidth` y `truncate` para largo descriptions
   - Evita reflow del layout

## 🔐 Consideraciones de Seguridad

1. **XSS Prevention**
   - React escapa automáticamente HTML
   - Usar `DOMPurify` si es necesario renderizar HTML

2. **Datos Sensibles**
   - Emails/IPs siempre visibles (auditoría required)
   - User agent podría contener info sensible (truncado)

3. **Validación**
   - Validar `action` antes de usar en `getActionIcon()`
   - Validar `timestamp` con `isValidDate()`

## 📝 Tipos TypeScript

```typescript
type ActionType = 
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'user_created'
  | 'user_updated'
  | 'user_deleted'
  | 'role_assigned'
  | 'role_removed'
  | 'permission_granted'
  | 'permission_revoked'
  | 'access_granted'
  | 'access_denied'
  | 'data_exported'
  | 'data_imported'
  | 'profile_updated'
  | 'password_changed'
  | 'mfa_enabled'
  | 'mfa_disabled'
  | 'suspicious_activity'
  | 'account_locked'
  | 'account_unlocked';

type ExportFormat = 'csv' | 'excel' | 'pdf';
```

## 🚀 Deployment

### Requisitos
- Next.js 16.0.2+
- React 18+
- Tailwind CSS
- shadcn/ui components
- KeenIcon library

### Build
```bash
npm run build
```

### Optimizaciones
- Static export si posible
- Image optimization
- Code splitting por ruta

## 🔍 Debugging

### Logs Recomendados
```typescript
console.log('Filtered activities:', filteredActivities);
console.log('Stats:', stats);
console.log('Selected activity:', selectedActivity);
```

### Errores Comunes
- **"Cannot read property 'timestamp' of undefined"** 
  → Validar `activities` en useEffect
- **"Invalid date format"** 
  → Usar `isValidDate()` antes de `formatDateTime()`
- **Filtro no funciona** 
  → Revisar string case sensitivity

## 📚 Referencias

- [Metronic Design System](https://metronic.keenthemes.com/)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [React Hooks](https://react.dev/reference/react/hooks)
- [Next.js App Router](https://nextjs.org/docs/app)

---

**Última Actualización:** 24 de Enero 2026  
**Versión:** 1.0.0  
**Mantenedor:** Security Team
