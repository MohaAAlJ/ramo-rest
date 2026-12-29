import { getCategories, getProducts } from './api';

/** The menu as a visitor sees it, even when the visitor is signed-in staff who may also read hidden rows. */
export async function getMenu() {
  const [allCategories, allProducts] = await Promise.all([getCategories(), getProducts()]);
  const categories = allCategories.filter((category) => category.is_active);
  const visible = new Set(categories.map((category) => category.id));
  const products = allProducts.filter((product) => product.available && visible.has(product.category_id));
  return { categories, products };
}
