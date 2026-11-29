import React, { useEffect } from "react";
import ProjectRoutes from "./Routes";
import { PassportProvider } from "./context/PassportContext";
import { applyLocaleAndDirection } from "./utils/i18n";

function App() {
  useEffect(() => {
    applyLocaleAndDirection();
  }, []);

  return (
    <PassportProvider>
      <ProjectRoutes />
    </PassportProvider>
  );
}

export default App;
