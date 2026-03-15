import { User, Role, Access, Category } from '@/app/lib/definitions';

export function exportUserAccessesToCSV(user: User, role: Role | undefined, accesses: Access[], categories: Category[]): void {
  const userAccessIds = role?.accessIds || [];
  
  let csvContent = `Usuario,${user.email}\n`;
  csvContent += `Puesto,${role?.name || 'Sin rol'}\n`;
  csvContent += `Líder,${user.leader || '-'}\n`;
  csvContent += `Estado,${user.isActive ? 'Activo' : 'Inactivo'}\n\n`;
  csvContent += `Sistema,Acceso\n`;

  categories.forEach(category => {
    // Solo accesos que tiene el usuario
    const userCategoryAccesses = accesses.filter(
      a => a.categoryId === category.id && userAccessIds.includes(a.id)
    );
    userCategoryAccesses.forEach(access => {
      csvContent += `${category.name},${access.name || access.id}\n`;
    });
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, `accesos_${user.email.split('@')[0]}.csv`);
}

export function exportUserAccessesToExcel(user: User, role: Role | undefined, accesses: Access[], categories: Category[]): void {
  const userAccessIds = role?.accessIds || [];
  
  let htmlContent = `
    <table>
      <tr><td colspan="2"><b>Usuario:</b> ${user.email}</td></tr>
      <tr><td colspan="2"><b>Puesto:</b> ${role?.name || 'Sin rol'}</td></tr>
      <tr><td colspan="2"><b>Líder:</b> ${user.leader || '-'}</td></tr>
      <tr><td colspan="2"><b>Estado:</b> ${user.isActive ? 'Activo' : 'Inactivo'}</td></tr>
      <tr><td colspan="2"></td></tr>
      <tr><th>Sistema</th><th>Acceso</th></tr>
  `;

  categories.forEach(category => {
    // Solo accesos que tiene el usuario
    const userCategoryAccesses = accesses.filter(
      a => a.categoryId === category.id && userAccessIds.includes(a.id)
    );
    userCategoryAccesses.forEach(access => {
      htmlContent += `<tr><td>${category.name}</td><td>${access.name || access.id}</td></tr>`;
    });
  });

  htmlContent += '</table>';

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  downloadFile(blob, `accesos_${user.email.split('@')[0]}.xls`);
}

export function exportUserAccessesToPDF(user: User, role: Role | undefined, accesses: Access[], categories: Category[]): void {
  const userAccessIds = role?.accessIds || [];
  
  let htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Accesos de ${user.email}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { text-align: center; color: #333; }
          .info { margin-bottom: 20px; }
          .info-row { margin: 8px 0; }
          .info-label { font-weight: bold; display: inline-block; width: 100px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background-color: #4CAF50; color: white; }
          tr:nth-child(even) { background-color: #f2f2f2; }
        </style>
      </head>
      <body>
        <h1>Reporte de Accesos Asignados</h1>
        <div class="info">
          <div class="info-row"><span class="info-label">Usuario:</span> ${user.email}</div>
          <div class="info-row"><span class="info-label">Puesto:</span> ${role?.name || 'Sin rol'}</div>
          <div class="info-row"><span class="info-label">Líder:</span> ${user.leader || '-'}</div>
          <div class="info-row"><span class="info-label">Estado:</span> ${user.isActive ? 'Activo' : 'Inactivo'}</div>
          <div class="info-row"><span class="info-label">Fecha:</span> ${new Date().toLocaleDateString('es-ES')}</div>
        </div>
        <table>
          <tr>
            <th>Sistema</th>
            <th>Acceso</th>
          </tr>
  `;

  categories.forEach(category => {
    // Solo accesos que tiene el usuario
    const userCategoryAccesses = accesses.filter(
      a => a.categoryId === category.id && userAccessIds.includes(a.id)
    );
    userCategoryAccesses.forEach(access => {
      htmlContent += `<tr><td>${category.name}</td><td>${access.name || access.id}</td></tr>`;
    });
  });

  htmlContent += `
        </table>
      </body>
    </html>
  `;

  const blob = new Blob([htmlContent], { type: 'application/pdf' });
  downloadFile(blob, `accesos_${user.email.split('@')[0]}.html`);
}

export function exportMultipleUsersAccessesToCSV(users: User[], roles: Role[], accesses: Access[], categories: Category[]): void {
  let csvContent = `Usuario,Puesto,Líder,Estado,Sistema,Acceso\n`;

  users.forEach(user => {
    const role = roles.find(r => r.id === user.roleId);
    const userAccessIds = role?.accessIds || [];

    categories.forEach(category => {
      // Solo accesos que tiene el usuario
      const userCategoryAccesses = accesses.filter(
        a => a.categoryId === category.id && userAccessIds.includes(a.id)
      );
      userCategoryAccesses.forEach(access => {
        csvContent += `${user.email},${role?.name || 'Sin rol'},${user.leader || '-'},${user.isActive ? 'Activo' : 'Inactivo'},${category.name},${access.name || access.id}\n`;
      });
    });
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, 'accesos_usuarios_masivo.csv');
}

export function exportMultipleUsersAccessesToExcel(users: User[], roles: Role[], accesses: Access[], categories: Category[]): void {
  // Importar XLSX dinámicamente para uso en cliente
  import('xlsx').then((XLSX) => {
    // Preparar datos para Excel
    const data: any[] = [];
    
    // Datos de cada usuario
    users.forEach(user => {
      const role = roles.find(r => r.id === user.roleId);
      const userAccessIds = role?.accessIds || [];

      categories.forEach(category => {
        // Solo accesos que tiene el usuario
        const userCategoryAccesses = accesses.filter(
          a => a.categoryId === category.id && userAccessIds.includes(a.id)
        );
        userCategoryAccesses.forEach(access => {
          data.push({
            'Usuario': user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email,
            'Email': user.email,
            'Puesto': user.puesto || role?.name || 'Sin rol',
            'Líder': user.leader || '-',
            'Estado': user.isActive ? 'Activo' : 'Inactivo',
            'Sistema': category.name,
            'Acceso': access.name || access.id
          });
        });
      });
    });

    // Crear workbook
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventario de Accesos');

    // Ajustar anchos de columna
    const colWidths = [20, 25, 20, 20, 12, 20, 25];
    worksheet['!cols'] = colWidths.map(width => ({ wch: width }));

    // Descargar
    XLSX.writeFile(workbook, 'inventario_accesos_usuarios.xlsx');
  }).catch(err => {
    console.error('Error exportando a Excel:', err);
  });
}

function downloadFile(blob: Blob, filename: string): void {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Funciones antiguas mantenidas para compatibilidad
export function exportToCSV(users: User[], roles: Role[]): void {
  exportMultipleUsersAccessesToCSV(users, roles, [], []);
}

export function exportToExcel(users: User[], roles: Role[]): void {
  exportMultipleUsersAccessesToExcel(users, roles, [], []);
}

export function exportToPDF(users: User[], roles: Role[]): void {
  // PDF simple sin accesos
  const htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Reporte de Usuarios</title>
      </head>
      <body>
        <h1>Reporte de Usuarios</h1>
      </body>
    </html>
  `;
  const blob = new Blob([htmlContent], { type: 'application/pdf' });
  downloadFile(blob, 'usuarios.html');
}

// Exportación para lista de usuarios (Gestión de Usuarios)
export function exportUsersListCSV(users: User[], roles: Role[]): void {
  let csvContent = `Usuario (Nombre),Usuario (Correo),Líder,Puesto,Estado,Fecha Creación,Fecha de Baja o Bloqueo\n`;

  users.forEach(user => {
    const role = roles.find(r => r.id === user.roleId);
    const userName = `${user.firstName} ${user.lastName}`;
    const createdAt = user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : '-';
    const deactivatedAt = user.deactivatedAt ? new Date(user.deactivatedAt).toLocaleDateString('es-ES') : '-';
    
    csvContent += `"${userName}","${user.email}","${user.leader || '-'}","${role?.name || 'Sin rol'}","${user.isActive ? 'Activo' : 'Inactivo'}","${createdAt}","${deactivatedAt}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, 'usuarios.csv');
}

export function exportUsersListExcel(users: User[], roles: Role[]): void {
  let htmlContent = `
    <table>
      <tr>
        <th>Usuario (Nombre)</th>
        <th>Usuario (Correo)</th>
        <th>Líder</th>
        <th>Puesto</th>
        <th>Estado</th>
        <th>Fecha Creación</th>
        <th>Fecha de Baja o Bloqueo</th>
      </tr>
  `;

  users.forEach(user => {
    const role = roles.find(r => r.id === user.roleId);
    const userName = `${user.firstName} ${user.lastName}`;
    const createdAt = user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : '-';
    const deactivatedAt = user.deactivatedAt ? new Date(user.deactivatedAt).toLocaleDateString('es-ES') : '-';
    
    htmlContent += `<tr>
      <td>${userName}</td>
      <td>${user.email}</td>
      <td>${user.leader || '-'}</td>
      <td>${role?.name || 'Sin rol'}</td>
      <td>${user.isActive ? 'Activo' : 'Inactivo'}</td>
      <td>${createdAt}</td>
      <td>${deactivatedAt}</td>
    </tr>`;
  });

  htmlContent += '</table>';

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  downloadFile(blob, 'usuarios.xls');
}

export function exportUsersListPDF(users: User[], roles: Role[]): void {
  let htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Reporte de Usuarios</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #4b5563; color: white; padding: 10px; text-align: left; font-weight: bold; }
          td { padding: 8px; border-bottom: 1px solid #ddd; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          tr:hover { background-color: #f0f0f0; }
        </style>
      </head>
      <body>
        <h1>Reporte de Usuarios</h1>
        <table>
          <tr>
            <th>Usuario (Nombre)</th>
            <th>Usuario (Correo)</th>
            <th>L\u00edder</th>
            <th>Puesto</th>
            <th>Estado</th>
            <th>Fecha Creaci\u00f3n</th>
            <th>Fecha de Baja o Bloqueo</th>
          </tr>
  `;

  users.forEach(user => {
    const role = roles.find(r => r.id === user.roleId);
    const userName = `${user.firstName} ${user.lastName}`;
    const createdAt = user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : '-';
    const deactivatedAt = user.deactivatedAt ? new Date(user.deactivatedAt).toLocaleDateString('es-ES') : '-';
    const status = user.isActive ? 'Activo' : 'Inactivo';
    
    htmlContent += `<tr>
      <td>${userName}</td>
      <td>${user.email}</td>
      <td>${user.leader || '-'}</td>
      <td>${role?.name || 'Sin rol'}</td>
      <td>${status}</td>
      <td>${createdAt}</td>
      <td>${deactivatedAt}</td>
    </tr>`;
  });

  htmlContent += '</table></body></html>';

  const blob = new Blob([htmlContent], { type: 'application/pdf' });
  downloadFile(blob, 'usuarios.html');
}

// Exportación para Perfiles de Acceso
export interface AccessProfileExport {
  id: string;
  name: string;
  code: string;
  description: string;
  systemId: string;
  permissionsCount: number;
  isActive: boolean;
  isPrivileged: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export function exportAccessProfilesCSV(profiles: AccessProfileExport[]): void {
  let csvContent = `Nombre,Código,Descripción,Sistema,Permisos,Estado,Privilegiado,Por Defecto,Fecha Creación,Última Actualización\n`;

  profiles.forEach(profile => {
    const createdAt = new Date(profile.createdAt).toLocaleDateString('es-ES');
    const updatedAt = new Date(profile.updatedAt).toLocaleDateString('es-ES');
    const systemName = profile.systemId === 'accessmatrix' ? 'Access Matrix' : profile.systemId;
    
    csvContent += `"${profile.name}","${profile.code}","${profile.description || '-'}","${systemName}",${profile.permissionsCount},"${profile.isActive ? 'Activo' : 'Inactivo'}","${profile.isPrivileged ? 'Sí' : 'No'}","${profile.isDefault ? 'Sí' : 'No'}","${createdAt}","${updatedAt}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, 'perfiles_acceso.csv');
}

export function exportAccessProfilesExcel(profiles: AccessProfileExport[]): void {
  let htmlContent = `
    <table>
      <tr>
        <th>Nombre</th>
        <th>Código</th>
        <th>Descripción</th>
        <th>Sistema</th>
        <th>Permisos</th>
        <th>Estado</th>
        <th>Privilegiado</th>
        <th>Por Defecto</th>
        <th>Fecha Creación</th>
        <th>Última Actualización</th>
      </tr>
  `;

  profiles.forEach(profile => {
    const createdAt = new Date(profile.createdAt).toLocaleDateString('es-ES');
    const updatedAt = new Date(profile.updatedAt).toLocaleDateString('es-ES');
    const systemName = profile.systemId === 'accessmatrix' ? 'Access Matrix' : profile.systemId;
    
    htmlContent += `<tr>
      <td>${profile.name}</td>
      <td>${profile.code}</td>
      <td>${profile.description || '-'}</td>
      <td>${systemName}</td>
      <td>${profile.permissionsCount}</td>
      <td>${profile.isActive ? 'Activo' : 'Inactivo'}</td>
      <td>${profile.isPrivileged ? 'Sí' : 'No'}</td>
      <td>${profile.isDefault ? 'Sí' : 'No'}</td>
      <td>${createdAt}</td>
      <td>${updatedAt}</td>
    </tr>`;
  });

  htmlContent += '</table>';

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  downloadFile(blob, 'perfiles_acceso.xls');
}

export function exportAccessProfilesPDF(profiles: AccessProfileExport[]): void {
  let htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Reporte de Perfiles de Acceso</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { text-align: center; color: #333; }
          .info { text-align: center; margin-bottom: 20px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 10px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #4CAF50; color: white; font-weight: bold; }
          tr:nth-child(even) { background-color: #f2f2f2; }
          .badge { 
            display: inline-block; 
            padding: 2px 8px; 
            border-radius: 4px; 
            font-size: 9px; 
            font-weight: bold; 
          }
          .badge-active { background-color: #d4edda; color: #155724; }
          .badge-inactive { background-color: #f8d7da; color: #721c24; }
          .badge-yes { background-color: #fff3cd; color: #856404; }
        </style>
      </head>
      <body>
        <h1>Reporte de Perfiles de Acceso</h1>
        <div class="info">Fecha de Exportación: ${new Date().toLocaleDateString('es-ES')} - Total de Perfiles: ${profiles.length}</div>
        <table>
          <tr>
            <th>Nombre</th>
            <th>Código</th>
            <th>Descripción</th>
            <th>Sistema</th>
            <th>Permisos</th>
            <th>Estado</th>
            <th>Privilegiado</th>
            <th>Por Defecto</th>
            <th>Creado</th>
            <th>Actualizado</th>
          </tr>
  `;

  profiles.forEach(profile => {
    const createdAt = new Date(profile.createdAt).toLocaleDateString('es-ES');
    const updatedAt = new Date(profile.updatedAt).toLocaleDateString('es-ES');
    const systemName = profile.systemId === 'accessmatrix' ? 'Access Matrix' : profile.systemId;
    const statusClass = profile.isActive ? 'badge-active' : 'badge-inactive';
    const statusText = profile.isActive ? 'Activo' : 'Inactivo';
    
    htmlContent += `<tr>
      <td><strong>${profile.name}</strong></td>
      <td><code>${profile.code}</code></td>
      <td>${profile.description || '-'}</td>
      <td>${systemName}</td>
      <td><strong>${profile.permissionsCount}</strong></td>
      <td><span class="badge ${statusClass}">${statusText}</span></td>
      <td>${profile.isPrivileged ? '<span class="badge badge-yes">Sí</span>' : 'No'}</td>
      <td>${profile.isDefault ? '<span class="badge badge-yes">Sí</span>' : 'No'}</td>
      <td>${createdAt}</td>
      <td>${updatedAt}</td>
    </tr>`;
  });

  htmlContent += '</table></body></html>';

  const blob = new Blob([htmlContent], { type: 'application/pdf' });
  downloadFile(blob, 'perfiles_acceso.html');
}

// Exportación Unitaria de Perfil de Acceso con sus Permisos
export interface PermissionDetail {
  id: string;
  name: string;
  code: string;
  description: string;
  resource: string;
  action: string;
  systemId: string;
}

export function exportSingleProfileCSV(
  profile: AccessProfileExport,
  permissions: PermissionDetail[]
): void {
  const systemName = profile.systemId === 'accessmatrix' ? 'Access Matrix' : profile.systemId;
  
  let csvContent = `DETALLE DEL PERFIL DE ACCESO\n\n`;
  csvContent += `Nombre,${profile.name}\n`;
  csvContent += `Código,${profile.code}\n`;
  csvContent += `Descripción,${profile.description || 'Sin descripción'}\n`;
  csvContent += `Sistema,${systemName}\n`;
  csvContent += `Estado,${profile.isActive ? 'Activo' : 'Inactivo'}\n`;
  csvContent += `Privilegiado,${profile.isPrivileged ? 'Sí' : 'No'}\n`;
  csvContent += `Por Defecto,${profile.isDefault ? 'Sí' : 'No'}\n`;
  csvContent += `Total de Permisos,${profile.permissionsCount}\n`;
  csvContent += `Fecha de Creación,${new Date(profile.createdAt).toLocaleDateString('es-ES')}\n`;
  csvContent += `Última Actualización,${new Date(profile.updatedAt).toLocaleDateString('es-ES')}\n\n`;
  csvContent += `PERMISOS ASIGNADOS\n`;
  csvContent += `Nombre,Código,Recurso,Acción,Descripción\n`;

  permissions.forEach(perm => {
    csvContent += `"${perm.name}","${perm.code}","${perm.resource}","${perm.action}","${perm.description || '-'}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, `perfil_${profile.code}_permisos.csv`);
}

export function exportSingleProfileExcel(
  profile: AccessProfileExport,
  permissions: PermissionDetail[]
): void {
  const systemName = profile.systemId === 'accessmatrix' ? 'Access Matrix' : profile.systemId;
  
  let htmlContent = `
    <table>
      <tr><td colspan="2" style="background-color: #4CAF50; color: white; font-weight: bold; padding: 10px;">DETALLE DEL PERFIL DE ACCESO</td></tr>
      <tr><td><b>Nombre:</b></td><td>${profile.name}</td></tr>
      <tr><td><b>Código:</b></td><td>${profile.code}</td></tr>
      <tr><td><b>Descripción:</b></td><td>${profile.description || 'Sin descripción'}</td></tr>
      <tr><td><b>Sistema:</b></td><td>${systemName}</td></tr>
      <tr><td><b>Estado:</b></td><td>${profile.isActive ? 'Activo' : 'Inactivo'}</td></tr>
      <tr><td><b>Privilegiado:</b></td><td>${profile.isPrivileged ? 'Sí' : 'No'}</td></tr>
      <tr><td><b>Por Defecto:</b></td><td>${profile.isDefault ? 'Sí' : 'No'}</td></tr>
      <tr><td><b>Total de Permisos:</b></td><td>${profile.permissionsCount}</td></tr>
      <tr><td><b>Fecha de Creación:</b></td><td>${new Date(profile.createdAt).toLocaleDateString('es-ES')}</td></tr>
      <tr><td><b>Última Actualización:</b></td><td>${new Date(profile.updatedAt).toLocaleDateString('es-ES')}</td></tr>
      <tr><td colspan="2"></td></tr>
      <tr style="background-color: #4CAF50; color: white; font-weight: bold;">
        <th>Nombre</th>
        <th>Código</th>
        <th>Recurso</th>
        <th>Acción</th>
        <th>Descripción</th>
      </tr>
  `;

  permissions.forEach(perm => {
    htmlContent += `<tr>
      <td>${perm.name}</td>
      <td>${perm.code}</td>
      <td>${perm.resource}</td>
      <td>${perm.action}</td>
      <td>${perm.description || '-'}</td>
    </tr>`;
  });

  htmlContent += '</table>';

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  downloadFile(blob, `perfil_${profile.code}_permisos.xls`);
}

export function exportSingleProfilePDF(
  profile: AccessProfileExport,
  permissions: PermissionDetail[]
): void {
  const systemName = profile.systemId === 'accessmatrix' ? 'Access Matrix' : profile.systemId;
  const createdAt = new Date(profile.createdAt).toLocaleDateString('es-ES');
  const updatedAt = new Date(profile.updatedAt).toLocaleDateString('es-ES');
  
  let htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Perfil: ${profile.name}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { text-align: center; color: #333; border-bottom: 3px solid #4CAF50; padding-bottom: 10px; }
          .info { margin: 20px 0; padding: 15px; background-color: #f9f9f9; border-left: 4px solid #4CAF50; }
          .info-row { margin: 8px 0; display: flex; }
          .info-label { font-weight: bold; width: 180px; color: #555; }
          .info-value { color: #333; }
          .badge { 
            display: inline-block; 
            padding: 3px 10px; 
            border-radius: 4px; 
            font-size: 11px; 
            font-weight: bold; 
          }
          .badge-active { background-color: #d4edda; color: #155724; }
          .badge-inactive { background-color: #f8d7da; color: #721c24; }
          .badge-yes { background-color: #fff3cd; color: #856404; }
          h2 { color: #4CAF50; margin-top: 30px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 11px; }
          th { background-color: #4CAF50; color: white; font-weight: bold; }
          tr:nth-child(even) { background-color: #f2f2f2; }
        </style>
      </head>
      <body>
        <h1>Reporte de Perfil de Acceso</h1>
        
        <div class="info">
          <div class="info-row">
            <span class="info-label">Nombre del Perfil:</span>
            <span class="info-value"><strong>${profile.name}</strong></span>
          </div>
          <div class="info-row">
            <span class="info-label">Código:</span>
            <span class="info-value"><code>${profile.code}</code></span>
          </div>
          <div class="info-row">
            <span class="info-label">Descripción:</span>
            <span class="info-value">${profile.description || 'Sin descripción'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Sistema:</span>
            <span class="info-value">${systemName}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Total de Permisos:</span>
            <span class="info-value"><strong>${profile.permissionsCount}</strong></span>
          </div>
          <div class="info-row">
            <span class="info-label">Estado:</span>
            <span class="info-value">
              <span class="badge ${profile.isActive ? 'badge-active' : 'badge-inactive'}">
                ${profile.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">Perfil Privilegiado:</span>
            <span class="info-value">
              ${profile.isPrivileged ? '<span class="badge badge-yes">Sí</span>' : 'No'}
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">Perfil Por Defecto:</span>
            <span class="info-value">
              ${profile.isDefault ? '<span class="badge badge-yes">Sí</span>' : 'No'}
            </span>
          </div>
          <div class="info-row">
            <span class="info-label">Fecha de Creación:</span>
            <span class="info-value">${createdAt}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Última Actualización:</span>
            <span class="info-value">${updatedAt}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Fecha de Exportación:</span>
            <span class="info-value">${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}</span>
          </div>
        </div>

        <h2>Permisos Asignados (${permissions.length})</h2>
        <table>
          <tr>
            <th>Nombre</th>
            <th>Código</th>
            <th>Recurso</th>
            <th>Acción</th>
            <th>Descripción</th>
          </tr>
  `;

  permissions.forEach(perm => {
    htmlContent += `<tr>
      <td><strong>${perm.name}</strong></td>
      <td><code>${perm.code}</code></td>
      <td>${perm.resource}</td>
      <td>${perm.action}</td>
      <td>${perm.description || '-'}</td>
    </tr>`;
  });

  htmlContent += '</table></body></html>';

  const blob = new Blob([htmlContent], { type: 'application/pdf' });
  downloadFile(blob, `perfil_${profile.code}_permisos.html`);
}

// ======================== MATRIZ DE PERMISOS EXPORTS ========================

interface MatrixPermission {
  id: string;
  code: string;
  name: string;
  description: string;
  systemId: string;
  resource: string;
  action: string;
  category: 'read' | 'write' | 'admin';
  isPrivileged: boolean;
  createdAt: string;
}

interface MatrixResource {
  id: string;
  code: string;
  name: string;
  description: string;
  systemId: string;
  createdAt: string;
}

interface MatrixSystem {
  id: string;
  code: string;
  name: string;
  description: string;
  createdAt: string;
}

export function exportPermissionsCSV(
  permissions: MatrixPermission[],
  resources: MatrixResource[],
  systems: MatrixSystem[]
): void {
  let csvContent = 'Sistema,Recurso,Código Permiso,Nombre Permiso,Descripción,Acción,Categoría,Privilegiado\n';

  permissions.forEach(perm => {
    const system = systems.find(s => s.id === perm.systemId);
    const resource = resources.find(r => r.code === perm.resource);
    
    const systemName = system?.name || perm.systemId;
    const resourceName = resource?.name || perm.resource;
    const category = perm.category === 'read' ? 'Lectura' : perm.category === 'write' ? 'Escritura' : 'Administración';
    const privileged = perm.isPrivileged ? 'Sí' : 'No';

    csvContent += `"${systemName}","${resourceName}","${perm.code}","${perm.name}","${perm.description || '-'}","${perm.action}","${category}","${privileged}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const timestamp = new Date().toISOString().slice(0, 10);
  downloadFile(blob, `matriz_permisos_${timestamp}.csv`);
}

export function exportPermissionsExcel(
  permissions: MatrixPermission[],
  resources: MatrixResource[],
  systems: MatrixSystem[]
): void {
  let htmlContent = `
    <table>
      <tr>
        <th colspan="8" style="text-align:center; font-size:16px; padding:10px;">
          <b>Matriz de Permisos - ${new Date().toLocaleDateString('es-ES')}</b>
        </th>
      </tr>
      <tr>
        <th>Sistema</th>
        <th>Recurso</th>
        <th>Código Permiso</th>
        <th>Nombre Permiso</th>
        <th>Descripción</th>
        <th>Acción</th>
        <th>Categoría</th>
        <th>Privilegiado</th>
      </tr>
  `;

  permissions.forEach(perm => {
    const system = systems.find(s => s.id === perm.systemId);
    const resource = resources.find(r => r.code === perm.resource);
    
    const systemName = system?.name || perm.systemId;
    const resourceName = resource?.name || perm.resource;
    const category = perm.category === 'read' ? 'Lectura' : perm.category === 'write' ? 'Escritura' : 'Administración';
    const privileged = perm.isPrivileged ? 'Sí' : 'No';

    htmlContent += `
      <tr>
        <td>${systemName}</td>
        <td>${resourceName}</td>
        <td>${perm.code}</td>
        <td><b>${perm.name}</b></td>
        <td>${perm.description || '-'}</td>
        <td>${perm.action}</td>
        <td>${category}</td>
        <td>${privileged}</td>
      </tr>
    `;
  });

  htmlContent += '</table>';

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const timestamp = new Date().toISOString().slice(0, 10);
  downloadFile(blob, `matriz_permisos_${timestamp}.xls`);
}

export function exportPermissionsPDF(
  permissions: MatrixPermission[],
  resources: MatrixResource[],
  systems: MatrixSystem[]
): void {
  let htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Matriz de Permisos</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { text-align: center; color: #333; margin-bottom: 10px; }
          .subtitle { text-align: center; color: #666; margin-bottom: 30px; font-size: 14px; }
          .stats { 
            display: flex; 
            justify-content: space-around; 
            margin-bottom: 30px; 
            padding: 20px;
            background-color: #f8f9fa;
            border-radius: 8px;
          }
          .stat-item {
            text-align: center;
          }
          .stat-value {
            font-size: 24px;
            font-weight: bold;
            color: #0066cc;
          }
          .stat-label {
            font-size: 12px;
            color: #666;
            margin-top: 5px;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px;
            font-size: 11px;
          }
          th, td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left; 
          }
          th { 
            background-color: #0066cc; 
            color: white;
            font-weight: bold;
          }
          tr:nth-child(even) { background-color: #f8f9fa; }
          .badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 3px;
            font-size: 10px;
            font-weight: bold;
          }
          .badge-read { background-color: #d1ecf1; color: #0c5460; }
          .badge-write { background-color: #d4edda; color: #155724; }
          .badge-admin { background-color: #f8d7da; color: #721c24; }
          .badge-yes { background-color: #fff3cd; color: #856404; }
          code {
            background-color: #f4f4f4;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 10px;
          }
        </style>
      </head>
      <body>
        <h1>Matriz de Permisos</h1>
        <div class="subtitle">Generado el ${new Date().toLocaleDateString('es-ES')} a las ${new Date().toLocaleTimeString('es-ES')}</div>
        
        <div class="stats">
          <div class="stat-item">
            <div class="stat-value">${permissions.length}</div>
            <div class="stat-label">Total Permisos</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${permissions.filter(p => p.category === 'read').length}</div>
            <div class="stat-label">Lectura</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${permissions.filter(p => p.category === 'write').length}</div>
            <div class="stat-label">Escritura</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${permissions.filter(p => p.category === 'admin').length}</div>
            <div class="stat-label">Administración</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${permissions.filter(p => p.isPrivileged).length}</div>
            <div class="stat-label">Privilegiados</div>
          </div>
        </div>

        <table>
          <tr>
            <th>Sistema</th>
            <th>Recurso</th>
            <th>Código</th>
            <th>Nombre Permiso</th>
            <th>Descripción</th>
            <th>Acción</th>
            <th>Categoría</th>
            <th>Privilegiado</th>
          </tr>
  `;

  permissions.forEach(perm => {
    const system = systems.find(s => s.id === perm.systemId);
    const resource = resources.find(r => r.code === perm.resource);
    
    const systemName = system?.name || perm.systemId;
    const resourceName = resource?.name || perm.resource;
    const categoryBadge = perm.category === 'read' ? 'badge-read' : perm.category === 'write' ? 'badge-write' : 'badge-admin';
    const categoryLabel = perm.category === 'read' ? 'Lectura' : perm.category === 'write' ? 'Escritura' : 'Administración';

    htmlContent += `
      <tr>
        <td>${systemName}</td>
        <td>${resourceName}</td>
        <td><code>${perm.code}</code></td>
        <td><strong>${perm.name}</strong></td>
        <td>${perm.description || '-'}</td>
        <td>${perm.action}</td>
        <td><span class="badge ${categoryBadge}">${categoryLabel}</span></td>
        <td>${perm.isPrivileged ? '<span class="badge badge-yes">Sí</span>' : 'No'}</td>
      </tr>
    `;
  });

  htmlContent += '</table></body></html>';

  const blob = new Blob([htmlContent], { type: 'application/pdf' });
  const timestamp = new Date().toISOString().slice(0, 10);
  downloadFile(blob, `matriz_permisos_${timestamp}.html`);
}
