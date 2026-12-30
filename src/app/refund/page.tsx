import type { Metadata } from "next";
import { PolicyPage, PolicySection } from "@/components/policy-page";
import { company } from "@/lib/store-config";

export const metadata: Metadata = {
  title: "Refund and Returns",
  description: "How BioMe Wellness handles damaged, wrong, and change-of-mind returns.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return (
    <PolicyPage
      current="/refund"
      title="Refund and Returns"
      intro={`${company.name} (UEN ${company.uen}) handles returns for orders placed on biomewellness.co.`}
      facts={[
        { label: "Damaged or wrong", value: "7 days, photo + order no." },
        { label: "Change of mind", value: "7 days, unused and unopened" },
        { label: "Refund method", value: "Original payment method" },
      ]}
    >
      <PolicySection title="Damaged, defective, or wrong items">
        <p>
          If an item arrives damaged, defective, or different from what you ordered, contact us within 7 days of delivery with your order number and photos. We will replace
          the item or refund you.
        </p>
      </PolicySection>
      <PolicySection title="Change of mind">
        <p>
          You may contact us within 7 days of delivery if you change your mind. The item must be unused and unopened. For hygiene and safety, we cannot accept a
          change-of-mind return of supplements that have been opened, unless the item is faulty.
        </p>
      </PolicySection>
      <PolicySection title="Your rights under Singapore law">
        <p>
          Your rights under Singapore’s Lemon Law still apply. If goods do not match the contract or are not of satisfactory quality, you may ask us to repair or replace
          them. If that cannot be done within a reasonable time, you may ask for a price reduction or a refund.
        </p>
        <p>
          If a problem is found within 6 months of delivery, it is treated as existing at delivery unless we can show otherwise. This does not apply if the item was damaged
          or misused after delivery, or if you were told about the problem before buying.
        </p>
      </PolicySection>
      <PolicySection title="Refunds">
        <p>Approved refunds are returned to the original payment method. Delivery fees are refunded when the return is because of our error.</p>
      </PolicySection>
    </PolicyPage>
  );
}
