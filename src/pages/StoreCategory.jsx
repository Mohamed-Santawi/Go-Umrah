import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "../components/Header";

import ProductCard from "../components/ProductCard";
import StoreProductModal from "../components/StoreProductModal";
import Hero from "../components/Hero";
import storeHero from "../assets/islamic/store_hero.jpg";
import { getStoreCategories } from "../services/storeCategoriesApi";

const StoreCategory = () => {
  const { categoryId } = useParams();
  const [category, setCategory] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);

  useEffect(() => {
    const fetchCategory = async () => {
      const cats = await getStoreCategories();
      const cat = cats.find((c) => String(c.id) === String(categoryId));
      if (cat) {
        setCategory(cat);
      } else {
        setNotFound(true);
      }
    };
    fetchCategory();
  }, [categoryId]);

  if (notFound) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-gray-50 pt-16 md:pt-10 flex flex-col items-center justify-center">
          <h2 className="text-2xl font-bold text-red-500 mb-4">
            الفئة غير موجودة
          </h2>
          <Link to="/store" className="text-[hsl(173,100%,25%)] underline">
            العودة إلى المتجر
          </Link>
        </main>

      </>
    );
  }

  if (!category) return null;

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 pt-16 md:pt-10">
        <Hero
          title="متجر جو عمرة"
          description="كل ما تحتاجه لرحلة عمرة مميزة"
          image={storeHero}
        />
        <section className="py-10 bg-gray-50 border-b border-gray-200">
          <div className="container mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold mb-5 section-title relative inline-block">
                {category.title}
                <span className="absolute bottom-[-14px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[#0c8a4d]"></span>
              </h2>
              {category.sectionSubtitle && (
                <p className="text-gray-600 section-subtitle">
                  {category.sectionSubtitle}
                </p>
              )}
            </div>
            <div className="row grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {category.products && category.products.length > 0 ? (
                category.products.map((product) => (
                  <div key={product.id} className="col-md-4 mb-4">
                    <ProductCard
                      id={product.id}
                      image={product.image}
                      title={product.title}
                      description={product.description}
                      price={product.price}
                      originalPrice={product.originalPrice}
                      rating={product.rating}
                      badge={product.badge}
                      badgeType={product.badgeType}
                      isStoreProduct={true}
                      onClick={() => {
                        setSelectedProduct(product);
                        setShowProductModal(true);
                      }}
                    />
                  </div>
                ))
              ) : (
                <div className="col-span-3 text-center text-gray-400">
                  لا توجد منتجات بعد
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Product Modal */}
        {showProductModal && selectedProduct && (
          <StoreProductModal
            product={selectedProduct}
            category={category}
            onClose={() => {
              setShowProductModal(false);
              setSelectedProduct(null);
            }}
          />
        )}
      </main>

    </>
  );
};

export default StoreCategory;

