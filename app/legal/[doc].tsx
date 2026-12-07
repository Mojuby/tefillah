import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '@/components/ui/app-text';
import { WebView } from 'react-native-webview';

import { SafeAreaView } from 'react-native-safe-area-context';

const PRIVACY_POLICY_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 15px;
      line-height: 1.7;
      color: #222;
      background: #fff;
      padding: 24px 20px 60px;
      max-width: 720px;
      margin: 0 auto;
    }
    h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; }
    h2 { font-size: 17px; font-weight: 700; margin-top: 32px; margin-bottom: 8px; }
    h3 { font-size: 15px; font-weight: 600; margin-top: 20px; margin-bottom: 6px; }
    p { margin-bottom: 12px; }
    ul { padding-left: 20px; margin-bottom: 12px; }
    li { margin-bottom: 6px; }
    .meta { font-size: 13px; color: #888; margin-bottom: 32px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 14px; }
    th { text-align: left; padding: 8px 10px; background: #f5f5f5; border: 1px solid #e0e0e0; font-weight: 600; }
    td { padding: 8px 10px; border: 1px solid #e0e0e0; }
    a { color: #000; }
  </style>
</head>
<body>
  <h1>Privacy Policy</h1>
  <p class="meta">Effective Date: March 16, 2026 &nbsp;·&nbsp; Last Updated: March 16, 2026</p>

  <h2>1. Introduction</h2>
  <p>Welcome to Tefillah ("we", "our", or "us"). Tefillah is a mobile application designed to help Christians build and maintain a consistent prayer life. We are committed to protecting your personal information and your right to privacy.</p>
  <p>This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application. Please read this policy carefully. If you disagree with its terms, please discontinue use of the app.</p>

  <h2>2. Who We Are</h2>
  <p>Tefillah is operated as an independent mobile application based in Nigeria. For questions about this policy, contact us at: <a href="mailto:hello.prayerlife@gmail.com">hello.prayerlife@gmail.com</a></p>

  <h2>3. Information We Collect</h2>
  <h3>3.1 Information You Provide Directly</h3>
  <ul>
    <li><strong>Account information:</strong> Your email address and display name when you create an account.</li>
    <li><strong>Location information:</strong> Your country, state or region, and timezone, selected manually. We do not collect GPS or precise device location.</li>
    <li><strong>Prayer session data:</strong> Records of your prayer sessions including start time, end time, and duration.</li>
    <li><strong>Prayer Circle data:</strong> Circle names, membership, and nudge activity between members.</li>
    <li><strong>Goal data:</strong> Your self-set daily and weekly prayer goals.</li>
    <li><strong>Reminder preferences:</strong> Times and days you choose to receive prayer reminders.</li>
  </ul>

  <h3>3.2 Payment Information</h3>
  <p>When you make a voluntary donation, payment is processed by <strong>Paystack</strong> on its own secure page. We do not collect, store, or have access to your card or bank account details. Paystack shares with us a record of the donation, such as the amount, currency, date, and the name and email address you enter on the payment page.</p>

  <h3>3.3 Information Collected Automatically</h3>
  <ul>
    <li><strong>Notification tokens:</strong> If you allow notifications, we store a device push notification token so that nudges from your Prayer Circle members can reach you. Prayer reminders are scheduled on your device.</li>
    <li><strong>Usage data:</strong> Basic app usage information may be collected by our infrastructure provider (Supabase) for operating the service.</li>
  </ul>

  <h3>3.4 Information We Do NOT Collect</h3>
  <ul>
    <li>We do not collect GPS or precise real-time location data.</li>
    <li>We do not record, store, or access the content of your prayers.</li>
    <li>We do not collect biometric data.</li>
    <li>We do not track your activity across other apps or websites.</li>
    <li>We do not sell your data to advertisers or third parties.</li>
  </ul>

  <h2>4. How We Use Your Information</h2>
  <ul>
    <li>Create and manage your account</li>
    <li>Operate and deliver the core features of the app</li>
    <li>Send prayer reminder notifications you have scheduled</li>
    <li>Calculate your prayer streaks, weekly progress, and goal completion</li>
    <li>Display your activity to Prayer Circle members (prayer status only)</li>
    <li>Improve the app based on aggregated, anonymised usage patterns</li>
    <li>Respond to your support inquiries</li>
    <li>Comply with applicable legal obligations</li>
  </ul>

  <h2>5. How We Share Your Information</h2>
  <h3>5.1 Within Your Prayer Circle</h3>
  <p>Other circle members can see your display name and whether you have prayed today. They cannot see your prayer duration, session content, or any other personal details.</p>

  <h3>5.2 Third-Party Service Providers</h3>
  <table>
    <tr><th>Provider</th><th>Purpose</th></tr>
    <tr><td>Supabase</td><td>Database, authentication, and backend infrastructure</td></tr>
    <tr><td>Paystack</td><td>Payment processing for donations</td></tr>
    <tr><td>Apple / Google</td><td>Push notification delivery</td></tr>
  </table>

  <h3>5.3 Legal Requirements</h3>
  <p>We may disclose your information if required by law, court order, or governmental authority.</p>

  <h3>5.4 Business Transfer</h3>
  <p>If Tefillah is acquired or its assets transferred, your information may be transferred. We will notify you before your data becomes subject to a different privacy policy.</p>

  <h2>6. Data Retention</h2>
  <p>We retain your personal information for as long as your account is active. You can delete your account at any time in the app under Me &rarr; Settings &rarr; Delete account, which immediately and permanently deletes your account, profile, prayer sessions, goals, reminders, circle memberships, nudges and push tokens (circles you own are transferred to the longest-standing member). You can also request deletion by contacting hello.prayerlife@gmail.com; we will process such requests within 30 days.</p>

  <h2>7. Data Security</h2>
  <p>We implement appropriate technical measures including encrypted data transmission (HTTPS/TLS), secure authentication, and row-level security on our database. No method of internet transmission is 100% secure.</p>

  <h2>8. Children's Privacy</h2>
  <p>Tefillah is not directed at children under 13. We do not knowingly collect information from children under 13. Contact us at hello.prayerlife@gmail.com if you believe we may have done so.</p>

  <h2>9. Your Rights</h2>
  <p>You may have the right to access, correct, delete, or port your personal data. Contact us at hello.prayerlife@gmail.com. We will respond within 30 days.</p>
  <p><strong>Nigerian users:</strong> Your rights are governed by the Nigeria Data Protection Act 2023 (NDPA) and the Nigeria Data Protection Regulation (NDPR).</p>
  <p><strong>EEA/UK users:</strong> Your rights are governed by the GDPR or UK GDPR respectively.</p>

  <h2>10. International Data Transfers</h2>
  <p>Your information may be processed in countries other than Nigeria where our service providers operate. We take steps to ensure such transfers comply with applicable data protection laws.</p>

  <h2>11. Push Notifications</h2>
  <p>You can disable notifications at any time through your device settings or within the app under Settings → Prayer Reminders.</p>

  <h2>12. Changes to This Policy</h2>
  <p>We will notify you of significant changes by updating the "Last Updated" date and, where appropriate, by in-app notification or email.</p>

  <h2>13. Contact Us</h2>
  <p>Email: <a href="mailto:hello.prayerlife@gmail.com">hello.prayerlife@gmail.com</a><br/>App: Tefillah<br/>Location: Nigeria</p>
</body>
</html>`;

const TERMS_OF_SERVICE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Terms of Service</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 15px;
      line-height: 1.7;
      color: #222;
      background: #fff;
      padding: 24px 20px 60px;
      max-width: 720px;
      margin: 0 auto;
    }
    h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; }
    h2 { font-size: 17px; font-weight: 700; margin-top: 32px; margin-bottom: 8px; }
    p { margin-bottom: 12px; }
    ul { padding-left: 20px; margin-bottom: 12px; }
    li { margin-bottom: 6px; }
    .meta { font-size: 13px; color: #888; margin-bottom: 32px; }
    a { color: #000; }
  </style>
</head>
<body>
  <h1>Terms of Service</h1>
  <p class="meta">Effective Date: March 16, 2026 &nbsp;·&nbsp; Last Updated: March 16, 2026</p>

  <h2>1. Agreement to Terms</h2>
  <p>By downloading, installing, or using the Tefillah mobile application ("App", "Service"), you agree to be bound by these Terms of Service. If you do not agree, do not use the App.</p>

  <h2>2. Description of Service</h2>
  <p>Tefillah is a mobile application that helps Christians build a consistent prayer life through a prayer timer, activity tracking, prayer goals, Prayer Circles, and optional reminders. The app is free to use. Donations are entirely voluntary and do not unlock features or provide any advantage.</p>

  <h2>3. Eligibility</h2>
  <p>You must be at least 13 years of age to use Tefillah. If you are between 13 and 18, your parent or legal guardian must have reviewed and agreed to these Terms.</p>

  <h2>4. Account Registration</h2>
  <p>You agree to provide accurate information, keep your credentials confidential, notify us promptly of any unauthorised access at hello.prayerlife@gmail.com, and be responsible for all activity under your account.</p>

  <h2>5. Acceptable Use</h2>
  <p>You must NOT:</p>
  <ul>
    <li>Use the app to harass, abuse, or harm other users</li>
    <li>Attempt to gain unauthorised access to any part of the app or its infrastructure</li>
    <li>Reverse engineer, decompile, or disassemble any part of the app</li>
    <li>Use automated tools to scrape or extract data from the app</li>
    <li>Impersonate another person or entity</li>
    <li>Upload or transmit any malicious code or content</li>
    <li>Use the app for any commercial purpose without our written consent</li>
  </ul>

  <h2>6. Prayer Circles</h2>
  <p>When you join or create a Prayer Circle, your display name and daily prayer status are visible to other members. Circle invites expire after 48 hours. Circles are limited to 10 members. You are solely responsible for the circles you create and the members you invite.</p>

  <h2>7. Donations</h2>
  <p>Donations are voluntary and non-refundable except where required by law. Donations do not grant additional rights or features. Payment processing is handled by Paystack and is subject to its terms.</p>

  <h2>8. Intellectual Property</h2>
  <p>All content, features, and functionality of Tefillah are owned by Tefillah and protected by applicable intellectual property laws. You are granted a limited, non-exclusive, non-transferable, revocable licence to use the app for personal, non-commercial purposes.</p>

  <h2>9. Privacy</h2>
  <p>Your use of Tefillah is governed by our Privacy Policy, incorporated into these Terms by reference.</p>

  <h2>10. Disclaimers</h2>
  <p>THE APP IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. Tefillah is a productivity and spiritual accountability tool and does not constitute pastoral, counselling, or religious guidance.</p>

  <h2>11. Limitation of Liability</h2>
  <p>TO THE MAXIMUM EXTENT PERMITTED BY LAW, TEFILLAH SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES. OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT YOU HAVE PAID IN DONATIONS IN THE TWELVE MONTHS PRECEDING THE CLAIM, OR NGN 5,000, WHICHEVER IS GREATER.</p>

  <h2>12. Indemnification</h2>
  <p>You agree to indemnify and hold harmless Tefillah and its operators from any claims, liabilities, damages, and expenses arising from your violation of these Terms or use of the app.</p>

  <h2>13. Termination</h2>
  <p>We may suspend or terminate your account at any time for conduct that violates these Terms. You may delete your account at any time in the app under Me &rarr; Settings &rarr; Delete account, or by contacting hello.prayerlife@gmail.com.</p>

  <h2>14. Changes to Terms</h2>
  <p>We may modify these Terms at any time. Your continued use of the app after changes take effect constitutes acceptance of the revised Terms.</p>

  <h2>15. Governing Law</h2>
  <p>These Terms are governed by the laws of the Federal Republic of Nigeria. Any disputes shall be subject to the exclusive jurisdiction of the courts of Nigeria.</p>

  <h2>16. Contact Us</h2>
  <p>Email: <a href="mailto:hello.prayerlife@gmail.com">hello.prayerlife@gmail.com</a><br/>App: Tefillah<br/>Location: Nigeria</p>
</body>
</html>`;

const DOCS: Record<string, { title: string; html: string }> = {
  privacy: { title: 'Privacy Policy', html: PRIVACY_POLICY_HTML },
  terms: { title: 'Terms of Service', html: TERMS_OF_SERVICE_HTML },
};

export default function LegalDocScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const router = useRouter();
  const docConfig = DOCS[doc ?? ''];

  if (!docConfig) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <Text>Document not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{docConfig.title}</Text>
        <View style={{ width: 60 }} />
      </View>

      <WebView
        source={{ html: docConfig.html }}
        style={styles.webview}
        originWhitelist={['*']}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backText: { fontSize: 16, color: '#666', width: 60 },
  title: { fontSize: 16, fontWeight: '700', textAlign: 'center', flex: 1 },
  webview: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});