import { imageUrl } from '@/lib/config';
import { BoxIcon } from './icons';

/**
 * Plain <img>: product images come from the WSRetail backend, whose host
 * is configured per install, so next/image remotePatterns can't be fixed
 * at build time.
 */
export default function ProductImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  const url = imageUrl(src);
  if (!url) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 text-gray-300 ${className}`}>
        <BoxIcon width={40} height={40} />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading={loading} className={`object-cover ${className}`} />;
}
