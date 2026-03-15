# Power BI System - Access Control Platform

Sistema de validación y control de accesos Power BI integrado con la matriz de permisos centralizada.

## 🎯 Propósito

Este sistema permite:
- ✅ Autenticación de usuarios con credenciales temporales
- ✅ Validación de acceso basada en matriz de permisos centralizada
- ✅ Acceso a módulos Power BI: Reportes, Dashboards, Análisis
- ✅ Niveles de acceso dinámicos (SA, A, RW, R, AU, X)
- ✅ Integración con sistema de roles principal

## 🛠️ Requisitos

- Node.js 18+
- npm o yarn
- Cuenta Firebase con Firestore configurado
- Variables de entorno Firebase

## 📦 Instalación

```bash
# Instalar dependencias
npm install

# O con yarn
yarn install
```

## 🔧 Configuración

### 1. Variables de Entorno

Crear archivo `.env.local` en la raíz del proyecto:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 2. Estructura Firestore Requerida

**Colecciones necesarias:**

```
users/
├── {userId}/
│   ├── email (string)
│   ├── firstName (string)
│   ├── lastName (string)
│   ├── roleId (string)
│   ├── isActive (boolean)
│   ├── isLocked (boolean)
│   └── systemAccess/
│       └── AWS/
│           ├── password (string)
│           └── requiresPasswordChange (boolean)

roles/
├── {roleId}/
│   ├── name (string)
│   ├── description (string)
│   └── awsAccessLevel (string: SA|A|RW|R|AU|X)

roleSystemPermissions/
├── {roleId}_AWS/
│   ├── roleId (string)
│   ├── systemId (string: 'AWS')
│   └── accessLevel (string: SA|A|RW|R|AU|X)
```

## 🚀 Ejecución

### Desarrollo

```bash
npm run dev
```

Acceder en: `http://localhost:3000`

### Producción

```bash
npm run build
npm start
```

## 📄 Flujo de Autenticación

1. **Login**: Usuario ingresa email y contraseña temporal
2. **Validación**: 
   - Verificar que usuario existe en Firestore
   - Verificar usuario activo y no bloqueado
   - Validar acceso al sistema AWS
   - Validar contraseña
3. **Obtención de Datos**:
   - Cargar rol asignado
   - Determinar nivel de acceso según matriz
   - Cargar módulos disponibles
4. **Sessión**: Guardar datos usuario en localStorage
5. **Dashboard**: Mostrar información del usuario y módulos disponibles

## 🔐 Niveles de Acceso

| Nivel | Código | Permisos |
|-------|--------|----------|
| Super Admin | SA | Total control |
| Admin | A | Gestión completa |
| Lectura/Escritura | RW | Crear, modificar, eliminar |
| Lectura | R | Solo visualización |
| Auditoría | AU | Ver logs y reportes |
| Sin Acceso | X | Acceso denegado |

## 📱 Módulos Disponibles

### 1. EC2 Instances
- Crear/terminar instancias
- Monitorear estado
- Visualizar logs

### 2. S3 Buckets
- Crear/eliminar buckets
- Subir/descargar archivos
- Configurar permisos

### 3. IAM Users
- Crear/eliminar usuarios
- Asignar políticas
- Generar credenciales

### 4. CloudWatch
- Ver métricas
- Visualizar logs
- Crear alarmas

## 🔗 Integración con Sistema Principal

### Sincronización de Accesos

Para sincronizar accesos desde el sistema principal, el endpoint esperado es:

```
POST /api/sync-accesses
Content-Type: application/json

{
  "userId": "user123",
  "email": "user@empresa.com",
  "firstName": "Juan",
  "lastName": "Pérez",
  "roleId": "role_desarrollo",
  "systemPassword": "temp_password_123",
  "isActive": true
}
```

### Validación de Accesos

Desde el sistema principal, puedes validar si un usuario tiene acceso:

```typescript
import { verifyUserAccess } from '@/lib/auth';

const result = await verifyUserAccess('user@empresa.com', 'temp_password');
if (result.success) {
  console.log('Usuario válido:', result.user);
}
```

## 📊 Estructura del Proyecto

```
aws-system/
├── app/
│   ├── page.tsx                 # Home (redirige a login)
│   ├── layout.tsx               # Layout raíz
│   ├── globals.css              # Estilos globales
│   ├── auth/
│   │   └── login/
│   │       └── page.tsx         # Página de login
│   ├── dashboard/
│   │   └── page.tsx             # Dashboard principal
│   └── modules/
│       ├── layout.tsx           # Layout compartido módulos
│       ├── ec2-instances/
│       │   └── page.tsx
│       ├── s3-buckets/
│       │   └── page.tsx
│       ├── iam-users/
│       │   └── page.tsx
│       └── cloudwatch/
│           └── page.tsx
├── lib/
│   ├── firebase.ts              # Inicialización Firebase
│   └── auth.ts                  # Lógica de autenticación
├── components/                  # Componentes reutilizables
├── package.json
├── tsconfig.json
└── next.config.js
```

## 🔐 Seguridad

- ✅ Contraseñas validadas en servidor
- ✅ Sesiones almacenadas en localStorage
- ✅ Redireccionamiento automático a login sin sesión
- ✅ Validación de roles en cada módulo
- ✅ Logs de acceso y intentos fallidos

## 📝 Notas Importantes

1. **Credenciales Temporales**: Las contraseñas se almacenan como texto en Firestore solamente para demostración. En producción, usar hash y salt.

2. **Sesiones**: Actualmente usa localStorage. Considera usar cookies con httpOnly en producción.

3. **Matriz IAM**: Se consulta en tiempo real desde Firestore. Para mejor rendimiento, considera cachear.

4. **Módulos**: Actualmente todos los módulos están disponibles. Implementar filtrado por rol según necesidad.

## 🐛 Troubleshooting

### "Usuario no encontrado"
- Verificar que el usuario existe en Firestore collection `users`
- Confirmar que el email es correcto

### "No tienes acceso a AWS"
- Verificar que existe documento `systemAccess/AWS` en el usuario
- Confirmar que el usuario tiene rol asignado

### "Contraseña incorrecta"
- Verificar que la contraseña coincide con `systemAccess.AWS.password`
- Nota: Las contraseñas son **case-sensitive**

## 📧 Soporte

Para problemas de integración o consultas técnicas, contactar al equipo DevOps.

## 📜 Licencia

Propiedad de [Tu Empresa]. Todos los derechos reservados.
