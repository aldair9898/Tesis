/**
 * Script para cargar datos de acceso de prueba en Firestore
 * Crea datos de acceso AWS para usuarios de prueba
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

// Initialize Firebase Admin
const apps = getApps();
const adminApp = apps.length === 0
  ? initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      } as any),
    })
  : apps[0];

const db = getFirestore(adminApp);

async function seedAccessData() {
  try {
    console.log('🌱 Iniciando carga de datos de acceso...\n');

    // Get user by email (from your login)
    const userEmail = 'proveedor560@culqi.com'; // Change this to your email
    const usersRef = db.collection('users');
    const userSnapshot = await usersRef.where('email', '==', userEmail).get();

    if (userSnapshot.empty) {
      console.error(`❌ Usuario no encontrado: ${userEmail}`);
      console.log('Por favor, primero inicia sesión para crear tu usuario.');
      process.exit(1);
    }

    const userId = userSnapshot.docs[0].id;
    const userData = userSnapshot.docs[0].data();
    console.log(`✅ Usuario encontrado:`);
    console.log(`   Email: ${userData.email}`);
    console.log(`   Nombre: ${userData.firstName} ${userData.lastName}`);
    console.log(`   ID: ${userId}\n`);

    // Hash password for AWS system
    const awsPassword = 'TemporalAWS123!';
    const hashedPassword = await bcrypt.hash(awsPassword, 10);

    // Create/Update AWS system access document
    const systemAccessRef = db.collection(`users/${userId}/systemAccess`).doc('AWS');
    
    const accessData = {
      id: 'AWS',
      systemName: 'AWS',
      categoryId: 'aws',
      categoryName: 'AWS',
      
      // Credentials
      password: hashedPassword,
      
      // Role & Access
      roleName: 'Administrador AWS',
      roleId: 'role-aws-admin',
      accessIds: [
        'access-ec2-full',
        'access-s3-full',
        'access-iam-read',
        'access-cloudwatch-read',
      ],
      
      // Status
      isActive: true,
      isLocked: false,
      requiresPasswordChange: false,
      
      // Timestamps
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      grantedAt: Timestamp.now(),
      expiresAt: Timestamp.fromDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)), // 90 days
      
      // Security
      failedLoginAttempts: 0,
      lastSuccessfulLoginTime: Timestamp.now(),
      
      // Metadata
      grantedBy: 'system@access-matrix.com',
      notes: 'AWS access granted for development and testing',
    };

    await systemAccessRef.set(accessData, { merge: true });

    console.log('✅ Datos de acceso AWS creados/actualizados:\n');
    console.log(`   Sistema: AWS`);
    console.log(`   Rol: ${accessData.roleName}`);
    console.log(`   Contraseña temporéal: ${awsPassword}`);
    console.log(`   Estado: ${accessData.isActive ? 'Activo' : 'Inactivo'}`);
    console.log(`   Accesos: ${accessData.accessIds.join(', ')}`);
    console.log(`   Vencimiento: ${accessData.expiresAt.toDate().toLocaleDateString('es-ES')}\n`);

    console.log('📝 Próximos pasos:');
    console.log('1. Recarga la página del dashboard');
    console.log('2. Ahora deberías ver los detalles de acceso completos\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error al cargar datos:', error);
    process.exit(1);
  }
}

seedAccessData();
