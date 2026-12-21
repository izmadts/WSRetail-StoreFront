import PolicyPage, { policyMetadata } from '@/components/PolicyPage';

// Text from WSRetail Settings > Ecommerce > Policies.
export const generateMetadata = () => policyMetadata('return-policy');

export default function Page() {
  return <PolicyPage slug="return-policy" />;
}
