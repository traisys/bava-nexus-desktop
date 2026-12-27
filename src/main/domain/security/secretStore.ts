import crypto from 'crypto';
import { safeStorage } from 'electron';

export interface SecretCipher {
  isEncryptionAvailable(): boolean;
  encrypt(plaintext: string): string;
  decrypt(encryptedPayload: string): string;
}

const ELECTRON_PREFIX = 'safe:';
const TEST_PREFIX = 'test-enc:';

export class ElectronSecretCipher implements SecretCipher {
  isEncryptionAvailable(): boolean {
    return typeof safeStorage?.isEncryptionAvailable === 'function'
      ? safeStorage.isEncryptionAvailable()
      : false;
  }

  encrypt(plaintext: string): string {
    if (!this.isEncryptionAvailable()) {
      throw new Error(
        'OS credential encryption (Electron safeStorage) is unavailable. Refusing to store plaintext API key.'
      );
    }
    const encrypted = safeStorage.encryptString(plaintext);
    return `${ELECTRON_PREFIX}${encrypted.toString('base64')}`;
  }

  decrypt(encryptedPayload: string): string {
    if (!encryptedPayload.startsWith(ELECTRON_PREFIX)) {
      throw new Error('Invalid encrypted secret format.');
    }
    if (!this.isEncryptionAvailable()) {
      throw new Error('OS credential decryption (Electron safeStorage) is unavailable.');
    }
    const raw = Buffer.from(encryptedPayload.slice(ELECTRON_PREFIX.length), 'base64');
    return safeStorage.decryptString(raw);
  }
}

/**
 * Deterministic in-memory AES-256-GCM cipher for Node unit tests where Electron safeStorage
 * is not mounted. Never used in production Electron runtime.
 */
export class InMemoryTestSecretCipher implements SecretCipher {
  private readonly key = crypto.randomBytes(32);

  isEncryptionAvailable(): boolean {
    return true;
  }

  encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${TEST_PREFIX}${Buffer.concat([iv, tag, enc]).toString('base64')}`;
  }

  decrypt(encryptedPayload: string): string {
    if (!encryptedPayload.startsWith(TEST_PREFIX)) {
      throw new Error('Invalid test-encrypted secret format.');
    }
    const buf = Buffer.from(encryptedPayload.slice(TEST_PREFIX.length), 'base64');
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const enc = buf.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
  }
}

export function maskApiKey(plaintext: string): string {
  const trimmed = plaintext.trim();
  if (trimmed.length <= 8) {
    return '••••••••';
  }
  const prefix = trimmed.slice(0, 4);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••${suffix}`;
}
