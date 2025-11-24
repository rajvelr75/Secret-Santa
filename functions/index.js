const functions = require("firebase-functions");
const admin = require("firebase-admin");
const sgMail = require("@sendgrid/mail");

admin.initializeApp();

// Initialize SendGrid
const SENDGRID_API_KEY = functions.config().sendgrid?.api_key;
if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

/**
 * Cloud Function to send dare emails via SendGrid
 * Note: This function receives plaintext email content at send time.
 * The client decrypts partner email from encrypted assignment before calling this function.
 */
exports.sendDare = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
  }

  const { toEmail, message, subject, senderDisplayName, roomName } = data;

  // Validate input
  if (!toEmail || !message || !subject) {
    throw new functions.https.HttpsError("invalid-argument", "Missing required fields");
  }

  if (message.length > 250) {
    throw new functions.https.HttpsError("invalid-argument", "Message too long (max 250 chars)");
  }

  // If SendGrid is not configured, log and return success (for development)
  if (!SENDGRID_API_KEY) {
    console.warn("SendGrid API key not configured. Email would be sent to:", toEmail);
    console.log("Subject:", subject);
    console.log("Message:", message);
    return { success: true, message: "Email logged (SendGrid not configured)" };
  }

  try {
    const msg = {
      to: toEmail,
      from: functions.config().sendgrid?.from_email || "noreply@secretsanta.app",
      subject: subject,
      text: `Hello from ${roomName || "Secret Santa"}!\n\n${senderDisplayName || "Your Secret Santa"} sent you a dare:\n\n${message}\n\n---\nThis is an automated message from SecretSanta.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #C8553D;">🎁 Secret Santa Dare</h2>
          <p>Hello from <strong>${roomName || "Secret Santa"}</strong>!</p>
          <p><strong>${senderDisplayName || "Your Secret Santa"}</strong> sent you a dare:</p>
          <div style="background-color: #f6f7fb; border-left: 4px solid #C8553D; padding: 15px; margin: 20px 0;">
            <p style="font-size: 16px; line-height: 1.6;">${message.replace(/\n/g, "<br>")}</p>
          </div>
          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            This is an automated message from SecretSanta. Replies to this email are not monitored.
          </p>
        </div>
      `,
    };

    await sgMail.send(msg);
    return { success: true, message: "Email sent successfully" };
  } catch (error) {
    console.error("SendGrid error:", error);
    throw new functions.https.HttpsError("internal", "Failed to send email", error.message);
  }
});

