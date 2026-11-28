import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import PyramidOrderPortal from './pages/PyramidOrderPortal';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/pyramid/order" replace />} />
          <Route path="/pyramid/order" element={<PyramidOrderPortal />} />
          <Route path="/pyramid-order" element={<PyramidOrderPortal />} />
          <Route path="*" element={<PyramidOrderPortal />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
