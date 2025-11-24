import { useState, useRef } from "react";

import { uploadEncryptedAvatar } from "../lib/api";
import { encryptBinaryForStorage } from "../lib/cryptoHelpers";
import { useAuth } from "../hooks/useAuth";
import { useEncryption } from "../hooks/useEncryption";
import { pushToast } from "./Notifications";

export default function Profile({ roomId }) {
  const { user } = useAuth();
  const encryption = useEncryption();
  const fileInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file || file.size > 2 * 1024 * 1024) {
      pushToast({ tone: "danger", title: "File too large", message: "Max size: 2MB" });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const arrayBuffer = e.target?.result;
      if (!arrayBuffer) return;

      try {
        setUploading(true);
        const roomKey = encryption.roomKeys[roomId];
        if (!roomKey) {
          throw new Error("Room key not available");
        }

        const encrypted = await encryptBinaryForStorage(roomKey, arrayBuffer);
        await uploadEncryptedAvatar({
          uid: user.uid,
          roomId,
          payload: encrypted,
        });

        setPreview(URL.createObjectURL(file));
        pushToast({ tone: "success", title: "Profile picture uploaded", message: "Encrypted and stored securely." });
      } catch (error) {
        console.error(error);
        pushToast({ tone: "danger", title: "Upload failed", message: error.message });
      } finally {
        setUploading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="glass-panel border border-white/10 p-6">
      <h3 className="mb-4 text-xl font-semibold text-white">Profile Picture</h3>
      <div className="flex items-center gap-4">
        {preview ? (
          <img src={preview} alt="Profile" className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-3xl">
            👤
          </div>
        )}
        <div className="flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-secondary text-sm"
          >
            {uploading ? "Uploading..." : "Upload Photo"}
          </button>
          <p className="mt-1 text-xs text-white/50">Encrypted and stored securely (max 2MB)</p>
        </div>
      </div>
    </div>
  );
}

