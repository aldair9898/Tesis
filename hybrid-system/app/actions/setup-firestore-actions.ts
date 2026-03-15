'use server';

import { getApp } from 'firebase/app';
import { getFirestore, doc, setDoc, collection, addDoc, getDocs } from 'firebase/firestore';

/**
 * Setup Firestore para pruebas de Cortex XDR
 * Este script crea:
 * 1. Categoría "cortex-xdr" en collection "categories"
 * 2. Accesses que vinculan roles con cortex-xdr
 */
export async function setupCortexXDRFirestore() {
  try {
    const app = getApp();
    const firestore = getFirestore(app);

    console.log('🔧 Configurando Firestore para Cortex XDR...\n');

    // 1. Crear categoría para cortex-xdr
    console.log('1️⃣ Creando categoría cortex-xdr...');
    const categoryRef = doc(firestore, 'categories', 'cortex-xdr');
    await setDoc(categoryRef, {
      name: 'Cortex XDR',
      systemId: 'cortex-xdr',
      description: 'Endpoint Detection & Response System',
    });
    console.log('✅ Categoría creada\n');

    // 2. Obtener todos los roles
    console.log('2️⃣ Obteniendo roles existentes...');
    const rolesRef = collection(firestore, 'roles');
    const rolesSnapshot = await getDocs(rolesRef);
    const roles: any[] = [];
    rolesSnapshot.forEach((doc: any) => {
      roles.push({ id: doc.id, ...doc.data() });
      console.log(`   ✅ ${doc.data().name} (ID: ${doc.id})`);
    });
    console.log('');

    // 3. Crear accesses para cada rol a cortex-xdr
    console.log('3️⃣ Creando accesses (rol → cortex-xdr)...');
    const accessesRef = collection(firestore, 'accesses');
    for (const role of roles) {
      const accessDoc = await addDoc(accessesRef, {
        roleId: role.id,
        categoryId: 'cortex-xdr',
        createdAt: new Date(),
      });
      console.log(`   ✅ ${role.name} → cortex-xdr`);
    }
    console.log('');

    console.log('✅ Setup completado exitosamente!');
    return { success: true, message: 'Firestore configurado para Cortex XDR' };
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    return { success: false, message: error.message };
  }
}
