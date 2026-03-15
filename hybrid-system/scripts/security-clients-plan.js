/**
 * Script para generar archivos client components limpios
 * Ejecutar con: node scripts/generate-security-clients.js
 */

const fs = require('fs');
const path = require('path');

// Plantilla base compacta para cada módulo
const templates = {
  'login-attempts': {
    name: 'SecurityLoginAttemptsClient',
    props: 'initialAttempts: LoginAttempt[]',
    title: 'Intentos de Inicio de Sesión',
    searchPlaceholder: 'Buscar por email, IP o ubicación...',
    type: 'LoginAttempt',
    columns: ['Fecha y Hora', 'Email', 'Estado', 'IP', 'Ubicación', 'MFA'],
  },
  'password-resets': {
    name: 'SecurityPasswordResetsClient',
    props: 'initialResets: PasswordReset[]',
    title: 'Cambios de Contraseña',
    searchPlaceholder: 'Buscar por usuario o email...',
    type: 'PasswordReset',
    columns: ['Fecha', 'Usuario', 'Tipo', 'Estado', 'Iniciado Por'],
  },
  'devices': {
    name: 'SecurityDevicesClient',
    props: 'initialDevices: UserDevice[]',
    title: 'Dispositivos y Navegadores',
    searchPlaceholder: 'Buscar por dispositivo, navegador o usuario...',
    type: 'UserDevice',
    columns: ['Usuario', 'Dispositivo', 'Tipo', 'Sistema', 'Navegador', 'Última Vez'],
  },
  'anomalies': {
    name: 'SecurityAnomaliesClient',
    props: 'initialAnomalies: SecurityAnomaly[]',
    title: 'Detección de Anomalías',
    searchPlaceholder: 'Buscar por tipo o usuario...',
    type: 'SecurityAnomaly',
    columns: ['Detectada', 'Tipo', 'Severidad', 'Usuario', 'Estado'],
  },
  'alerts': {
    name: 'SecurityAlertsClient',
    props: 'initialAlerts: SecurityAlert[]',
    title: 'Alertas de Seguridad',
    searchPlaceholder: 'Buscar por título o categoría...',
    type: 'SecurityAlert',
    columns: ['Creada', 'Título', 'Severidad', 'Categoría', 'Estado'],
  },
  'ip-log': {
    name: 'SecurityIPLogClient',
    props: 'initialLogs: IPLog[]',
    title: 'Registro de Direcciones IP',
    searchPlaceholder: 'Buscar por IP, usuario o ubicación...',
    type: 'IPLog',
    columns: ['Fecha', 'IP', 'Usuario', 'Acción', 'Ubicación', 'Sospechosa'],
  },
  'integrity': {
    name: 'SecurityIntegrityClient',
    props: 'initialChecks: IntegrityCheck[]',
    title: 'Verificación de Integridad',
    searchPlaceholder: 'Buscar por objetivo o tipo...',
    type: 'IntegrityCheck',
    columns: ['Verificada', 'Objetivo', 'Tipo', 'Estado'],
  },
  'log': {
    name: 'SecurityLogClient',
    props: 'initialLogs: SecurityLogEntry[]',
    title: 'Registro de Seguridad Consolidado',
    searchPlaceholder: 'Buscar en logs...',
    type: 'SecurityLogEntry',
    columns: ['Fecha', 'Nivel', 'Categoría', 'Mensaje', 'Usuario'],
  },
  'overview': {
    name: 'SecurityOverviewClient',
    props: 'initialData: SecurityOverview',
    title: 'Vista General de Seguridad',
    searchPlaceholder: '',
    type: 'SecurityOverview',
    columns: [],
  }
};

console.log('✅ Script de generación listo');
console.log('📋 Archivos a generar:', Object.keys(templates).length);
console.log('');
console.log('NOTA: Este script es una plantilla. Los archivos deben crearse manualmente');
console.log('basándose en la estructura del archivo security-activity-client.tsx existente.');
