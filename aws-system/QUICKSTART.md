# AWS System - Quick Start Guide

## 🚀 Inicio Rápido

### 1. Requisitos
- Node.js 18+
- npm o yarn
- Cuenta Firebase con Firestore
- Variables de entorno configuradas

### 2. Instalación

```bash
cd aws-system
npm install
```

### 3. Configurar Variables de Entorno

Crear archivo `.env.local`:

```bash
# Copiar template
cp .env.example .env.local

# Editar con tus credenciales Firebase
nano .env.local
```

**Necesitas:**
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

### 4. Ejecutar

```bash
# Desarrollo
npm run dev

# Producción
npm run build
npm start
```

Acceder en: `http://localhost:3000`

---

## 📱 Flujo de Pantallas

### 1. Login (/auth/login)
```
┌─────────────────────────────┐
│         AWS System          │
│  Access Control & Validation│
│                             │
│  📧 tu.email@empresa.com   │
│  🔒 ••••••••••••••••       │
│                             │
│     [Iniciar Sesión]        │
│                             │
│ Usa credenciales del admin  │
└─────────────────────────────┘
```

**Campos:**
- Email
- Contraseña temporal

**Validaciones:**
- Usuario existe
- Usuario activo
- Tiene acceso a AWS
- Contraseña correcta

---

### 2. Dashboard (/dashboard)
```
┌─────────────────────────────────────────┐
│ AWS System |            | [Cerrar Sesión]│
│ Access Control Panel                    │
├─────────────────────────────────────────┤
│ Nombre: Juan Pérez                      │
│ Email: juan@empresa.com                 │
│ Rol: Desarrollo TI                      │
│ Acceso: Lectura/Escritura              │
├─────────────────────────────────────────┤
│ Módulos Disponibles                     │
│                                         │
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐   │
│ │ EC2  │ │ S3   │ │ IAM  │ │ Cloud│   │
│ │ Inst │ │Buck │ │Users  │ │Watch │   │
│ └──────┘ └──────┘ └──────┘ └──────┘   │
└─────────────────────────────────────────┘
```

**Información mostrada:**
- Nombre del usuario
- Email
- Rol asignado
- Nivel de acceso
- 4 módulos disponibles

---

### 3. Módulos (/modules/*)

#### EC2 Instances
```
┌─────────────────────────────────┐
│ EC2 Instances                   │
│ ← Volver al Dashboard           │
│                                 │
│ [Iniciar] [Detener] [Config]   │
│                                 │
│ ID          | Nombre | Estado  │
│─────────────────────────────────│
│ i-1a2b3c4d  | web-p  | ✓ Run  │
│ i-5e6f7g8h  | api-p  | ✓ Run  │
│ i-9i0j1k2l  | db-p   | ⊗ Stop  │
└─────────────────────────────────┘
```

#### S3 Buckets
```
┌─────────────────────────────────┐
│ S3 Buckets                      │
│ ← Volver al Dashboard           │
│                                 │
│ [Crear] [Subir] [Permisos]     │
│                                 │
│ ┌────────────────┐ ┌──────────┐ │
│ │ app-assets     │ │ backup   │ │
│ │ 125.4 GB       │ │ 892.3 GB │ │
│ │ 4,521 objetos  │ │ 12,450 o │ │
│ └────────────────┘ └──────────┘ │
└─────────────────────────────────┘
```

#### IAM Users
```
┌─────────────────────────────────┐
│ IAM Users                       │
│ ← Volver al Dashboard           │
│                                 │
│ [Crear] [Credenciales] [Pol]   │
│                                 │
│ Usuario      | Email | Estado  │
│─────────────────────────────────│
│ admin-dev    | a@... | Active ✓│
│ dev-api      | d@... | Active ✓│
│ backup-srv   | b@... | Inactive│
└─────────────────────────────────┘
```

#### CloudWatch
```
┌─────────────────────────────────┐
│ CloudWatch Monitoring           │
│ ← Volver al Dashboard           │
│                                 │
│ CPU: 34.2% | Memory: 62.1%     │
│ Network: 2.4 MB/s | Disk: 85%  │
│                                 │
│ Alarmas                         │
│ High CPU Alert      [OK] 34.2%  │
│ Memory Alert        [OK] 62.1%  │
│ Disk Space Alert    [!!] 89.7%  │
└─────────────────────────────────┘
```

---

## 🔄 Diagrama de Integración

```
┌─────────────────────────────────────────────────────┐
│         SISTEMA PRINCIPAL (hybrid-system)            │
│                                                      │
│  ┌──────────────┐        ┌──────────────┐          │
│  │ User Manager │        │ Role Manager │          │
│  └──────────────┘        └──────────────┘          │
│          │                       │                 │
│          └───────────┬───────────┘                 │
│                      │                             │
│            ┌─────────▼──────────┐                │
│            │  AWS Sync Service  │                │
│            │  (awsSyncService)  │                │
│            └─────────┬──────────┘                │
└────────────────────────────────────────────────────┘
                        │
                        │ POST /api/sync-accesses
                        │ Bearer token
                        │
              ┌─────────▼──────────────┐
              │                        │
┌─────────────────────────────────────────────────┐
│        AWS SYSTEM (Sistema Externo)             │
│                                                │
│  ┌──────────────────────────────────────┐    │
│  │  Firestore                          │    │
│  │  ├── users/                          │    │
│  │  │   └── {userId}/                   │    │
│  │  │       ├── email, firstName, etc   │    │
│  │  │       └── systemAccess/AWS/       │    │
│  │  │           ├── password            │    │
│  │  │           └── requiresPasswordChg │    │
│  │  ├── roles/                          │    │
│  │  ├── roleSystemPermissions/         │    │
│  │  └── syncLogs/                       │    │
│  │      (auditoría de todas las ops)    │    │
│  └──────────────────────────────────────┘    │
│                                                │
│  ┌──────────────────────────────────────┐    │
│  │  Aplicación Next.js                 │    │
│  │  ├── /auth/login                    │    │
│  │  ├── /dashboard (4 módulos)         │    │
│  │  └── /api/sync-accesses (endpoints) │    │
│  └──────────────────────────────────────┘    │
└─────────────────────────────────────────────────┘
              │
              │ verifyUserAccess()
              │ GET userData, role, permissions
              │
            ┌─▼──────────────────────────┐
            │ Usuario puede acceder a    │
            │ módulos AWS según su rol   │
            │ y matriz de permisos       │
            └────────────────────────────┘
```

---

## 🔌 Integración desde hybrid-system

### Paso 1: Copiar Servicio

```bash
# Copiar desde aws-system a hybrid-system
cp aws-system/aws-sync.service.example.ts \
   hybrid-system/services/aws-sync.service.ts
```

### Paso 2: Configurar Variables

En `hybrid-system/.env.local`:

```env
NEXT_PUBLIC_AWS_SYSTEM_URL=https://aws-system.yourcompany.com
AWS_SYSTEM_TOKEN=your_secret_token_12345
```

### Paso 3: Usar en Componentes

```typescript
import { awsSyncService } from '@/services/aws-sync.service';

// Al crear usuario
const newUser = await createUser(...);
const tempPassword = generatePassword();
await awsSyncService.syncSingleUser(newUser, tempPassword);

// Al cambiar rol
const updatedUser = await updateUserRole(userId, newRoleId);
await awsSyncService.syncSingleUser(updatedUser, existingPassword);

// Al desactivar usuario
await awsSyncService.revokeAccess(userId);
```

---

## 📊 Niveles de Acceso

```
┌──────────┬──────┬────────────────────────────┐
│ Nivel    │ Cod  │ Descripción                 │
├──────────┼──────┼────────────────────────────┤
│ Super    │ SA   │ Control total del sistema   │
│ Admin    │                                   │
├──────────┼──────┼────────────────────────────┤
│ Admin    │ A    │ Gestión completa            │
├──────────┼──────┼────────────────────────────┤
│ Lect/Esc │ RW   │ Crear, modificar, eliminar │
├──────────┼──────┼────────────────────────────┤
│ Lectura  │ R    │ Solo visualización          │
├──────────┼──────┼────────────────────────────┤
│ Auditoría│ AU   │ Ver logs y reportes        │
├──────────┼──────┼────────────────────────────┤
│ Sin Acc  │ X    │ Acceso denegado             │
└──────────┴──────┴────────────────────────────┘
```

---

## 🆘 Solución de Problemas

### "Usuario no encontrado"
```bash
# Verificar en Firestore
# Colección: users
# Campo: email (lowercase)
```

### "Contraseña incorrecta"
```bash
# Verificar en Firestore
# users > {userId} > systemAccess > AWS > password
# Las contraseñas son case-sensitive
```

### "No tienes acceso a AWS"
```bash
# Verificar en Firestore
# users > {userId} > systemAccess > AWS debe existir
```

### Error en Login
```bash
# 1. Verificar variables de entorno
# 2. Verificar conectividad Firebase
# 3. Revisar logs en navegador (F12)
# 4. Revisar credenciales Firebase
```

---

## 📞 Contacto y Soporte

Para soporte técnico o preguntas:
1. Revisar archivos README.md e INTEGRATION.md
2. Revisar logs en consola del navegador
3. Contactar al equipo DevOps

---

## 📄 Documentación Completa

- 📖 **README.md** - Documentación principal
- 🔗 **INTEGRATION.md** - Guía de integración
- 📋 **CHECKLIST.md** - Lista de tareas
- 📊 **IMPLEMENTATION_SUMMARY.md** - Resumen técnico
- 🚀 **QUICKSTART.md** - Este archivo

---

**¡Sistema listo para usar!** 🎉
