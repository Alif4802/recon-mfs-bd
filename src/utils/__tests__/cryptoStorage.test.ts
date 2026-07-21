import { describe, it, expect, beforeAll } from 'vitest';
import { encryptData, decryptData } from '../cryptoStorage';

describe('cryptoStorage', () => {
  // Ensure that window.crypto and window.crypto.subtle exist in the test environment.
  // Modern Node (18+) has webcrypto globally, but we bridge it if jsdom doesn't expose it to window.
  beforeAll(() => {
    if (typeof window !== 'undefined' && !window.crypto) {
      // @ts-expect-error - polyfill for testing
      window.crypto = global.crypto;
    }
  });

  const MOCK_DATA = {
    orders: [
      { txnId: 'TXN1', amountPoisha: 100000, timestamp: '2026-07-20' },
    ],
    settings: {
      feeRatesByProvider: { bkash: 0.0185 },
      amountTolerancePoisha: 100,
    },
  };

  const SECURE_PIN = '1234';
  const WRONG_PIN = '9999';

  it('should successfully encrypt and decrypt data with the correct PIN', async () => {
    const envelope = await encryptData(SECURE_PIN, MOCK_DATA);

    expect(envelope.ciphertext).toBeDefined();
    expect(envelope.iv).toBeDefined();
    expect(envelope.salt).toBeDefined();

    const decrypted = await decryptData<typeof MOCK_DATA>(SECURE_PIN, envelope);
    expect(decrypted).toEqual(MOCK_DATA);
  });

  it('should throw an error and fail to decrypt with an incorrect PIN', async () => {
    const envelope = await encryptData(SECURE_PIN, MOCK_DATA);

    await expect(decryptData(WRONG_PIN, envelope)).rejects.toThrow();
  });

  it('should generate different ciphertexts (different IV/salt) for identical inputs', async () => {
    const envelope1 = await encryptData(SECURE_PIN, MOCK_DATA);
    const envelope2 = await encryptData(SECURE_PIN, MOCK_DATA);

    expect(envelope1.ciphertext).not.toEqual(envelope2.ciphertext);
    expect(envelope1.iv).not.toEqual(envelope2.iv);
    expect(envelope1.salt).not.toEqual(envelope2.salt);
  });
});
