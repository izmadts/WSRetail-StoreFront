import { getAppearance } from '@/lib/catalog';
import CheckoutForm from './CheckoutForm';

/** Server wrapper so the checkout form gets the store's options (Settings > Ecommerce > Store). */
export default async function CheckoutPage() {
  const appearance = await getAppearance();

  return <CheckoutForm options={appearance.storefront_options} sales={appearance.sales} />;
}
