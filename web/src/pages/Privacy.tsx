import { Link } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/landing/PublicChrome';
import { usePageMeta } from '../lib/usePageMeta';

export default function Privacy() {
  usePageMeta({ title: 'Privacy policy and data protection · Auvryn', description: 'How Auvryn collects, uses and protects your data.', path: '/privacy' });
  return (
    <div className="min-h-screen bg-app text-main font-sans selection:bg-accent/30 selection:text-main ">
      <PublicHeader />

      <div className="pt-14 px-5 sm:px-8 max-w-3xl mx-auto">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.02em] mb-2">Privacy Policy</h1>
        
        <p className="text-muted text-sm mb-10">Last Updated: September 27, 2026</p>

        <article className="max-w-none text-sm leading-relaxed text-muted space-y-8 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_p+p]:mt-3">
          <section>
            <h2 className="text-main">1. Introduction</h2>
            <p>Welcome to AUVRYN. We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information about you when you use the AUVRYN web platform and mobile applications.</p>
          </section>

          <section>
            <h2 className="text-main">2. Scope of This Privacy Policy</h2>
            <p>This policy applies to all AUVRYN services, including the web application and the Expo/React Native mobile applications available for Android and iOS.</p>
          </section>

          <section>
            <h2 className="text-main">3. Information We Collect</h2>
            <p>We collect information you provide directly to us when you create an account, update your profile, participate in interactive features, or communicate with us.</p>
          </section>

          <section>
            <h2 className="text-main">4. Account Information</h2>
            <p>We collect your name, email address, password, and organizational affiliation to provide access to our services.</p>
          </section>

          <section>
            <h2 className="text-main">5. Google Sign-In</h2>
            <p>When a user signs in with Google, AUVRYN may receive basic Google Account information such as name, email address, profile image, and Google account identifier, depending on permissions granted by the user.</p>
          </section>

          <section>
            <h2 className="text-main">6. Google API Data Usage</h2>
            <p>AUVRYN accesses only basic authentication data (openid, email, profile) from Google. This data is used exclusively for authenticating you and creating your AUVRYN account profile. We do not access, store, or share other Google API data (like Gmail or Drive).</p>
          </section>

          <section>
            <h2 className="text-main">7. Organization and Workspace Data</h2>
            <p>We store data regarding your roles, departments, and actions within AUVRYN workspaces for auditing and access control purposes.</p>
          </section>

          <section>
            <h2 className="text-main">8. Project and Task Data</h2>
            <p>Information related to projects, tasks, comments, and statuses are stored securely to provide project management capabilities.</p>
          </section>

          <section>
            <h2 className="text-main">9. Files and Uploaded Content</h2>
            <p>Files uploaded to AUVRYN are securely stored in our cloud infrastructure (Supabase). Access to these files is strictly governed by organization permissions.</p>
          </section>

          <section>
            <h2 className="text-main">10. Client Data</h2>
            <p>Data associated with clients managed within your AUVRYN workspaces is processed exclusively to provide CRM and billing functionalities.</p>
          </section>

          <section>
            <h2 className="text-main">11. Meetings and Communication</h2>
            <p>We facilitate audio and video communications. We do not secretly record meetings. If a meeting recording feature is utilized by your organization, participants will be notified.</p>
          </section>

          <section>
            <h2 className="text-main">12. Mobile Device Information</h2>
            <p>When using our mobile app, we may collect device models, operating system versions, and unique device identifiers to optimize performance and deliver notifications.</p>
          </section>

          <section>
            <h2 className="text-main">13. Push Notifications</h2>
            <p>If you opt-in, we use Firebase/Expo push notifications. We process push notification tokens to deliver relevant alerts (e.g., chat messages, task assignments). You can disable these at any time.</p>
          </section>

          <section>
            <h2 className="text-main">14. Camera and Microphone Permissions</h2>
            <p><strong>Camera:</strong> Used when you choose to participate in video functionality or scan documents.</p>
            <p><strong>Microphone:</strong> Used when you choose to participate in audio/voice functionality.</p>
            <p>These permissions are strictly optional and accessed only when you actively use these features.</p>
          </section>

          <section>
            <h2 className="text-main">15. Local Device Storage</h2>
            <p>We may store authentication tokens and cached data locally on your device to improve app performance and maintain session states.</p>
          </section>
          
          <section>
            <h2 className="text-main">16. Cookies and Web Authentication</h2>
            <p>Our web platform uses necessary cookies to manage authentication sessions and ensure secure access to protected routes.</p>
          </section>
          
          <section>
            <h2 className="text-main">17. Device Identifiers</h2>
            <p>We process device identifiers exclusively for security, session management, and delivering push notifications.</p>
          </section>
          
          <section>
            <h2 className="text-main">18. Technical and Diagnostic Information</h2>
            <p>We collect crash logs and performance metrics to identify bugs and improve the AUVRYN platform.</p>
          </section>
          
          <section>
            <h2 className="text-main">19. How We Use Information</h2>
            <p>We use the information we collect to provide, maintain, and improve AUVRYN, to process transactions, and to communicate with you regarding your account.</p>
          </section>

          <section>
            <h2 className="text-main">20. Data Storage</h2>
            <p>Your data is stored securely using Supabase infrastructure.</p>
          </section>

          <section>
            <h2 className="text-main">21. Data Security</h2>
            <p>We implement Row-Level Security (RLS) in our databases and encrypt data in transit and at rest to protect your information.</p>
          </section>

          <section>
            <h2 className="text-main">22. Data Sharing</h2>
            <p>We do not sell your personal data. We only share data with authorized third-party service providers necessary to operate our platform.</p>
          </section>

          <section>
            <h2 className="text-main">23. Third-Party Service Providers</h2>
            <p>We integrate with Supabase (Database/Auth), Google (OAuth), Vercel (Web Hosting), Expo (Mobile Services), and LiveKit (WebRTC). These providers process data under strict confidentiality agreements.</p>
          </section>
          
          <section>
            <h2 className="text-main">24. Data Retention</h2>
            <p>We retain your data for as long as your account is active or as needed to provide our services and comply with legal obligations.</p>
          </section>

          <section>
            <h2 className="text-main">25. Data Deletion</h2>
            <p>You may request the deletion of your personal data by contacting us or using in-app account deletion features.</p>
          </section>

          <section>
            <h2 className="text-main">26. User Rights</h2>
            <p>You have the right to access, update, or delete your personal information at any time.</p>
          </section>

          <section>
            <h2 className="text-main">27. Account Removal</h2>
            <p>Removing your account will anonymize or delete your personal identifiable information from our active databases.</p>
          </section>

          <section>
            <h2 className="text-main">28. Children's Privacy</h2>
            <p>AUVRYN is intended for professional use and is not directed at children under the age of 16.</p>
          </section>

          <section>
            <h2 className="text-main">29. International Processing</h2>
            <p>Your information may be transferred to and processed in countries other than your own, subject to appropriate security safeguards.</p>
          </section>

          <section>
            <h2 className="text-main">30. Changes to This Privacy Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.</p>
          </section>

          <section>
            <h2 className="text-main">31. Contact Information</h2>
            <p>If you have any questions about this Privacy Policy, please contact us at auvryn.support@gmail.com or visit our <Link to="/contact" className="text-accent hover:underline">Contact page</Link>.</p>
          </section>
        </article>
      </div>
      <div className="h-20" />
      <PublicFooter />
    </div>
  );
}
