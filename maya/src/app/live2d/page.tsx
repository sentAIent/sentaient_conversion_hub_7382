import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live2D Avatar | Maya",
  description: "Interact with our Live2D 2D Avatar",
};

export default function Live2DPage() {
  return (
    <div className="w-screen h-screen overflow-hidden bg-black flex flex-col">
      {/* 
        This iframe connects to the Open-LLM-VTuber backend which serves the 2D frontend.
        Ensure the sidecar service (start-vtuber-sandbox.sh) is running on port 8000.
      */}
      <iframe 
        src="http://localhost:8000" 
        className="w-full h-full border-none"
        allow="microphone; camera"
        title="Live2D VTuber"
      />
    </div>
  );
}
