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
import { createCredential, hasCredential, updateCredentialName, verifyCredential } from '../credentialStorage';

describe('credentialStorage', () => {
    beforeEach(async () => {
        await AsyncStorage.clear();
        jest.clearAllMocks();
    });

    test('crea una credencial con sal aleatoria y permite verificarla', async () => {
        expect(await createCredential(' Persona @Ejemplo.com ', 'clave-segura', '  Nombre Registrado  ')).toBe(true);

        const raw = await AsyncStorage.getItem('@foodplanner/v1/credentials/persona@ejemplo.com');
        const saved = JSON.parse(raw);
        expect(Object.keys(saved).sort()).toEqual(['hash', 'name', 'salt']);
        expect(saved.salt).toBe('ab'.repeat(16));
        expect(saved.hash).not.toContain('clave-segura');
        expect(saved.name).toBe('Nombre Registrado');
        expect(Crypto.digestStringAsync).toHaveBeenCalledWith('SHA-256', `${saved.salt}clave-segura`);
        expect(await hasCredential('PERSONA@EJEMPLO.COM')).toBe(true);
        expect(await verifyCredential('persona@ejemplo.com', 'clave-segura')).toEqual({ ok: true, name: 'Nombre Registrado' });
    });

    test('rechaza una contraseña incorrecta', async () => {
        await createCredential('persona@ejemplo.com', 'clave-correcta', 'Nombre');

        expect(await verifyCredential('persona@ejemplo.com', 'clave-incorrecta')).toEqual({ ok: false });
    });

    test('rechaza un correo sin credencial', async () => {
        expect(await hasCredential('nuevo@ejemplo.com')).toBe(false);
        expect(await verifyCredential('nuevo@ejemplo.com', 'clave-segura')).toEqual({ ok: false });
        expect(Crypto.digestStringAsync).not.toHaveBeenCalled();
    });

    test('verifica una credencial anterior que todavía no guarda nombre', async () => {
        const salt = 'sal-anterior';
        const hash = await Crypto.digestStringAsync('SHA-256', `${salt}clave-anterior`);
        await AsyncStorage.setItem(
            '@foodplanner/v1/credentials/persona@ejemplo.com',
            JSON.stringify({ salt, hash })
        );

        expect(await verifyCredential('persona@ejemplo.com', 'clave-anterior'))
            .toEqual({ ok: true, name: undefined });
    });

    test('actualiza el nombre sin invalidar la contraseña', async () => {
        await createCredential('persona@ejemplo.com', 'clave-segura', 'Nombre anterior');
        const savedBefore = JSON.parse(await AsyncStorage.getItem('@foodplanner/v1/credentials/persona@ejemplo.com'));

        expect(await updateCredentialName('persona@ejemplo.com', '  Nombre actualizado  ')).toBe(true);

        const savedAfter = JSON.parse(await AsyncStorage.getItem('@foodplanner/v1/credentials/persona@ejemplo.com'));
        expect(savedAfter).toEqual({ ...savedBefore, name: 'Nombre actualizado' });
        expect(await verifyCredential('persona@ejemplo.com', 'clave-segura'))
            .toEqual({ ok: true, name: 'Nombre actualizado' });
    });

    test('no actualiza el nombre si no existe la credencial', async () => {
        expect(await updateCredentialName('nuevo@ejemplo.com', 'Nombre nuevo')).toBe(false);
    });
});
