import { createContext, useContext, useMemo, useState } from "react";

import {
  decryptWithKeyPair,
  decryptWithRoomKey,
  encryptForPublicKey,
  encryptWithRoomKey,
  generateRoomKey,
} from "../lib/cryptoHelpers";
import { useAuth } from "./useAuth.jsx";

const EncryptionContext = createContext(null);

export const useEncryption = () => {
  const ctx = useContext(EncryptionContext);
  if (!ctx) throw new Error("useEncryption must be used inside EncryptionProvider");
  return ctx;
};

export function EncryptionProvider({ children }) {
  const { privateKey, publicKey } = useAuth();
  const [roomKeys, setRoomKeys] = useState({});

  const cacheRoomKey = (roomId, key) => {
    setRoomKeys((prev) => ({ ...prev, [roomId]: key }));
  };

  const value = useMemo(
    () => ({
      privateKey,
      publicKey,
      roomKeys,
      cacheRoomKey,
      createRoomKey: () => generateRoomKey(),
      encryptForParticipant: (targetPublicKey, payload) => encryptForPublicKey(targetPublicKey, JSON.stringify(payload)),
      decryptSealedMessage: (sealed) => {
        if (!privateKey || !publicKey) throw new Error("Unlock your keys to continue");
        return decryptWithKeyPair(publicKey, privateKey, sealed);
      },
      encryptRoomData: (roomId, data, keyOverride = null) => {
        const key = keyOverride || roomKeys[roomId];
        if (!key) throw new Error("Missing symmetric key for this room");
        return encryptWithRoomKey(key, data);
      },
      decryptRoomData: (roomId, payload, keyOverride = null) => {
        const key = keyOverride || roomKeys[roomId];
        if (!key) throw new Error("Missing symmetric key for this room");
        return decryptWithRoomKey(key, payload);
      },
    }),
    [privateKey, publicKey, roomKeys]
  );

  return <EncryptionContext.Provider value={value}>{children}</EncryptionContext.Provider>;
}