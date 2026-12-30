import type { Metadata } from "next";
import { PolicyPage, PolicySection } from "@/components/policy-page";
import { company } from "@/lib/store-config";

export const metadata: Metadata = {
  title: "Shipping",
  description: "BioMe Wellness delivery fees and times for Singapore and overseas orders.",
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return (
    <PolicyPage
      current="/shipping"
      title="Shipping"
      intro={`${company.name} (UEN ${company.uen}) delivers BioMe orders from Singapore.`}
      facts={[
        { label: "Singapore fee", value: "S$4.00 per order" },
        { label: "Singapore delivery", value: "3–5 working days" },
        { label: "Overseas", value: "By destination and weight" },
      ]}
    >
      <PolicySection title="Where we deliver">
        <p>We deliver to Singapore, and to any other country shown at checkout. The delivery fee for your address is shown before you pay.</p>
      </PolicySection>
      <PolicySection title="Delivery fee">
        <p>Singapore delivery is S$4.00 per order, unless a free-delivery amount is shown at checkout. Overseas delivery is charged by destination and parcel weight.</p>
      </PolicySection>
      <PolicySection title="When your order ships">
        <p>
          Orders are prepared after payment is confirmed. Singapore delivery takes 3–5 working days after payment. Delivery times for other countries are shown at checkout.
        </p>
      </PolicySection>
      <PolicySection title="Address and failed delivery">
        <p>
          Please make sure the address and phone number are correct. If a parcel is returned because the address was wrong or nobody could receive it, we will contact you
          about redelivery.
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
