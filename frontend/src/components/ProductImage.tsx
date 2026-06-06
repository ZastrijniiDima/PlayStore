type ProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  loading?: 'eager' | 'lazy';
  decorative?: boolean;
};

const ProductImage = ({
  src,
  alt,
  className = '',
  imageClassName = '',
  loading = 'lazy',
  decorative = false,
}: ProductImageProps) => {
  const source = src || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=80';

  return (
    <div className={`overflow-hidden bg-[#0e1722] ${className}`}>
      <img
        src={source}
        alt={alt}
        loading={loading}
        aria-hidden={decorative || undefined}
        className={`h-full w-full object-cover ${imageClassName}`}
      />
    </div>
  );
};

export default ProductImage;
