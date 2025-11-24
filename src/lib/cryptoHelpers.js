import sodium from "libsodium-wrappers";

const PBKDF2_ITERATIONS = 250000;
const SALT_BYTES = 16;
const ROOM_KEY_BYTES = 32;
const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();
let sodiumInstance;

const getCrypto = () => {
  const cryptoRef = globalThis.crypto || (typeof window !== "undefined" ? window.crypto : undefined);
  if (!cryptoRef || !cryptoRef.subtle) {
    throw new Error("WebCrypto API is not available in this environment.");
  }
  return cryptoRef;
};

const ensureSodium = async () => {
  if (!sodiumInstance) {
    await sodium.ready;
    sodiumInstance = sodium;
  }
  return sodiumInstance;
};

const encodeBase64 = (libs, data) => libs.to_base64(data, libs.base64_variants.ORIGINAL);
const decodeBase64 = (libs, value) => libs.from_base64(value, libs.base64_variants.ORIGINAL);

const importAesKey = (cryptoRef, keyBytes) =>
  cryptoRef.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt", "decrypt"]);

const deriveBitsKey = async (password, saltBytes) => {
  const cryptoRef = getCrypto();
  const keyMaterial = await cryptoRef.subtle.importKey(
    "raw",
    TEXT_ENCODER.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await cryptoRef.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return new Uint8Array(bits);
};

const encryptBytes = async (data, keyBytes, libs) => {
  const cryptoRef = getCrypto();
  const iv = cryptoRef.getRandomValues(new Uint8Array(12));
  const cipher = await cryptoRef.subtle.encrypt(
    { name: "AES-GCM", iv },
    await importAesKey(cryptoRef, keyBytes),
    data
  );

  return {
    ciphertext: encodeBase64(libs, new Uint8Array(cipher)),
    iv: encodeBase64(libs, iv),
  };
};

const decryptBytes = async (payload, keyBytes, libs) => {
  const cryptoRef = getCrypto();
  const iv = decodeBase64(libs, payload.iv);
  const cipherBytes = decodeBase64(libs, payload.ciphertext);
  const buffer = await cryptoRef.subtle.decrypt(
    { name: "AES-GCM", iv },
    await importAesKey(cryptoRef, keyBytes),
    cipherBytes
  );
  return new Uint8Array(buffer);
};

export const toBase64String = async (bytes) => {
  const libs = await ensureSodium();
  return encodeBase64(libs, bytes);
};

export const fromBase64String = async (value) => {
  const libs = await ensureSodium();
  return decodeBase64(libs, value);
};

export const generateUserKeyPair = async () => {
  const libs = await ensureSodium();
  const { publicKey, privateKey } = libs.crypto_box_keypair();
  return {
    publicKey: encodeBase64(libs, publicKey),
    privateKey: encodeBase64(libs, privateKey),
  };
};

export const encryptPrivateKey = async (privateKey, password) => {
  const libs = await ensureSodium();
  const saltBytes = libs.randombytes_buf(SALT_BYTES);
  const key = await deriveBitsKey(password, saltBytes);
  const payload = await encryptBytes(decodeBase64(libs, privateKey), key, libs);
  return {
    ...payload,
    salt: encodeBase64(libs, saltBytes),
  };
};

export const decryptPrivateKey = async ({ ciphertext, iv, salt }, password) => {
  const libs = await ensureSodium();
  const saltBytes = decodeBase64(libs, salt);
  const key = await deriveBitsKey(password, saltBytes);
  const rawPrivateKey = await decryptBytes({ ciphertext, iv }, key, libs);
  return encodeBase64(libs, rawPrivateKey);
};

export const generateRoomKey = async () => {
  const libs = await ensureSodium();
  return encodeBase64(libs, libs.randombytes_buf(ROOM_KEY_BYTES));
};

export const encryptWithRoomKey = async (roomKey, plaintext) => {
  const libs = await ensureSodium();
  const keyBytes = decodeBase64(libs, roomKey);
  const dataBytes = TEXT_ENCODER.encode(typeof plaintext === "string" ? plaintext : JSON.stringify(plaintext));
  return encryptBytes(dataBytes, keyBytes, libs);
};

export const decryptWithRoomKey = async (roomKey, payload, parseJson = true) => {
  const libs = await ensureSodium();
  const keyBytes = decodeBase64(libs, roomKey);
  const plainBytes = await decryptBytes(payload, keyBytes, libs);
  const decoded = TEXT_DECODER.decode(plainBytes);
  return parseJson ? JSON.parse(decoded) : decoded;
};

export const encryptForPublicKey = async (publicKey, message) => {
  const libs = await ensureSodium();
  const publicKeyBytes = decodeBase64(libs, publicKey);
  const messageBytes = typeof message === "string" ? TEXT_ENCODER.encode(message) : message;
  const sealed = libs.crypto_box_seal(messageBytes, publicKeyBytes);
  return encodeBase64(libs, sealed);
};

export const decryptWithKeyPair = async (publicKey, privateKey, sealedMessage) => {
  const libs = await ensureSodium();
  const publicKeyBytes = decodeBase64(libs, publicKey);
  const privateKeyBytes = decodeBase64(libs, privateKey);
  const cipherBytes = decodeBase64(libs, sealedMessage);
  const opened = libs.crypto_box_seal_open(cipherBytes, publicKeyBytes, privateKeyBytes);
  return TEXT_DECODER.decode(opened);
};

export const encryptBinaryForStorage = async (keyBase64, fileBuffer) => {
  const libs = await ensureSodium();
  const keyBytes = decodeBase64(libs, keyBase64);
  return encryptBytes(new Uint8Array(fileBuffer), keyBytes, libs);
};

export const decryptBinaryFromStorage = async (keyBase64, payload) => {
  const libs = await ensureSodium();
  const keyBytes = decodeBase64(libs, keyBase64);
  const bytes = await decryptBytes(payload, keyBytes, libs);
  return bytes;
};

export const hashString = async (value) => {
  const cryptoRef = getCrypto();
  const hashBuffer = await cryptoRef.subtle.digest("SHA-256", TEXT_ENCODER.encode(value));
  const libs = await ensureSodium();
  return encodeBase64(libs, new Uint8Array(hashBuffer));
};