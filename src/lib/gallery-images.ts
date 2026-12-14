// Resolve the original catalogue URLs for both storefront and admin without
// rewriting the shared database. Keep custom images and their display order.
const replacements = new Map<string, string>([
  ["/images/banners/marine-collagen.jpg", "/images/products/marine-collagen-model.jpg"],
  ["/images/lifestyle/collagen-drink.jpg", "/images/products/marine-collagen-model.jpg"],
  ["/images/banners/vitamin-c.jpg", "/images/scenes/vitamin-c.jpg"],
  ["/images/lifestyle/vitamin-c-run.jpg", "/images/scenes/vitamin-c.jpg"],
  ["/images/lifestyle/hair-health-ad.jpg", "/images/lifestyle/hair-model.jpg"],
  ["/images/banners/digestive-enzyme.jpg", "/images/products/digestive-enzyme-model.jpg"],
  ["/images/banners/melatonin.jpg", "/images/scenes/melatonin-2.jpg"],
]);

export function galleryImages(images: string[]): string[] {
  return [...new Set(images.map((url) => replacements.get(url) ?? url))];
}
