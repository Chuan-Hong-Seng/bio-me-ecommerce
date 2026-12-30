import type { Metadata } from "next";
import { PolicyPage, PolicySection } from "@/components/policy-page";
import { company, support } from "@/lib/store-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How BioMe Wellness collects, uses and protects your personal data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      current="/privacy"
      title="Privacy Policy"
      intro={`${company.name} (UEN ${company.uen}), ${company.address}, operates BioMe Wellness at biomewellness.co.`}
      facts={[
        { label: "Data Protection Officer", value: "Edwin Chia" },
        { label: "Contact", value: support.email },
        { label: "Personal data", value: "Not sold" },
      ]}
    >
      <PolicySection title="What we collect">
        <p>We collect your name, email, phone number, delivery address, order details, and account login details.</p>
      </PolicySection>
      <PolicySection title="How we use it">
        <p>
          We use this information to process and deliver your order, provide customer support, prevent fraud, and meet legal and accounting requirements. We do not sell
          your personal data.
        </p>
      </PolicySection>
      <PolicySection title="Who we share it with">
        <p>
          We share personal data only where needed to fulfil your order: with payment provider Stripe, with delivery partners, and with service providers who host the
          website and send order emails. We may also disclose data if required by law.
        </p>
      </PolicySection>
      <PolicySection title="Your choices">
        <p>
          You may ask to access or correct your personal data, or withdraw consent for uses that are not needed to complete an order, by contacting our Data Protection
          Officer at <a href={`mailto:${support.email}`}>{support.email}</a>. We will respond within a reasonable time.
        </p>
      </PolicySection>
      <PolicySection title="How long we keep it">
        <p>We keep order records for as long as needed for the purposes above, including tax and accounting requirements, and then delete or anonymise them.</p>
      </PolicySection>
      <PolicySection title="Contact">
        <p>
          Data Protection Officer: Edwin Chia, <a href={`mailto:${support.email}`}>{support.email}</a>
          <br />
          WhatsApp {support.whatsappDisplay}, {support.hours}.
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
