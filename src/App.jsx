import React, { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import ProjectRoutes from "./Routes";
import { PassportProvider } from "./context/PassportContext";
import GlobalToastHost from "./components/ui/GlobalToastHost";
import GlobalCustomCursor from "./components/ui/GlobalCustomCursor";
import { applyLocaleAndDirection } from "./utils/i18n";
import { registerForPushNotifications } from "./services/pushNotifications";
import { applySafeModeDocumentClass } from "./utils/devicePerformance";

function App() {
  useEffect(() => {
    applySafeModeDocumentClass();
    applyLocaleAndDirection();
    if (Capacitor.isNativePlatform()) {
      registerForPushNotifications().catch(() => {});
    }
  }, []);

  return (
    <PassportProvider>
      <ProjectRoutes />
      <GlobalCustomCursor />
      <GlobalToastHost />
    </PassportProvider>
  );
}

export default App;
