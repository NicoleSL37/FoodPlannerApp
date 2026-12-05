import * as Crypto from 'expo-crypto';
import { getJSON, setJSON } from './storage';

const CREDENTIAL_PREFIX = '@foodplanner/v1/credentials/';
const SALT_BYTE_COUNT = 16;

const normalizeEmail = (email) => String(email ?? '').toLowerCase().replace(/\s+/g, '');
const credentialKey = (email) => `${CREDENTIAL_PREFIX}${normalizeEmail(email)}`;
const isCredential = (value) => value && typeof value === 'object' && !Array.isArray(value)
    && typeof value.salt === 'string' && value.salt.length > 0
    && typeof value.hash === 'string' && value.hash.length > 0;

const bytesToHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function hashPassword(salt, password) {
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}${password}`);
}

export async function hasCredential(email) {
    const credential = await getJSON(credentialKey(email), null);
    return Boolean(isCredential(credential));
}

export async function createCredential(email, password, name) {
    const cleanEmail = normalizeEmail(email);
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanEmail || !cleanName || typeof password !== 'string' || await hasCredential(cleanEmail)) return false;

    const salt = bytesToHex(await Crypto.getRandomBytesAsync(SALT_BYTE_COUNT));
    const hash = await hashPassword(salt, password);
    return setJSON(credentialKey(cleanEmail), { salt, hash, name: cleanName });
}

export async function updateCredentialName(email, name) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) return false;

    const key = credentialKey(email);
    const credential = await getJSON(key, null);
    if (!isCredential(credential)) return false;

    return setJSON(key, { ...credential, name: cleanName });
}

export async function verifyCredential(email, password) {
    if (typeof password !== 'string') return { ok: false };
    try {
        const credential = await getJSON(credentialKey(email), null);
        if (!isCredential(credential)) return { ok: false };
        if (Object.prototype.hasOwnProperty.call(credential, 'name') && typeof credential.name !== 'string') return { ok: false };

        const hash = await hashPassword(credential.salt, password);
        if (hash !== credential.hash) return { ok: false };

        return {
            ok: true,
            name: typeof credential.name === 'string' && credential.name.trim() ? credential.name.trim() : undefined,
        };
    } catch {
        return { ok: false };
    }
}
