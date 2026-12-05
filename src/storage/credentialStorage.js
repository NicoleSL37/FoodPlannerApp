import * as Crypto from 'expo-crypto';
import { getJSON, setJSON } from './storage';

const CREDENTIAL_PREFIX = '@foodplanner/v1/credentials/';
const SALT_BYTE_COUNT = 16;

const normalizeEmail = (email) => String(email ?? '').toLowerCase().replace(/\s+/g, '');
const credentialKey = (email) => `${CREDENTIAL_PREFIX}${normalizeEmail(email)}`;
const isCredential = (value) => value && typeof value.salt === 'string' && typeof value.hash === 'string';

const bytesToHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function hashPassword(salt, password) {
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}${password}`);
}

export async function hasCredential(email) {
    const credential = await getJSON(credentialKey(email), null);
    return Boolean(isCredential(credential));
}

export async function createCredential(email, password) {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail || typeof password !== 'string' || await hasCredential(cleanEmail)) return false;

    const salt = bytesToHex(await Crypto.getRandomBytesAsync(SALT_BYTE_COUNT));
    const hash = await hashPassword(salt, password);
    return setJSON(credentialKey(cleanEmail), { salt, hash });
}

export async function verifyCredential(email, password) {
    if (typeof password !== 'string') return false;
    const credential = await getJSON(credentialKey(email), null);
    if (!isCredential(credential)) return false;

    const hash = await hashPassword(credential.salt, password);
    return hash === credential.hash;
}
