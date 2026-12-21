import PolicyPage, { policyMetadata } from '@/components/PolicyPage';

// Text from WSRetail Settings > Ecommerce > Policies.
export const generateMetadata = () => policyMetadata('shipping-policy');

export default function Page() {
  return <PolicyPage slug="shipping-policy" />;
}
