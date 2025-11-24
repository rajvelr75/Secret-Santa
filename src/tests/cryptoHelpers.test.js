import { describe, it, expect, beforeAll } from "vitest";
import {
  generateUserKeyPair,
  encryptPrivateKey,
  decryptPrivateKey,
  generateRoomKey,
  encryptWithRoomKey,
  decryptWithRoomKey,
  encryptForPublicKey,
  decryptWithKeyPair,
} from "../lib/cryptoHelpers";

describe("Crypto Helpers", () => {
  beforeAll(async () => {
    // Ensure libsodium is ready
    const sodium = await import("libsodium-wrappers");
    await sodium.default.ready;
  });

  it("should generate a user key pair", async () => {
    const keyPair = await generateUserKeyPair();
    expect(keyPair).toHaveProperty("publicKey");
    expect(keyPair).toHaveProperty("privateKey");
    expect(keyPair.publicKey).toBeTruthy();
    expect(keyPair.privateKey).toBeTruthy();
    expect(keyPair.publicKey).not.toBe(keyPair.privateKey);
  });

  it("should encrypt and decrypt private key with password", async () => {
    const keyPair = await generateUserKeyPair();
    const password = "test-password-123";
    const encrypted = await encryptPrivateKey(keyPair.privateKey, password);
    expect(encrypted).toHaveProperty("ciphertext");
    expect(encrypted).toHaveProperty("iv");
    expect(encrypted).toHaveProperty("salt");

    const decrypted = await decryptPrivateKey(encrypted, password);
    expect(decrypted).toBe(keyPair.privateKey);
  });

  it("should fail to decrypt with wrong password", async () => {
    const keyPair = await generateUserKeyPair();
    const password = "correct-password";
    const encrypted = await encryptPrivateKey(keyPair.privateKey, password);

    await expect(decryptPrivateKey(encrypted, "wrong-password")).rejects.toThrow();
  });

  it("should generate a room key", async () => {
    const roomKey = await generateRoomKey();
    expect(roomKey).toBeTruthy();
    expect(typeof roomKey).toBe("string");
  });

  it("should encrypt and decrypt data with room key", async () => {
    const roomKey = await generateRoomKey();
    const plaintext = { message: "Hello Secret Santa", items: ["gift1", "gift2"] };
    const encrypted = await encryptWithRoomKey(roomKey, plaintext);
    expect(encrypted).toHaveProperty("ciphertext");
    expect(encrypted).toHaveProperty("iv");

    const decrypted = await decryptWithRoomKey(roomKey, encrypted);
    expect(decrypted).toEqual(plaintext);
  });

  it("should encrypt for public key and decrypt with key pair", async () => {
    const keyPair = await generateUserKeyPair();
    const message = "Secret message for you";
    const sealed = await encryptForPublicKey(keyPair.publicKey, message);
    expect(sealed).toBeTruthy();

    const decrypted = await decryptWithKeyPair(keyPair.publicKey, keyPair.privateKey, sealed);
    expect(decrypted).toBe(message);
  });
});

