# SecretSanta 🎁

A full-featured, end-to-end encrypted Secret Santa web application built with React, Firebase, and client-side encryption. All meaningful data stored in Firebase (Firestore, Storage) is **client-side encrypted** so the Firebase project owner cannot read user data.

## Features

- 🔐 **End-to-End Encryption**: All wishlists, assignments, chat messages, and profile data are encrypted client-side using libsodium
- 🔑 **Asymmetric Key Management**: Each user generates a keypair; private keys are encrypted with password-derived keys (PBKDF2 250k iterations)
- 🎯 **Room Management**: Host or join rooms with unique codes; support for multiple rooms per user
- 🎲 **Secure Draw Algorithm**: Derangement algorithm ensures no one gets themselves; automatic retry with validation
- 🎨 **Beautiful UI**: Tailwind CSS with glassmorphic design, Framer Motion animations, and confetti celebrations
- 📧 **Dare Emails**: Send anonymous dares to partners via EmailJS (client-side email service)
- 💬 **Anonymous Chat**: Encrypted per-pair chat between Secret Santa partners
- 📸 **Profile Pictures**: Encrypted image uploads to Firebase Storage
- ⏰ **Countdown Auto-Start**: Set a future date/time for automatic draw start
- 📱 **Fully Responsive**: Mobile-first design that works on all devices

## Architecture & Security

### Encryption Flow

1. **User Registration**:
   - Generate libsodium keypair (public/private)
   - Derive symmetric key from password via PBKDF2 (250k iterations, SHA-256)
   - Encrypt private key with derived key
   - Store encrypted private key + public key in Firestore

2. **Room Creation**:
   - Generate random symmetric room key (32 bytes)
   - Encrypt room key for each participant using their public key (sealed box)
   - Store encrypted room key per participant in `roomKeySeals`
   - All room data (wishlists, metadata) encrypted with room key

3. **Assignment Distribution**:
   - Host computes derangement (no self-assignment)
   - Each assignment encrypted with recipient's public key
   - Only the intended recipient can decrypt their partner info

4. **Data Storage**:
   - Firestore stores only ciphertext
   - Profile images encrypted before upload to Storage
   - Chat messages encrypted with room key

### Security Limitations

⚠️ **Password Reset Warning**: If a user resets their password via Firebase Auth, they will **lose access to their encrypted private key** because it's encrypted with a password-derived key. Users should:
- Export/backup their private key before password reset
- Use a password manager to avoid resets
- Consider implementing a key recovery flow (future enhancement)

⚠️ **Email Delivery**: When sending dares, EmailJS receives plaintext email content at send time. This is necessary for email delivery. The client decrypts partner email from encrypted assignment before calling EmailJS. EmailJS API keys are public (designed for client-side use), so use EmailJS's built-in rate limiting and security features.

## Tech Stack

- **Frontend**: React 19, Vite, React Router, Tailwind CSS, Framer Motion
- **Backend**: Firebase (Auth, Firestore, Storage, Functions)
- **Encryption**: libsodium-wrappers, Web Crypto API
- **Email**: EmailJS (@emailjs/browser - client-side email service)
- **Testing**: Vitest, React Testing Library
- **Deployment**: Firebase Hosting (or Vercel)

## Setup Instructions

### Prerequisites

- Node.js 20+ and npm
- Firebase account and project
- EmailJS account (free tier available - for email functionality)

### 1. Clone and Install

```bash
cd secret-santa
npm install
```

### 2. Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication (Email/Password)
3. Create Firestore database (start in test mode, then deploy rules)
4. Enable Storage
5. Get your Firebase config from Project Settings → General → Your apps

### 3. EmailJS Setup

1. Create a free account at [EmailJS](https://www.emailjs.com/)
2. Create an Email Service (Gmail, Outlook, or custom SMTP)
3. Create an Email Template with these variables:
   - `{{to_email}}` - Recipient email
   - `{{to_name}}` - Recipient name
   - `{{message}}` - Dare message
   - `{{subject}}` - Email subject
   - `{{sender_display_name}}` - Sender name
   - `{{room_name}}` - Room name
4. Get your Service ID, Template ID, and Public Key from EmailJS dashboard

### 4. Environment Variables

Create a `.env` file in the root directory:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# EmailJS Configuration
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_EMAILJS_PUBLIC_KEY=your_public_key
```

### 5. Deploy Firestore Rules and Indexes

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 6. Run Locally

```bash
npm run dev
```

Visit `http://localhost:5173`

## Development

### Run Tests

```bash
npm test
```

### Run Tests with UI

```bash
npm run test:ui
```

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Deployment

### Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

### Vercel

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push

**Note**: For Vercel, ensure all `VITE_*` environment variables are set in the Vercel project settings.

## Project Structure

```
secret-santa/
├── src/
│   ├── components/       # React components
│   │   ├── AuthForm.jsx
│   │   ├── Chat.jsx
│   │   ├── DareModal.jsx
│   │   ├── DrawAnimation.jsx
│   │   ├── HostLobby.jsx
│   │   ├── LoadingScreen.jsx
│   │   ├── Notifications.jsx
│   │   ├── PartnerView.jsx
│   │   ├── Profile.jsx
│   │   └── WishlistEditor.jsx
│   ├── hooks/           # Custom React hooks
│   │   ├── useAuth.jsx
│   │   ├── useEncryption.jsx
│   │   └── useRoom.jsx
│   ├── lib/             # Utilities
│   │   ├── api.js
│   │   ├── cryptoHelpers.js
│   │   └── firebaseClient.js
│   ├── pages/           # Page components
│   │   ├── Home.jsx
│   │   ├── HostCreate.jsx
│   │   ├── JoinRoom.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   └── Room.jsx
│   ├── routes/          # Routing
│   │   └── AppRouter.jsx
│   ├── styles/          # Styles
│   │   └── tailwind.css
│   └── tests/           # Tests
│       ├── cryptoHelpers.test.js
│       └── derangement.test.js
├── functions/          # Cloud Functions
│   ├── index.js
│   └── package.json
├── firebase.json       # Firebase config
├── firestore.rules     # Firestore security rules
├── storage.rules       # Storage security rules
└── tailwind.config.js  # Tailwind config
```

## Usage Guide

### For Hosts

1. **Register/Login**: Create an account or sign in
2. **Create Room**: Click "Host a room", enter group name, choose host mode (playing or organizing only)
3. **Set Countdown** (optional): Set a future date/time for auto-start
4. **Share Room Code**: Share the generated room code with participants
5. **Start Draw**: Once participants join, click "Start the Draw" (or wait for auto-start)

### For Participants

1. **Register/Login**: Create an account or sign in
2. **Join Room**: Click "Join with a code", enter the room code
3. **Add Wishlist**: Enter up to 5 wishlist items
4. **Wait for Draw**: Once host starts, see your partner assignment with animation
5. **Send Dares**: Use "Send a Dare" to send anonymous messages via email
6. **Chat**: Use the anonymous chat to communicate with your partner

## Testing

The project includes unit tests for:
- Crypto helpers (encrypt/decrypt round-trips)
- Derangement algorithm validation

Run tests with:
```bash
npm test
```

## Security Best Practices

1. **Password Management**: Use a strong, unique password. Consider a password manager.
2. **Private Key Backup**: Export your private key before any password changes (future feature).
3. **Room Codes**: Share room codes securely (not in public channels).
4. **HTTPS Only**: Always use HTTPS in production.
5. **Firestore Rules**: Review and customize Firestore rules for your use case.

## Troubleshooting

### "Room key not available"
- Ensure you've joined the room and the host has distributed the room key
- Try refreshing the page

### "Failed to decrypt"
- Verify you're using the correct password
- Check that your private key is properly unlocked

### Email not sending
- Verify SendGrid API key is configured in Functions config
- Check Functions logs: `firebase functions:log`

### Build errors
- Ensure all environment variables are set
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`

## Contributing

This is a complete implementation. To extend:

1. Add key export/import for password recovery
2. Implement room key rotation
3. Add email invite functionality
4. Support for group chat (beyond pair chat)
5. Mobile app (React Native)

## License

MIT License - feel free to use this project for your Secret Santa events!

## Demo Account

For testing, create accounts with:
- Email: `test@example.com`
- Password: `TestPassword123!` (or any strong password)

**Note**: Use throwaway/test credentials only. Never use production credentials in demos.

---

Built with ❤️ for secure, fun Secret Santa exchanges.
