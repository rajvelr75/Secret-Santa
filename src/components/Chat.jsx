import { useState, useEffect, useRef } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  addDoc,
} from "firebase/firestore";

import { db } from "../lib/firebaseClient";
import { useAuth } from "../hooks/useAuth";
import { useEncryption } from "../hooks/useEncryption";
import { useRoom } from "../hooks/useRoom";
import { motion } from "framer-motion";

export default function Chat({ roomId, partnerId }) {
  const { user } = useAuth();
  const encryption = useEncryption();
  const { assignment } = useRoom();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const messagesEndRef = useRef(null);

  const chatPairId = [user?.uid, partnerId].sort().join("_");
  const chatRef = collection(
    db,
    "rooms",
    roomId,
    "chat",
    chatPairId,
    "messages"
  );

  useEffect(() => {
    if (!roomId || !chatPairId || !encryption.roomKeys[roomId]) return;

    const q = query(chatRef, orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const decrypted = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const data = docSnap.data();
          try {
            const decryptedText = await encryption.decryptRoomData(
              roomId,
              data.encryptedMessage
            );
            return {
              id: docSnap.id,
              ...data,
              text: decryptedText,
            };
          } catch {
            return { id: docSnap.id, ...data, text: "[Encrypted]" };
          }
        })
      );
      setMessages(decrypted);
    });

    return () => unsubscribe();
  }, [roomId, chatPairId, encryption.roomKeys]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!newMessage.trim() || busy) return;

    setBusy(true);
    try {
      const encrypted = await encryption.encryptRoomData(
        roomId,
        newMessage.trim()
      );
      await addDoc(chatRef, {
        encryptedMessage: encrypted,
        senderId: user.uid,
        createdAt: serverTimestamp(),
      });
      setNewMessage("");
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setBusy(false);
    }
  };

  if (!assignment) return null;

  return (
    <div className="glass-panel border border-accent/30 p-6 rounded-2xl bg-slate-900/40 backdrop-blur-xl shadow-xl">
      <h3 className="mb-4 text-xl font-bold text-white tracking-wide">
        Anonymous Chat
      </h3>

      {/* Chat Box */}
      <div className="relative mb-4 max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/40 p-4 shadow-inner">
        {/* Gradient overlays */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-slate-950/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-slate-950/80 to-transparent" />

        {messages.length === 0 ? (
          <p className="text-center text-sm text-white/50">
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.map((msg, index) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className={`mb-2 flex ${
                msg.senderId === user.uid ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`rounded-xl px-4 py-2 max-w-[75%] text-sm shadow-lg transition ${
                  msg.senderId === user.uid
                    ? "bg-accent/30 border border-accent/40 text-white shadow-accent/20"
                    : "bg-white/10 border border-white/10 text-white/90"
                }`}
              >
                {msg.text}
              </div>
            </motion.div>
          ))
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <form onSubmit={handleSend} className="flex gap-3">
        <input
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-white placeholder:text-white/40 focus:border-accent focus:ring-1 focus:ring-accent/50 focus:outline-none transition"
          maxLength={500}
        />

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="submit"
          disabled={busy || !newMessage.trim()}
          className="btn-primary rounded-xl px-5 py-2 shadow-lg text-sm font-semibold"
        >
          Send
        </motion.button>
      </form>
    </div>
  );
}
