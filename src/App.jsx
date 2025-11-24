import { Suspense } from "react";

import LoadingScreen from "./components/LoadingScreen.jsx";
import Notifications from "./components/Notifications.jsx";
import { AuthProvider } from "./hooks/useAuth.jsx";
import { EncryptionProvider } from "./hooks/useEncryption.jsx";
import { RoomProvider } from "./hooks/useRoom.jsx";
import AppRouter from "./routes/AppRouter.jsx";

export default function App() {
  return (
    <AuthProvider>
      <EncryptionProvider>
        <RoomProvider>
          <Suspense fallback={<LoadingScreen />}>
            <AppRouter />
          </Suspense>
          <Notifications />
        </RoomProvider>
      </EncryptionProvider>
    </AuthProvider>
  );
}