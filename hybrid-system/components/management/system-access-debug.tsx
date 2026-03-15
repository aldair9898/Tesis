'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useFirestore } from '@/src/firebase';

export function SystemAccessDebug({ userEmail }: { userEmail: string }) {
    const firestore = useFirestore();
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!firestore || !userEmail) return;

        const loadData = async () => {
            try {
                setLoading(true);
                // Find user by email
                const usersQuery = query(
                    collection(firestore, 'users'),
                    where('email', '==', userEmail.toLowerCase())
                );
                const usersSnapshot = await getDocs(usersQuery);

                if (usersSnapshot.empty) {
                    setError('Usuario no encontrado');
                    return;
                }

                const userDoc = usersSnapshot.docs[0];
                const userData = userDoc.data();

                // Get system access docs
                const systemAccessSnapshot = await getDocs(
                    collection(firestore, 'users', userDoc.id, 'systemAccess')
                );

                const systemAccessDocs = systemAccessSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                }));

                setData({
                    user: {
                        id: userDoc.id,
                        email: userData.email,
                        firstName: userData.firstName,
                        lastName: userData.lastName,
                    },
                    systemAccess: systemAccessDocs,
                });
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [firestore, userEmail]);

    if (loading) return <div>Cargando...</div>;
    if (error) return <div className="text-red-600">Error: {error}</div>;

    return (
        <div className="p-4 bg-gray-100 rounded text-sm font-mono">
            <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
    );
}
