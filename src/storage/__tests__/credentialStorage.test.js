jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-crypto', () => ({
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    getRandomBytesAsync: jest.fn(async (byteCount) => new Uint8Array(byteCount).fill(0xab)),
    digestStringAsync: jest.fn(async (_algorithm, value) => {
        let hash = 2166136261;
        for (let index = 0; index < value.length; index += 1) {
            hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
        }
        return `test-${(hash >>> 0).toString(16)}`;
    }),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { createCredential, hasCredential, verifyCredential } from '../credentialStorage';

describe('credentialStorage', () => {
    beforeEach(async () => {
        await AsyncStorage.clear();
        jest.clearAllMocks();
    });

    test('crea una credencial con sal aleatoria y permite verificarla', async () => {
        expect(await createCredential(' Persona @Ejemplo.com ', 'clave-segura')).toBe(true);

        const raw = await AsyncStorage.getItem('@foodplanner/v1/credentials/persona@ejemplo.com');
        const saved = JSON.parse(raw);
        expect(Object.keys(saved).sort()).toEqual(['hash', 'salt']);
        expect(saved.salt).toBe('ab'.repeat(16));
        expect(saved.hash).not.toContain('clave-segura');
        expect(Crypto.digestStringAsync).toHaveBeenCalledWith('SHA-256', `${saved.salt}clave-segura`);
        expect(await hasCredential('PERSONA@EJEMPLO.COM')).toBe(true);
        expect(await verifyCredential('persona@ejemplo.com', 'clave-segura')).toBe(true);
    });

    test('rechaza una contraseña incorrecta', async () => {
        await createCredential('persona@ejemplo.com', 'clave-correcta');

        expect(await verifyCredential('persona@ejemplo.com', 'clave-incorrecta')).toBe(false);
    });

    test('rechaza un correo sin credencial', async () => {
        expect(await hasCredential('nuevo@ejemplo.com')).toBe(false);
        expect(await verifyCredential('nuevo@ejemplo.com', 'clave-segura')).toBe(false);
        expect(Crypto.digestStringAsync).not.toHaveBeenCalled();
    });
});
