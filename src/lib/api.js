import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { httpsCallable } from "firebase/functions";
import emailjs from "@emailjs/browser";

import { storage, functions } from "./firebaseClient";
import { fromBase64String } from "./cryptoHelpers";

export const sendDareEmail = async ({ toEmail, message, subject, senderDisplayName, roomName }) => {
  try {
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      throw new Error("EmailJS configuration missing. Please set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY in your .env file");
    }

    const templateParams = {
      to_email: toEmail,
      to_name: "Secret Santa Participant",
      message: message,
      subject: subject,
      sender_display_name: senderDisplayName,
      room_name: roomName,
    };

    console.log("📧 Sending dare email:", {
      to: toEmail,
      subject: subject,
      serviceId,
      templateId
    });

    const response = await emailjs.send(serviceId, templateId, templateParams, publicKey);
    return { success: true, message: "Email sent successfully", response };
  } catch (error) {
    console.error("EmailJS error:", error);
    throw new Error(error.text || error.message || "Failed to send dare email");
  }
};

export const sendDareViaCloud = async (data) => {
  try {
    const sendDare = httpsCallable(functions, 'sendDare');
    const result = await sendDare(data);
    return result.data;
  } catch (error) {
    console.error("Cloud Function error:", error);
    throw new Error(error.message || "Failed to send email via Cloud Function");
  }
};

export const uploadEncryptedAvatar = async ({ uid, roomId, payload }) => {
  const bytes = await fromBase64String(payload.ciphertext);
  const blob = new Blob([bytes], { type: "application/octet-stream" });
  const objectRef = ref(storage, `avatars/${uid}/${roomId ?? "global"}.bin`);
  await uploadBytes(objectRef, blob, {
    contentType: "application/octet-stream",
    metadata: { iv: payload.iv },
  });
  return getDownloadURL(objectRef);
};