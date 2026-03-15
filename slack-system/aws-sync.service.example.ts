/**
 * AWS System Sync Service
 * 
 * Ejemplo de servicio para sincronizar usuarios desde hybrid-system
 * hacia el AWS System
 * 
 * Ubicación recomendada: hybrid-system/services/aws-sync.service.ts
 */

interface AWSSyncUser {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  isActive: boolean;
  isLocked?: boolean;
}

interface SyncResult {
  success: boolean;
  message: string;
  userId?: string;
  error?: string;
  details?: any;
}

class AWSSyncService {
  private baseUrl: string;
  private token: string;

  constructor(baseUrl?: string, token?: string) {
    this.baseUrl = baseUrl || process.env.NEXT_PUBLIC_AWS_SYSTEM_URL || 'http://localhost:3000';
    this.token = token || process.env.AWS_SYSTEM_TOKEN || '';

    if (!this.token) {
      console.warn('AWS_SYSTEM_TOKEN no está configurado');
    }
  }

  /**
   * Sincroniza un usuario individual al AWS System
   */
  async syncSingleUser(user: AWSSyncUser, temporaryPassword: string): Promise<SyncResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/sync-accesses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          userId: user.userId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          roleId: user.roleId,
          systemPassword: temporaryPassword,
          isActive: user.isActive,
          isLocked: user.isLocked || false,
          requiresPasswordChange: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return {
        success: result.success,
        message: result.message,
        userId: result.userId,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Error sincronizando usuario',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Sincroniza múltiples usuarios al AWS System
   */
  async syncBulkUsers(
    users: AWSSyncUser[],
    temporaryPasswordGenerator: (email: string) => string
  ): Promise<{ results: SyncResult[]; summary: { total: number; successful: number; failed: number } }> {
    try {
      const accesses = users.map((user) => ({
        userId: user.userId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roleId: user.roleId,
        systemPassword: temporaryPasswordGenerator(user.email),
        isActive: user.isActive,
        isLocked: user.isLocked || false,
        requiresPasswordChange: true,
      }));

      const response = await fetch(`${this.baseUrl}/api/sync-accesses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          accesses,
          synchronizedAt: new Date().toISOString(),
          synchronizedBy: 'admin@empresa.com', // Reemplazar con usuario actual
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      // Convertir respuesta a formato de resultados
      const results: SyncResult[] = users.map((user, idx) => {
        if (result.results.errors.some((e: any) => e.userId === user.userId)) {
          const error = result.results.errors.find((e: any) => e.userId === user.userId);
          return {
            success: false,
            message: 'Error sincronizando usuario',
            userId: user.userId,
            error: error.error,
          };
        }
        return {
          success: true,
          message: `Usuario ${user.email} sincronizado`,
          userId: user.userId,
        };
      });

      return {
        results,
        summary: {
          total: result.results.total,
          successful: result.results.successful,
          failed: result.results.failed,
        },
      };
    } catch (error) {
      return {
        results: users.map((user) => ({
          success: false,
          message: 'Error sincronizando usuario',
          userId: user.userId,
          error: error instanceof Error ? error.message : 'Unknown error',
        })),
        summary: {
          total: users.length,
          successful: 0,
          failed: users.length,
        },
      };
    }
  }

  /**
   * Obtiene el historial de sincronización de un usuario
   */
  async getSyncHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/sync-accesses?userId=${userId}&limit=${limit}`,
        {
          headers: {
            'Authorization': `Bearer ${this.token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.logs || [];
    } catch (error) {
      console.error('Error getting sync history:', error);
      return [];
    }
  }

  /**
   * Revoca el acceso de un usuario al AWS System
   */
  async revokeAccess(userId: string): Promise<SyncResult> {
    try {
      const response = await fetch(`${this.baseUrl}/api/sync-accesses`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
        },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return {
        success: result.success,
        message: result.message,
        userId,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Error revocando acceso',
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Exportar instancia singleton
export const awsSyncService = new AWSSyncService();

// Exportar clase para casos de uso especiales
export default AWSSyncService;

/**
 * EJEMPLOS DE USO
 * 
 * 1. Sincronizar un usuario después de crearlo:
 * 
 *    const newUser = await createUser(...);
 *    const tempPassword = generateTemporaryPassword();
 *    const result = await awsSyncService.syncSingleUser(newUser, tempPassword);
 *    if (result.success) {
 *      sendEmailWithCredentials(newUser.email, tempPassword);
 *    }
 * 
 * 2. Sincronizar múltiples usuarios en batch:
 * 
 *    const users = await getActiveUsers();
 *    const result = await awsSyncService.syncBulkUsers(
 *      users,
 *      (email) => generateTemporaryPassword()
 *    );
 *    console.log(`${result.summary.successful}/${result.summary.total} usuarios sincronizados`);
 * 
 * 3. Obtener historial de sincronización:
 * 
 *    const history = await awsSyncService.getSyncHistory('user123');
 *    const lastSync = history[0];
 *    console.log(`Última sincronización: ${lastSync.timestamp}`);
 * 
 * 4. Revocar acceso cuando se desactiva un usuario:
 * 
 *    await awsSyncService.revokeAccess(userId);
 */
