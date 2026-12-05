import React from 'react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-black text-white p-8 md:p-16 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <h1 className="text-4xl font-bold tracking-tight mb-4">Privacy Policy</h1>
        <p className="text-gray-400">Last Updated: August 2026</p>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">1. Information We Collect</h2>
          <p className="text-gray-300 leading-relaxed">
            When you use the Maya application, we collect information you provide directly to us, including voice input, text queries, and account details. We also automatically collect certain technical information about your device and usage patterns.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">2. How We Use Your Information</h2>
          <p className="text-gray-300 leading-relaxed">
            We use the collected information to:
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Provide, maintain, and improve the Maya service.</li>
              <li>Generate dynamic, personalized AI responses.</li>
              <li>Ensure the security and integrity of our platform.</li>
              <li>Communicate with you regarding updates or support.</li>
            </ul>
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">3. Data Security & Encryption</h2>
          <p className="text-gray-300 leading-relaxed">
            Your privacy is our priority. We implement Strict Content Security Policies (CSP), encrypt personal insights at rest, and use secure WebRTC/WebSocket channels for real-time communication. We proactively redact Personally Identifiable Information (PII) before processing data through LLMs.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">4. Data Sharing and Third Parties</h2>
          <p className="text-gray-300 leading-relaxed">
            We do not sell your personal data. We may share necessary data with trusted third-party service providers (such as hosting and AI inference APIs) solely for the purpose of operating the Service. All third parties are bound by strict confidentiality agreements.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">5. Your Rights</h2>
          <p className="text-gray-300 leading-relaxed">
            You have the right to access, update, or delete your personal information at any time. You can export your data directly from the application settings or request deletion by contacting our support team.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">6. Changes to This Policy</h2>
          <p className="text-gray-300 leading-relaxed">
            We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date.
          </p>
        </section>

        <div className="pt-8 border-t border-gray-800">
          <p className="text-sm text-gray-500">
            For privacy-related inquiries, please contact privacy@sentaient.com.
          </p>
        </div>
      </div>
    </div>
  );
}
