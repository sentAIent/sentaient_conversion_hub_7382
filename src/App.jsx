import React, { useEffect } from "react";
import ProjectRoutes from "./Routes";
import { PassportProvider } from "./context/PassportContext";
import GlobalToastHost from "./components/ui/GlobalToastHost";
import GlobalCustomCursor from "./components/ui/GlobalCustomCursor";
import { applyLocaleAndDirection } from "./utils/i18n";

function App() {
  useEffect(() => {
    applyLocaleAndDirection();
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
