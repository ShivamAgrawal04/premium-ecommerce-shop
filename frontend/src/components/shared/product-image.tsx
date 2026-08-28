import Image, { type ImageProps } from "next/image";
import { resolveProductImageSrc } from "@/lib/product-image";

type ProductImageProps = Omit<ImageProps, "src"> & {
  src?: string | null;
};

export function ProductImage({ src, alt = "", ...props }: ProductImageProps) {
  return <Image src={resolveProductImageSrc(src)} alt={alt} {...props} />;
}
