/**
 * Script temporal para generar datos de importación masiva de puestos
 * 
 * Este script puede ser ejecutado en la consola del navegador para generar
 * rápidamente una lista de puestos en el formato correcto para importación.
 * 
 * INSTRUCCIONES:
 * 1. Abra la consola del navegador (F12 o Ctrl+Shift+I)
 * 2. Vaya a la pestaña "Console"
 * 3. Copie y pegue este script completo
 * 4. Presione Enter
 * 5. Copie el resultado y úselo en el diálogo de importación
 */

// ============================================================================
// OPCIÓN 1: Generar puestos desde una lista predefinida
// ============================================================================

function generateRolesFromPredefined() {
  const roles = [
    { name: 'Gerente General', slug: 'manager_general', description: 'Gestión general de la empresa' },
    { name: 'Gerente de Ventas', slug: 'manager_sales', description: 'Gestión de ventas y comercialización' },
    { name: 'Gerente de Operaciones', slug: 'manager_operations', description: 'Gestión operativa y logística' },
    { name: 'Gerente de Recursos Humanos', slug: 'manager_hr', description: 'Gestión de personas y cultura' },
    { name: 'Gerente Financiero', slug: 'manager_finance', description: 'Gestión financiera y contable' },
    { name: 'Gerente de Tecnología', slug: 'manager_it', description: 'Gestión de sistemas y tecnología' },
    { name: 'Supervisor de Ventas', slug: 'supervisor_sales', description: 'Supervisión de equipo de ventas' },
    { name: 'Supervisor de Producción', slug: 'supervisor_production', description: 'Supervisión de producción' },
    { name: 'Analista de Sistemas', slug: 'analyst_systems', description: 'Análisis y diseño de sistemas' },
    { name: 'Contador', slug: 'contador', description: 'Gestión contable' },
    { name: 'Asistente Contable', slug: 'assistant_accounting', description: 'Asistencia contable' },
    { name: 'Vendedor Senior', slug: 'salesman_senior', description: 'Ventas senior' },
    { name: 'Vendedor', slug: 'salesman', description: 'Ventas general' },
    { name: 'Coordinador de Logística', slug: 'coordinator_logistics', description: 'Coordinación de logística' },
    { name: 'Coordinador de Almacén', slug: 'coordinator_warehouse', description: 'Coordinación de almacenamiento' },
    { name: 'Asistente Administrativo', slug: 'assistant_admin', description: 'Asistencia administrativa' },
    { name: 'Recepcionista', slug: 'receptionist', description: 'Recepción' },
    { name: 'Secretaria', slug: 'secretary', description: 'Secretaría' },
    { name: 'Técnico de Soporte', slug: 'technician_support', description: 'Soporte técnico' },
    { name: 'Técnico de Redes', slug: 'technician_networks', description: 'Soporte de redes' },
    { name: 'Electricista', slug: 'electrician', description: 'Mantenimiento eléctrico' },
    { name: 'Mecánico', slug: 'mechanic', description: 'Mantenimiento mecánico' },
    { name: 'Operador', slug: 'operator', description: 'Operación de equipos' },
    { name: 'Personal de Limpieza', slug: 'cleaning_staff', description: 'Limpieza e higiene' },
    { name: 'Personal de Seguridad', slug: 'security_staff', description: 'Seguridad y vigilancia' },
    { name: 'Transportista', slug: 'driver', description: 'Transporte y distribución' },
    { name: 'Auditor', slug: 'auditor', description: 'Auditoría' },
    { name: 'Director de Área', slug: 'area_director', description: 'Dirección de área' },
    { name: 'Jefe de Departamento', slug: 'department_head', description: 'Jefatura de departamento' },
    { name: 'Jefe de Equipo', slug: 'team_lead', description: 'Liderazgo de equipo' },
    { name: 'Desarrollador', slug: 'developer', description: 'Desarrollo de software' },
    { name: 'Desarrollador Senior', slug: 'senior_developer', description: 'Desarrollo senior' },
    { name: 'Diseñador Gráfico', slug: 'graphic_designer', description: 'Diseño gráfico' },
    { name: 'Especialista en Marketing', slug: 'marketing_specialist', description: 'Marketing' },
    { name: 'Analista de Datos', slug: 'data_analyst', description: 'Análisis de datos' },
    { name: 'Administrador de Sistemas', slug: 'sysadmin', description: 'Administración de sistemas' },
    { name: 'Especialista en Ciberseguridad', slug: 'cybersecurity_specialist', description: 'Ciberseguridad' },
  ];

  const csvData = roles.map(r => `${r.name} | ${r.slug} | ${r.description}`).join('\n');
  
  console.log('====== PUESTOS GENERADOS ======');
  console.log('Copie el texto de abajo y péguelo en el diálogo de importación:\n');
  console.log(csvData);
  console.log('\n====== FIN ======');
  
  // Copiar automáticamente al portapapeles
  navigator.clipboard.writeText(csvData).then(() => {
    console.log('✅ ¡Datos copiados al portapapeles automáticamente!');
  }).catch(() => {
    console.log('⚠️ No se pudo copiar automáticamente. Copie manualmente desde arriba.');
  });
  
  return csvData;
}

// ============================================================================
// OPCIÓN 2: Generar puestos con formato personalizado
// ============================================================================

function generateRolesCustom(puestos) {
  /**
   * Uso:
   * generateRolesCustom([
   *   { name: 'Mi Puesto 1', slug: 'mi_puesto_1', description: 'Descripción' },
   *   { name: 'Mi Puesto 2', slug: 'mi_puesto_2', description: 'Descripción' }
   * ])
   */
  const csvData = puestos.map(p => `${p.name} | ${p.slug} | ${p.description || ''}`).join('\n');
  
  console.log('====== PUESTOS PERSONALIZADOS ======');
  console.log('Copie el texto de abajo:\n');
  console.log(csvData);
  console.log('\n====== FIN ======');
  
  navigator.clipboard.writeText(csvData).then(() => {
    console.log('✅ ¡Datos copiados al portapapeles!');
  }).catch(() => {
    console.log('⚠️ No se pudo copiar automáticamente.');
  });
  
  return csvData;
}

// ============================================================================
// OPCIÓN 3: Generar puestos desde una lista de nombres simples
// ============================================================================

function generateRolesFromNames(names) {
  /**
   * Uso: generateRolesFromNames(['Gerente', 'Contador', 'Vendedor', 'Técnico'])
   * Genera slugs automáticamente en minúsculas
   */
  const roles = names.map(name => ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, '_').replace(/[á|é|í|ó|ú]/g, (match) => {
      const accents = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u' };
      return accents[match] || match;
    }),
    description: ''
  }));
  
  const csvData = roles.map(r => `${r.name} | ${r.slug}`).join('\n');
  
  console.log('====== PUESTOS DESDE NOMBRES ======');
  console.log('Copie el texto de abajo:\n');
  console.log(csvData);
  console.log('\n====== FIN ======');
  
  navigator.clipboard.writeText(csvData).then(() => {
    console.log('✅ ¡Datos copiados al portapapeles!');
  }).catch(() => {
    console.log('⚠️ No se pudo copiar automáticamente.');
  });
  
  return csvData;
}

// ============================================================================
// EJEMPLOS DE USO
// ============================================================================

console.log('=== GENERADOR DE PUESTOS MASIVOS ===\n');
console.log('Opciones disponibles:\n');
console.log('1. generateRolesFromPredefined() - Genera lista predefinida de 40+ puestos');
console.log('2. generateRolesCustom(array) - Genera desde lista personalizada');
console.log('3. generateRolesFromNames(array) - Genera desde solo nombres\n');
console.log('Ejemplos:\n');
console.log('  // Usar lista predefinida:');
console.log('  generateRolesFromPredefined()\n');
console.log('  // Usar lista personalizada:');
console.log('  generateRolesCustom([');
console.log('    { name: "Mi Puesto", slug: "mi_puesto", description: "Desc" }');
console.log('  ])\n');
console.log('  // Solo nombres:');
console.log('  generateRolesFromNames(["Gerente", "Contador", "Vendedor"])\n');

// Ejecutar la función predefinida automáticamente
generateRolesFromPredefined();
