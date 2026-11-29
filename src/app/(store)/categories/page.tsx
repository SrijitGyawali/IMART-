import Image from "next/image";
import Link from "next/link";
import { ContentPage } from "@/components/storefront/content-page";
import { StoreIcon } from "@/components/store-icon";
import { getProductsWithImages, getCategories } from "@/lib/queries";
import { isSafeStorefrontUrl } from "@/lib/storefront/validation";

export const revalidate = 60;

export const metadata = { title: "Shop by category" };

export default async function CategoriesPage() {
  const [categories, products] = await Promise.all([getCategories({ publishedOnly: true }), getProductsWithImages()]);
  const categoryImages = new Map<string, string>();

  for (const product of products) {
    const image = product.images?.find(url => isSafeStorefrontUrl(url, "image"));
    if (image && product.category_id && !categoryImages.has(product.category_id)) {
      categoryImages.set(product.category_id, image);
    }
  }

  return (
    <ContentPage title="Shop by category" description="Browse the iMart catalogue by product type.">
      {categories.length ? (
        <div className="directory-grid">
          {categories.map(category => {
            const categoryImage = category.image_url && isSafeStorefrontUrl(category.image_url, "image") ? category.image_url : null;
            const image = categoryImage ?? categoryImages.get(category.id);
            const parent = categories.find(item => item.id === category.parent_id);

            return (
              <Link className="directory-card" href={`/products?category=${encodeURIComponent(category.slug)}`} key={category.id}>
                {image
                  ? <Image src={image} alt="" width={180} height={150} unoptimized />
                  : <StoreIcon name="grid" width={30} />}
                <h2>{category.name}</h2>
                {parent && <span>{parent.name}</span>}
              </Link>
            );
          })}
        </div>
      ) : <p>Categories are currently unavailable. <Link className="store-text-link" href="/products">Browse all products</Link>.</p>}
    </ContentPage>
  );
}
