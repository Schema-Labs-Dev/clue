import React from 'react';

export default function PrivacyPolicy() {
  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-[800px] mx-auto px-6 md:px-[116px] py-[120px] md:py-[160px]">
        <h1 className="font-[family-name:var(--font-bricolage)] font-semibold text-4xl md:text-5xl tracking-[-0.02em] text-black mb-2">
          Privacy Policy
        </h1>
        <p className="font-[family-name:var(--font-google-sans)] text-sm text-black/40 mb-12">
          Last updated: March 2026
        </p>

        {/* 1. Introduction */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          1. Introduction
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          Schema Labs (&ldquo;Company,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) operates Clue, an operating system for shared ownership of real-world assets, accessible at useclue.com (the &ldquo;Platform&rdquo;). We are committed to protecting your privacy and handling your personal data responsibly.
        </p>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          This Privacy Policy explains what information we collect, how we use it, how we share it, and what rights you have in relation to your data. By using the Platform, you consent to the practices described in this policy.
        </p>

        {/* 2. Information We Collect */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          2. Information We Collect
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We collect the following categories of information when you use the Platform:
        </p>
        <h3 className="font-[family-name:var(--font-bricolage)] font-medium text-lg tracking-[-0.02em] text-black mt-6 mb-3">
          Wallet &amp; Account Information
        </h3>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li>Blockchain wallet addresses connected through Privy authentication.</li>
          <li>Authentication session data managed by Privy, including login method and session tokens.</li>
        </ul>
        <h3 className="font-[family-name:var(--font-bricolage)] font-medium text-lg tracking-[-0.02em] text-black mt-6 mb-3">
          Identity Verification Data
        </h3>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li>Government-issued identity documents (passport, national ID, or driver&rsquo;s license) submitted during the KYC process through Didit.</li>
          <li>Biometric data including facial images captured during liveness detection and face-matching verification.</li>
          <li>AML screening results and verification status.</li>
        </ul>
        <h3 className="font-[family-name:var(--font-bricolage)] font-medium text-lg tracking-[-0.02em] text-black mt-6 mb-3">
          Usage Data
        </h3>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li>Device information (browser type, operating system, screen resolution).</li>
          <li>IP address and approximate geographic location.</li>
          <li>Pages visited, features used, and interactions with the Platform.</li>
          <li>Referral sources and navigation patterns.</li>
        </ul>

        {/* 3. How We Use Information */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          3. How We Use Information
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We use the information we collect for the following purposes:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Platform Operation:</strong> To authenticate users, process transactions, distribute payouts, and maintain the functionality of the Platform.</li>
          <li><strong>KYC &amp; Compliance:</strong> To verify your identity, screen against sanctions and watchlists, and record your verified status on-chain via the KYCRegistry smart contract as required by applicable regulations.</li>
          <li><strong>Security:</strong> To detect, investigate, and prevent fraudulent activity, unauthorized access, and other security threats.</li>
          <li><strong>Communication:</strong> To send you transaction confirmations, service updates, and important notices related to your account or the Platform.</li>
          <li><strong>Improvement:</strong> To analyze usage patterns and improve the Platform&rsquo;s features, performance, and user experience.</li>
          <li><strong>Legal Compliance:</strong> To comply with applicable laws, regulations, and legal processes.</li>
        </ul>

        {/* 4. KYC Data Handling */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          4. KYC Data Handling
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          Your identity verification data is handled with the highest level of care through a privacy-preserving architecture:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Didit Processing:</strong> Identity documents and biometric data are submitted directly to Didit, our identity verification partner. Didit processes this data to perform identity verification, liveness detection, face matching, and AML screening. Schema Labs does not directly handle or view your raw identity documents.</li>
          <li><strong>0G Encrypted Storage:</strong> Verified KYC data is stored using 0G&rsquo;s decentralized, encrypted storage infrastructure. This means your sensitive identity data is not held in a traditional centralized database, reducing the risk of data breaches.</li>
          <li><strong>On-Chain Status Only:</strong> The only information recorded on the blockchain is your wallet address, your verification status (approved or not), and the expiry date of that approval. No personal identity details are stored on-chain.</li>
          <li><strong>No Centralized Database:</strong> Schema Labs does not maintain a centralized database of identity documents or biometric data. Your raw verification data is processed by Didit and stored encrypted via 0G.</li>
        </ul>

        {/* 5. Blockchain Data */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          5. Blockchain Data
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          Certain data associated with your use of the Platform is recorded on the BNB Chain public blockchain. You should be aware of the following:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Public Nature:</strong> Wallet addresses, token balances, transaction histories, and KYC approval status are publicly visible on the blockchain and accessible through any blockchain explorer.</li>
          <li><strong>Immutability:</strong> Data recorded on the blockchain cannot be modified or deleted. Once a transaction is confirmed, it is permanently part of the public ledger.</li>
          <li><strong>Pseudonymity:</strong> While wallet addresses are public, they are pseudonymous and are not inherently linked to your real-world identity on the blockchain. However, the connection between your wallet and your verified identity exists within the Platform&rsquo;s KYC process.</li>
        </ul>

        {/* 6. Data Sharing */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          6. Data Sharing
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We share your information only in the following circumstances:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Didit:</strong> Identity documents and biometric data are shared with Didit for the purpose of KYC and AML verification.</li>
          <li><strong>0G:</strong> Encrypted KYC data is stored on 0G&rsquo;s decentralized storage network.</li>
          <li><strong>Privy:</strong> Wallet authentication and session data are managed by Privy.</li>
          <li><strong>BNB Chain:</strong> Transaction data, token balances, and KYC approval status are recorded on the public blockchain.</li>
          <li><strong>Legal Obligations:</strong> We may disclose information when required by law, regulation, legal process, or governmental request.</li>
          <li><strong>Protection of Rights:</strong> We may disclose information when we believe it is necessary to protect the rights, property, or safety of Schema Labs, our users, or the public.</li>
        </ul>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We do not sell your personal information to third parties. We do not share your data with advertisers.
        </p>

        {/* 7. Data Security */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          7. Data Security
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We implement appropriate technical and organizational measures to protect your data, including:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li>Encryption of data in transit using TLS/SSL protocols.</li>
          <li>Decentralized encrypted storage of sensitive identity data via 0G, eliminating single points of failure.</li>
          <li>Secure wallet-based authentication through Privy, with no storage of private keys by Schema Labs.</li>
          <li>Regular security assessments and monitoring of our backend infrastructure.</li>
          <li>Access controls limiting internal access to personal data on a need-to-know basis.</li>
        </ul>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          While we take reasonable steps to protect your information, no method of electronic storage or transmission is completely secure. We cannot guarantee absolute security.
        </p>

        {/* 8. Your Rights */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          8. Your Rights
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          Depending on your jurisdiction, you may have the following rights regarding your personal data:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Access:</strong> You may request a copy of the personal data we hold about you.</li>
          <li><strong>Correction:</strong> You may request that we correct inaccurate or incomplete personal data.</li>
          <li><strong>Deletion:</strong> You may request deletion of your personal data, subject to legal retention requirements. Note that data recorded on the blockchain cannot be deleted due to its immutable nature.</li>
          <li><strong>Portability:</strong> You may request your data in a structured, commonly used, machine-readable format.</li>
          <li><strong>Objection:</strong> You may object to the processing of your personal data in certain circumstances.</li>
          <li><strong>Withdrawal of Consent:</strong> Where processing is based on consent, you may withdraw your consent at any time without affecting the lawfulness of prior processing.</li>
        </ul>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          To exercise any of these rights, please contact us at hello@useclue.com. We will respond to your request within 30 days, or as required by applicable law.
        </p>

        {/* 9. Cookies & Analytics */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          9. Cookies &amp; Analytics
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          The Platform may use cookies and similar tracking technologies to enhance your experience. These include:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Essential Cookies:</strong> Required for Platform functionality, including authentication sessions and security features.</li>
          <li><strong>Analytics Cookies:</strong> Used to understand how users interact with the Platform, helping us improve performance and usability. These may be provided by third-party analytics services.</li>
        </ul>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          You can manage cookie preferences through your browser settings. Disabling essential cookies may affect the functionality of the Platform.
        </p>

        {/* 10. Third-Party Services */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          10. Third-Party Services
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          The Platform integrates with the following third-party services, each with their own privacy practices:
        </p>
        <ul className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 list-disc pl-6 mb-4 space-y-2">
          <li><strong>Privy:</strong> Provides wallet-based authentication and session management. Privy processes authentication data in accordance with their own privacy policy.</li>
          <li><strong>Didit:</strong> Handles identity verification, liveness detection, face matching, and AML screening. Didit processes identity documents and biometric data under their own data processing agreements.</li>
          <li><strong>0G:</strong> Provides decentralized, encrypted storage for verified KYC data. Data stored on 0G is encrypted and distributed across their network.</li>
          <li><strong>BNB Chain:</strong> The public blockchain on which all Platform transactions, token operations, and KYC status records are executed and stored permanently.</li>
        </ul>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We encourage you to review the privacy policies of these third-party services. Schema Labs is not responsible for the privacy practices of third-party providers.
        </p>

        {/* 11. Children's Privacy */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          11. Children&rsquo;s Privacy
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          The Platform is intended for users who are at least 18 years of age. We do not knowingly collect personal information from individuals under 18. If we become aware that we have collected personal data from a minor, we will take steps to delete that information promptly. If you believe that a minor has provided us with personal data, please contact us at hello@useclue.com.
        </p>

        {/* 12. Changes to This Policy */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          12. Changes to This Policy
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. When we make material changes, we will update the &ldquo;Last updated&rdquo; date at the top of this page and, where appropriate, notify you through the Platform or via email.
        </p>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          Your continued use of the Platform after any changes to this Privacy Policy constitutes your acceptance of the updated policy.
        </p>

        {/* 13. Contact */}
        <h2 className="font-[family-name:var(--font-bricolage)] font-medium text-2xl tracking-[-0.02em] text-black mt-12 mb-4">
          13. Contact
        </h2>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us at:
        </p>
        <p className="font-[family-name:var(--font-google-sans)] text-base leading-7 text-black/70 mb-4">
          <strong>Schema Labs</strong><br />
          Email:{' '}
          <a href="mailto:hello@useclue.com" className="text-black underline underline-offset-4 hover:opacity-70 transition-opacity">
            hello@useclue.com
          </a><br />
          Website:{' '}
          <a href="https://useclue.com" className="text-black underline underline-offset-4 hover:opacity-70 transition-opacity">
            useclue.com
          </a>
        </p>
      </div>
    </div>
  );
}
