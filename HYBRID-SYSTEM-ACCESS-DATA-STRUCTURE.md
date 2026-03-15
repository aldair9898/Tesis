# 🔐 Hybrid-System User Access Data Structure

## Executive Summary

The hybrid-system maintains a sophisticated access control model with Firestore as the primary database, tracking **system access assignments, role-based permissions, and granular access levels** for users across multiple external systems (AWS, GitLab, Management, etc.).

---

## 📊 Core Data Collections

### 1. **categories** (External Systems)
Primary collection defining available systems/platforms.

**Collection Path:** `categories/{categoryId}`

**Fields:**
```
{
  id: string                    // System ID (e.g., "AWS", "cortex-xdr", "qualys")
  name: string                  // Display name (e.g., "Amazon Web Services")
  description?: string          // System description
  createdAt: ISO8601 string    // Creation timestamp
  createdBy: string            // System or admin who created it
  updatedAt?: ISO8601 string   // Last update timestamp
  updatedBy?: string           // User who updated it
  code?: string                // System code (e.g., "accessmatrix")
  baseUrl?: string             // Base URL for external system
  icon?: string                // UI icon identifier
  color?: string               // Hex color for UI (#3b82f6)
  isActive?: boolean           // System is available
  order?: number               // Display order
}
```

**Example:**
```json
{
  "id": "cortex-xdr",
  "name": "Cortex XDR",
  "description": "Extended Detection and Response platform",
  "code": "cortex-xdr",
  "isActive": true,
  "createdAt": "2024-12-07T10:00:00Z",
  "createdBy": "system",
  "baseUrl": "http://localhost:3001",
  "icon": "shield-alert",
  "color": "#3b82f6"
}
```

---

### 2. **users/{userId}/systemAccess/{systemId}** (User System Access)
Most important collection - tracks **what access each user has to each system**.

**Collection Path:** `users/{userId}/systemAccess/{systemId}`

**Fields:**
```
{
  // Identity & System
  id: string                           // System ID (e.g., "AWS")
  systemName: string                   // System name (e.g., "AWS", "GitLab")
  categoryId: string                   // Reference to categories/{categoryId}
  
  // Credentials
  password: string                     // System-specific password (bcrypt-hashed or plain)
  
  // Role & Access Information
  roleName?: string                    // Role name in this system (e.g., "DevOps Admin")
  role?: string                        // Alternative role field
  roleId?: string                      // Reference to roles/{roleId}
  roleNames?: string[]                 // Multiple roles if applicable
  accessIds?: string[]                 // Array of granular access IDs
  accessProfiles?: string[]            // Access profile IDs
  
  // Status & Permissions
  isActive: boolean                    // User has active access to system
  isLocked: boolean                    // Account is locked (failed attempts)
  requiresPasswordChange: boolean      // User must reset password on next login
  
  // Activity Tracking
  createdAt: ISO8601 string           // When access was granted
  updatedAt: ISO8601 string           // Last update
  expiresAt: ISO8601 string           // Expiration date (if temporary)
  
  // Security Metrics
  failedLoginAttempts: number          // Count of failed login attempts
  lastSuccessfulLoginTime?: ISO8601    // Last successful authentication
  lastFailedLoginTime?: ISO8601        // Last failed attempt timestamp
  
  // Metadata
  deactivatedAt?: ISO8601 string      // When access was revoked
  grantedAt?: ISO8601 string          // When access was granted
  grantedBy?: string                   // Admin who granted access
}
```

**Example:**
```json
{
  "id": "AWS",
  "systemName": "AWS",
  "categoryId": "aws",
  "password": "$2b$10$...",  // bcrypt-hashed
  "roleName": "DevOps Engineer - ReadWrite",
  "roleId": "role-aws-devops",
  "roleNames": ["DevOps Engineer", "EC2 Manager"],
  "accessIds": ["access-ec2-full", "access-s3-read"],
  "isActive": true,
  "isLocked": false,
  "requiresPasswordChange": false,
  "createdAt": "2024-11-15T14:30:00Z",
  "expiresAt": "2025-02-15T14:30:00Z",
  "failedLoginAttempts": 0,
  "lastSuccessfulLoginTime": "2025-01-22T09:15:00Z",
  "grantedAt": "2024-11-15T14:30:00Z",
  "grantedBy": "admin@company.com"
}
```

---

### 3. **roleSystemPermissions** (Role-System Permissions Matrix)
Defines what **access levels** each role has on each system (role-based permissions).

**Collection Path:** `roleSystemPermissions/{permissionId}`

**Fields:**
```
{
  id: string                      // Document ID
  roleId: string                  // Reference to roles/{roleId}
  roleName?: string               // Role name (denormalized)
  systemId: string                // Reference to categories/{systemId}
  systemName?: string             // System name (denormalized)
  accessLevel: AccessLevel        // See AccessLevel enum below
  createdAt: ISO8601 string      // When permission was created
  createdBy: string              // Who created it
  updatedAt?: ISO8601 string     // Last update
  updatedBy?: string             // Who updated it
}
```

**AccessLevel Enum:**
- `A` - Admin (full access, can modify system)
- `RW` - Read-Write (can read and modify data)
- `R` - Read-only (can view data only)
- `X` - No Access (explicit denial)

**Example:**
```json
{
  "id": "perm-123",
  "roleId": "role-aws-admin",
  "roleName": "AWS Administrator",
  "systemId": "aws",
  "systemName": "AWS",
  "accessLevel": "A",
  "createdAt": "2024-10-01T08:00:00Z",
  "createdBy": "system"
}
```

---

### 4. **accessProfiles** (Access Profile Templates)
Pre-configured access bundles that group permissions for specific roles/profiles.

**Collection Path:** `accessProfiles/{profileId}`

**Fields:**
```
{
  id: string                      // Profile ID
  systemId: string                // Reference to categories/{systemId}
  name: string                    // Profile name
  description?: string            // Profile description
  code?: string                   // Profile code (e.g., "admin", "analyst-l1")
  permissionIds: string[]         // Array of permission IDs included
  permissionsCount?: number       // Count of permissions
  isActive: boolean               // Profile is available
  isPrivileged: boolean           // Requires special approval
  isDefault: boolean              // Is default profile for system
  createdAt: ISO8601 string      // Creation timestamp
  updatedAt: ISO8601 string      // Last update
}
```

**Example:**
```json
{
  "id": "profile-cortex-analyst",
  "systemId": "cortex-xdr",
  "name": "Cortex XDR Analyst Level 1",
  "description": "Can view and update incidents",
  "code": "analyst-l1",
  "permissionIds": [
    "perm-cortex-incidents-read",
    "perm-cortex-incidents-update",
    "perm-cortex-dashboards-read"
  ],
  "permissionsCount": 3,
  "isActive": true,
  "isPrivileged": false,
  "isDefault": false,
  "createdAt": "2024-11-01T10:00:00Z",
  "updatedAt": "2024-11-01T10:00:00Z"
}
```

---

### 5. **permissions** (Granular Permissions)
Fine-grained permissions for specific actions/resources.

**Collection Path:** `permissions/{permissionId}`

**Fields:**
```
{
  id: string                      // Permission ID
  code: string                    // Unique code (e.g., "cortex-xdr.incidents.read")
  name: string                    // Display name
  description?: string            // Permission description
  systemId: string                // Reference to categories/{systemId}
  resourceId?: string             // Reference to resources/{resourceId}
  action: string                  // Action type (read, create, update, delete)
  category: string                // Category (read, write, admin)
  isActive: boolean               // Permission is available
  isPrivileged: boolean           // Marks sensitive permissions
  createdAt: ISO8601 string      // Creation timestamp
  updatedAt: ISO8601 string      // Last update
}
```

**Example:**
```json
{
  "id": "perm-cortex-incidents-read",
  "code": "cortex-xdr.incidents.read",
  "name": "Read Incidents",
  "description": "View incident list and details",
  "systemId": "cortex-xdr",
  "resourceId": "res-incidents",
  "action": "read",
  "category": "read",
  "isActive": true,
  "isPrivileged": false,
  "createdAt": "2024-11-01T10:00:00Z",
  "updatedAt": "2024-11-01T10:00:00Z"
}
```

---

### 6. **resources** (System Modules/Resources)
Subdivisions of systems that represent specific modules or feature areas.

**Collection Path:** `resources/{resourceId}`

**Fields:**
```
{
  id: string                      // Resource ID
  systemId: string                // Reference to categories/{systemId}
  code: string                    // Resource code (e.g., "incidents", "dashboards")
  name: string                    // Display name
  description?: string            // Resource description
  icon?: string                   // UI icon
  order: number                   // Display order
  createdAt: ISO8601 string      // Creation timestamp
  updatedAt: ISO8601 string      // Last update
}
```

**Example:**
```json
{
  "id": "res-incidents",
  "systemId": "cortex-xdr",
  "code": "incidents",
  "name": "Incidents",
  "description": "Security incident management",
  "icon": "alert-triangle",
  "order": 1,
  "createdAt": "2024-11-01T10:00:00Z",
  "updatedAt": "2024-11-01T10:00:00Z"
}
```

---

### 7. **roles** (User Roles)
User roles that determine default permissions and access levels.

**Collection Path:** `roles/{roleId}`

**Fields:**
```
{
  id: string                      // Role ID
  slug: string                    // URL-safe slug
  name: string                    // Display name
  description?: string            // Role description
  isTrashed: boolean             // Soft-delete flag
  isProtected: boolean           // Cannot be deleted
  isDefault: boolean             // Is default role
  createdAt: ISO8601 string      // Creation timestamp
  updatedAt: ISO8601 string      // Last update
  createdByUserId?: string       // User who created it
  permissions?: UserRolePermission[]  // Nested permission objects
}
```

---

### 8. **accesses** (Access Catalog)
Additional access management collection for categorical access definitions.

**Collection Path:** `accesses/{accessId}`

**Fields:**
```
{
  id: string                      // Access ID
  name: string                    // Access name
  description?: string            // Description
  categoryId: string              // Reference to categories/{categoryId}
  categoryName?: string           // Category name (denormalized)
  createdAt: ISO8601 string      // Creation timestamp
  createdBy: string              // Who created it
  updatedAt?: ISO8601 string     // Last update
  updatedBy?: string             // Who updated it
}
```

---

## 🔄 Data Assignment Flow

### When a user is granted access to a system:

1. **System Entry Point:**
   - User record exists in `users/{userId}`
   - User has a `roleId` assigned

2. **Access Assignment:**
   - New subdocument created: `users/{userId}/systemAccess/{systemId}`
   - Fields populated:
     - `systemName` - which system
     - `password` - temporary or permanent system password
     - `roleName` / `roleId` - user's role in that system
     - `isActive` - set to true
     - `createdAt` / `grantedAt` - timestamp
     - `grantedBy` - administrator who granted access
     - `expiresAt` - optional expiration date

3. **Permission Resolution:**
   - System checks `roleSystemPermissions` for this role + system
   - Determines user's `accessLevel` (A, RW, R, or X)
   - Optionally checks `accessProfiles` for granular permissions
   - Applies to derived from `permissions` collection

4. **Audit & Activity:**
   - Entry logged in `authLogs` collection
   - Tracking via `failedLoginAttempts`, `lastSuccessfulLoginTime`
   - Optional `syncLogs` for access synchronization events

---

## 📋 What Granular Access Information Is Available

### User Access Dashboard Can Display:

#### **Per System:**
- ✅ System name and description
- ✅ User's status (active/inactive/locked)
- ✅ Assigned role/profile
- ✅ Access level (Admin/ReadWrite/Read/No Access)
- ✅ Password expiration date
- ✅ Date access was granted
- ✅ Who granted the access (grantedBy)
- ✅ Last login timestamp
- ✅ Failed login attempts count
- ✅ Whether password change is required
- ✅ List of specific permissions/access IDs

#### **Per Role:**
- ✅ Role name and description
- ✅ Systems this role has access to
- ✅ Access level on each system
- ✅ Profile/permission IDs assigned

#### **Aggregated:**
- ✅ Total systems user has access to
- ✅ Access timeline (granted/revoked dates)
- ✅ Expiring accesses (near expiration)
- ✅ Permission count per system
- ✅ Active vs inactive accesses
- ✅ Locked accounts

---

## 🔒 Security & Status Fields

### Account Status:
- `isActive` - Overall access is active
- `isLocked` - Account locked due to failed login attempts
- `requiresPasswordChange` - User must reset password

### Activity Tracking:
- `failedLoginAttempts` - Count of authentication failures
- `lastSuccessfulLoginTime` - Last successful authentication
- `lastFailedLoginTime` - Last failed attempt
- `createdAt` / `grantedAt` - Access grant date
- `expiresAt` - Access expiration (if temporary)
- `deactivatedAt` - When access was revoked

---

## 📈 Data Structure Diagram

```
┌─── categories ─────────────────────────────────────────┐
│ System definitions (AWS, Cortex-XDR, Qualys, etc.)    │
└─────────────────────┬─────────────────────────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
    ┌────v────┐  ┌────v────┐  ┌───v────┐
    │resources│  │  access │  │permiss.│
    │         │  │Profiles │  │        │
    └─────────┘  └────┬────┘  └────────┘
                      │
                      │
        ┌─────────────v──────────────────┐
        │ users/{userId}/systemAccess/   │
        │ {systemId}                     │
        │                                │
        │ Contains: roleName, roleId,    │
        │ password, accessLevel, status  │
        │ metadata, security fields      │
        └────────────┬────────────────────┘
                     │
        ┌────────────v──────────────────┐
        │ roleSystemPermissions          │
        │ Maps role→system→accessLevel   │
        │ (A/RW/R/X)                     │
        └────────────────────────────────┘
```

---

## 🎯 Use Cases for AWS Dashboard

### 1. **User Access Overview**
```
SELECT FROM users/{userId}/systemAccess
- Show all systems user has access to
- Filter by isActive=true
- Sort by system name or expiration date
```

### 2. **Access Expiration Alerts**
```
SELECT FROM users/{userId}/systemAccess
WHERE expiresAt < NOW() + 7 days
```

### 3. **Active Session Monitor**
```
TRACK: lastSuccessfulLoginTime
CALCULATE: Days since last login
STATUS: Active/Inactive
```

### 4. **Permission Summary by System**
```
SELECT FROM roleSystemPermissions
WHERE roleId = user.roleId
DISPLAY: System name + access level (A/RW/R)
```

### 5. **Account Security Status**
```
FIELDS:
- failedLoginAttempts (show if > 0)
- isLocked (highlight if true)
- requiresPasswordChange (show if true)
- lastFailedLoginTime (when applicable)
```

### 6. **Access Change History**
```
FROM users/{userId}/systemAccess
SHOW: grantedAt, grantedBy, expiresAt, deactivatedAt
TIMELINE: Visual access grant/revoke history
```

---

## 💾 Data Volume & Reads for Dashboard

**Estimated Firestore Reads to Display Full Access Data:**

| Data Point | Collection | Reads |
|-----------|-----------|-------|
| User profile | users | 1 |
| All system accesses | users/{userId}/systemAccess | 1 query |
| Role details | roles | 1 |
| Systems metadata | categories | 1 query |
| Role-system perms | roleSystemPermissions | 1 query |
| Access profiles | accessProfiles | 1 query |
| **Total** | **~6 reads** | **Optimized** |

**Caching Strategy:**
- Systems (categories) - Cache 10 minutes
- Access profiles - Cache 5 minutes
- User's own accesses - Cache 2 minutes (more volatile)
- Role info - Cache 10 minutes

---

## 🔑 Key Takeaways

1. **Hierarchical Structure:** Category → Role → Profile → Permission
2. **Two-Level Access:** Role-level (via roleSystemPermissions) + Granular (via permissions)
3. **Comprehensive Tracking:** Every access change tracked with timestamps and audit fields
4. **Status Monitoring:** Security fields enable real-time account status visibility
5. **Flexible Assignment:** Supports both role-based templates and granular overrides
6. **Time-Bound Access:** Supports both permanent and temporary access with expiration

---

## Raw Data Example: Complete User with All Access Info

```json
{
  "user": {
    "id": "user-123",
    "email": "john.doe@company.com",
    "firstName": "John",
    "lastName": "Doe",
    "roleId": "role-soc-analyst",
    "isActive": true
  },
  "role": {
    "id": "role-soc-analyst",
    "name": "SOC Analyst",
    "slug": "soc-analyst"
  },
  "systemAccesses": [
    {
      "systemName": "AWS",
      "categoryId": "aws",
      "roleName": "DevOps Engineer - ReadWrite",
      "roleId": "role-aws-devops",
      "accessLevel": "RW",
      "isActive": true,
      "isLocked": false,
      "createdAt": "2024-11-15T14:30:00Z",
      "expiresAt": "2025-02-15T14:30:00Z",
      "lastSuccessfulLoginTime": "2025-01-22T09:15:00Z",
      "failedLoginAttempts": 0,
      "requiresPasswordChange": false,
      "grantedBy": "admin@company.com",
      "accessIds": ["ec2-full-access", "s3-read-access"]
    },
    {
      "systemName": "Cortex XDR",
      "categoryId": "cortex-xdr",
      "roleName": "Analyst Level 1",
      "roleId": "role-cortex-l1",
      "accessLevel": "R",
      "isActive": true,
      "isLocked": false,
      "createdAt": "2024-10-01T10:00:00Z",
      "expiresAt": null,
      "lastSuccessfulLoginTime": "2025-01-23T15:45:00Z",
      "failedLoginAttempts": 0,
      "requiresPasswordChange": false,
      "grantedBy": "security-admin@company.com"
    }
  ]
}
```

