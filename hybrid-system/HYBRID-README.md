# Hybrid System - Metronic UI + Firebase Backend

Sistema híbrido que combina:
- **UI y Estilos:** Metronic 9 Next.js con Tailwind CSS
- **Lógica de Negocio:** Firebase Authentication + Firestore de management-system

## Stack Tecnológico

- **Frontend:** Next.js 16.0.2 + React 19
- **Estilos:** Tailwind CSS 4.1.17 + Metronic CSS
- **Backend:** Firebase + Firestore
- **UI Components:** ReUI (Metronic)
- **Estado:** React Query, Context API
- **Forms:** React Hook Form + Zod

## Estructura del Proyecto

```
hybrid-system/
├── app/
│   ├── (auth)/              # Páginas de autenticación (signin, signup)
│   ├── (protected)/         # Páginas protegidas (dashboard, users, etc)
│   └── components/
│       └── layouts/
│           └── demo1/       # Layout principal con sidebar oscuro
├── components/
│   ├── common/              # Componentes compartidos
│   ├── keenicons/          # Iconos de Metronic
│   └── ui/                 # Componentes UI base (ReUI)
├── css/
│   └── demos/
│       └── demo1.css       # Estilos del sidebar y layout
├── src/
│   ├── firebase/           # Configuración y hooks de Firebase
│   └── context/            # Contextos (AuthContext, ThemeContext)
├── providers/              # Providers globales
└── hooks/                  # Custom hooks

```

## Configuración

### 1. Instalar Dependencias

```bash
cd hybrid-system
npm install
```

### 2. Configurar Firebase

Copia el archivo de ejemplo y configura tus credenciales:

```bash
cp .env.local.example .env.local
```

Edita `.env.local` con tus credenciales de Firebase:

```env
# Firebase Config
NEXT_PUBLIC_FIREBASE_API_KEY=tu_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=tu_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=tu_measurement_id

# Firebase Admin (Server-side)
FIREBASE_ADMIN_PROJECT_ID=tu_project_id
FIREBASE_ADMIN_CLIENT_EMAIL=tu_client_email
FIREBASE_ADMIN_PRIVATE_KEY="tu_private_key"
```

### 3. Iniciar Desarrollo

```bash
npm run dev
```

El proyecto estará disponible en [http://localhost:3000](http://localhost:3000)

## Características

### UI (de Metronic)
- ✅ Sidebar oscuro colapsable (280px → 80px)
- ✅ 10 demos/layouts diferentes
- ✅ Componentes UI profesionales (ReUI)
- ✅ Dark/Light mode
- ✅ Responsive design
- ✅ Animaciones suaves
- ✅ Iconos Keenthemes

### Autenticación (de management-system)
- ✅ Firebase Authentication
- ✅ Login/Signup
- ✅ Reset password
- ✅ Protected routes
- ✅ AuthContext personalizado

### Lógica de Negocio (de management-system)
- ✅ Firestore hooks (useCollection, useDoc)
- ✅ Error handling
- ✅ Non-blocking updates
- ✅ Real-time data sync

## Diferencias con management-system

| Característica | management-system | hybrid-system |
|----------------|-------------------|---------------|
| UI Framework | Shadcn UI | Metronic ReUI |
| CSS | Custom CSS | Metronic CSS |
| Sidebar | Custom | Demo1 dark sidebar |
| Next.js | 15.3.3 | 16.0.2 |
| React | 18.3.1 | 19.1.0 |
| Auth | Firebase ✓ | Firebase ✓ |
| Database | Firestore ✓ | Firestore ✓ |

## Scripts Disponibles

```bash
npm run dev          # Desarrollo
npm run build        # Build producción
npm run start        # Iniciar producción
npm run lint         # Linter
npm run format       # Prettier
npm run typecheck    # TypeScript check
```

## Migración desde management-system

Para migrar páginas desde management-system:

1. **Copiar la página:** Copia el archivo de `management-system/src/app/[page]` a `hybrid-system/app/(protected)/[page]`

2. **Actualizar imports de UI:** Reemplaza componentes Shadcn por ReUI:
   ```tsx
   // Antes (Shadcn)
   import { Button } from '@/components/ui/button'
   
   // Después (ReUI - usar estilos existentes)
   <button className="btn btn-primary">
   ```

3. **Mantener lógica Firebase:** Los hooks de Firebase funcionan igual:
   ```tsx
   import { useAuth } from '@/src/context/auth-context'
   import { useCollection } from '@/src/firebase/firestore/use-collection'
   ```

## Próximos Pasos

1. ✅ Copiar páginas de negocio (users, clients, systems)
2. ✅ Adaptar componentes UI de Shadcn a ReUI
3. ✅ Configurar Firestore rules
4. ✅ Agregar validaciones y actions
5. ✅ Testing completo

## Soporte

Para más información sobre Metronic:
- [Documentación Metronic](https://docs.keenthemes.com/metronic-nextjs)
- [ReUI Components](https://reui.io)

Para Firebase:
- [Firebase Docs](https://firebase.google.com/docs)
- [Firestore Docs](https://firebase.google.com/docs/firestore)
