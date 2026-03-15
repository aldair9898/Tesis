// Based on docs/backend.json

export type User = {
    id: string;
    firstName: string;
    lastName: string;
    dni: string;
    puesto?: string;
    email: string;
    leader?: string;
    roleId: string; // Reference to a Role's ID
    isActive: boolean;
    systemRole?: 'SuperAdmin' | 'Administrador' | 'Auditor' | 'Lectura';
    requiresPasswordChange?: boolean;
    createdAt: string; // ISO date string
    lastSignInTime?: string; // ISO date string
    deactivatedAt?: string; // ISO date string
    isLocked?: boolean;
    failedLoginAttempts?: number;
    lastPasswordResetAt?: string; // ISO date string
    lastPasswordResetSystems?: string[];
    passwordResetApplied?: boolean;
};

export type Role = {
    id: string;
    name: string;
    description?: string;
    accessIds: string[]; // Reference to Access IDs
};

export type Access = {
    id: string;
    name: string;
    description?: string;
    categoryId: string; // Reference to a Category's ID
};

export type Category = {
    id: string;
    name: string;
    description?: string;
};

export type UserAccessException = {
    id: string;
    userId: string;
    accessId: string;
    isGranted: boolean;
    reason?: string;
};

export type AuditLog = {
    id: string;
    actorId: string; // The UID of the user who performed the action
    actorEmail: string; // The email of the user for easy display
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'DEACTIVATE' | 'REACTIVATE' | 'PASSWORD_RESET' | 'ACCOUNT_LOCKED' | 'UNLOCK';
    targetType: 'User' | 'Role' | 'Access' | 'Category' | 'SystemAccess';
    targetId: string;
    timestamp: string; // ISO date string
    details: Record<string, any>; // For storing before/after states or other context
};

// NEW ENTITY for simulated system access
export type UserSystemAccess = {
    id: string; // Corresponds to the categoryId of the system
    systemName: string;
    password?: string;
    requiresPasswordChange: boolean;
    lastChangedAt?: string; // ISO date string
};


// Helper types for components
export type UserWithRole = User & { role?: Role };
export type AccessWithCategory = Access & { category?: Category };