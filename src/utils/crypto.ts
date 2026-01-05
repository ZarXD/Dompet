// AES-256-GCM Encryption utilities for securing data in GitHub
// Uses Web Crypto API (browser-compatible)

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96 bits for GCM

/**
 * Generate encryption key from password string
 */
async function deriveKey(password: string): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveBits', 'deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: encoder.encode('mydompet-salt-2026'), // Static salt for consistency
            iterations: 100000,
            hash: 'SHA-256'
        },
        keyMaterial,
        { name: ALGORITHM, length: KEY_LENGTH },
        false,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypt data using AES-256-GCM
 */
export async function encryptData(plaintext: string, password: string): Promise<string> {
    try {
        const encoder = new TextEncoder();
        const key = await deriveKey(password);

        // Generate random IV
        const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

        // Encrypt
        const encrypted = await crypto.subtle.encrypt(
            {
                name: ALGORITHM,
                iv: iv
            },
            key,
            encoder.encode(plaintext)
        );

        // Combine IV + encrypted data
        const combined = new Uint8Array(iv.length + encrypted.byteLength);
        combined.set(iv, 0);
        combined.set(new Uint8Array(encrypted), iv.length);

        // Convert to base64 for storage
        return btoa(String.fromCharCode(...combined));
    } catch (error) {
        console.error('Encryption failed:', error);
        throw new Error('Failed to encrypt data');
    }
}

/**
 * Decrypt data using AES-256-GCM
 */
export async function decryptData(ciphertext: string, password: string): Promise<string> {
    try {
        const decoder = new TextDecoder();
        const key = await deriveKey(password);

        // Decode from base64
        const combined = new Uint8Array(
            atob(ciphertext).split('').map(char => char.charCodeAt(0))
        );

        // Extract IV and encrypted data
        const iv = combined.slice(0, IV_LENGTH);
        const encrypted = combined.slice(IV_LENGTH);

        // Decrypt
        const decrypted = await crypto.subtle.decrypt(
            {
                name: ALGORITHM,
                iv: iv
            },
            key,
            encrypted
        );

        return decoder.decode(decrypted);
    } catch (error) {
        console.error('Decryption failed:', error);
        throw new Error('Failed to decrypt data - invalid key or corrupted data');
    }
}

/**
 * Check if data is encrypted (base64 format check)
 */
export function isEncrypted(data: string): boolean {
    // Simple heuristic: encrypted data is base64, plain JSON starts with [ or {
    const trimmed = data.trim();
    return !(trimmed.startsWith('[') || trimmed.startsWith('{'));
}

/**
 * Validate encryption key format
 */
export function validateEncryptionKey(key: string | undefined): boolean {
    if (!key) return false;
    // Key should be at least 16 characters for security
    return key.length >= 16;
}
