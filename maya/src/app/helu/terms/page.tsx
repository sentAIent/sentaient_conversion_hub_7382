import React from 'react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-black text-white p-8 md:p-16 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <h1 className="text-4xl font-bold tracking-tight mb-4">Terms of Service</h1>
        <p className="text-gray-400">Last Updated: August 2026</p>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">1. Acceptance of Terms</h2>
          <p className="text-gray-300 leading-relaxed">
            By accessing or using the Maya application ("Service"), you agree to be bound by these Terms of Service. If you disagree with any part of the terms, you may not access the Service.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">2. Use of Service</h2>
          <p className="text-gray-300 leading-relaxed">
            You must not use the Service for any illegal or unauthorized purpose. You must not, in the use of the Service, violate any laws in your jurisdiction (including but not limited to copyright or trademark laws).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">3. User Content and AI Interactions</h2>
          <p className="text-gray-300 leading-relaxed">
            The Service utilizes artificial intelligence to generate responses and dynamic avatars. You understand that the AI-generated content is provided "as is" and Maya Studio does not guarantee the accuracy, completeness, or usefulness of any AI responses. You are solely responsible for the inputs you provide to the Service.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">4. Privacy and Data Security</h2>
          <p className="text-gray-300 leading-relaxed">
            Your use of the Service is also governed by our Privacy Policy. We employ industry-standard security measures, including end-to-end encryption for stored insights and strict access controls.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">5. Modifications to the Service and Prices</h2>
          <p className="text-gray-300 leading-relaxed">
            Maya Studio reserves the right at any time to modify or discontinue the Service (or any part or content thereof) without notice at any time. Prices of all Services are subject to change.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">6. Limitation of Liability</h2>
          <p className="text-gray-300 leading-relaxed">
            In no event shall Maya Studio, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the Service.
          </p>
        </section>

        <div className="pt-8 border-t border-gray-800">
          <p className="text-sm text-gray-500">
            For any questions regarding these Terms, please contact support@sentaient.com.
          </p>
        </div>
      </div>
    </div>
  );
}
