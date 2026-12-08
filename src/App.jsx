import React, { useEffect } from "react";
import ProjectRoutes from "./Routes";
import { PassportProvider } from "./context/PassportContext";
import GlobalToastHost from "./components/ui/GlobalToastHost";
import { applyLocaleAndDirection } from "./utils/i18n";

function App() {
  useEffect(() => {
    applyLocaleAndDirection();
  }, []);

  return (
    <PassportProvider>
      <ProjectRoutes />
      <GlobalToastHost />
    </PassportProvider>
  );
}

export default App;
