import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import ProductCard from "../components/ProductCard";
import HajjBookingModal from "../components/HajjBookingModal";
import FilterPanel from "../components/FilterPanel";
import {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  where,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { motion } from "framer-motion";
import { FaArrowRight, FaArrowLeft } from "react-icons/fa";

const HajjInternational = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedFilters, setSelectedFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [productFilters, setProductFilters] = useState([]);
  const navigate = useNavigate();

  const fetchProducts = async () => {
    try {
      // First, let's check all products to see what categories exist
      const allProductsSnapshot = await getDocs(collection(db, "products"));

      allProductsSnapshot.docs.forEach((doc) => {
        const data = doc.data();
      });

      // Now query for hajj products
      const querySnapshot = await getDocs(collection(db, "products"));

      const products = querySnapshot.docs
        .map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
          };
        })
        .filter((product) => {
          // Show products that are hajj_international category
          return product.category === "hajj_international";
        });

      return products;
    } catch (err) {
      throw err;
    }
  };

  const fetchExchangeRate = async () => {
    try {
      const rateSnapshot = await getDocs(
        query(
          collection(db, "bookings"),
          orderBy("updatedAt", "desc"),
          limit(1)
        )
      );
      if (!rateSnapshot.empty) {
        const latestBooking = rateSnapshot.docs[0].data();
        return latestBooking?.exchangeRate || 8.5;
      }
      return 8.5;
    } catch (err) {
      return 8.5;
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        // Load products, exchange rate, and filters in parallel
        const [productsData, rate] = await Promise.all([
          fetchProducts(),
          fetchExchangeRate(),
        ]);

        // Load product filters
        const filtersQuery = query(
          collection(db, "productFilters"),
          where("category", "==", "hajj_international"),
          where("isActive", "==", true)
        );
        const filtersSnapshot = await getDocs(filtersQuery);
        const filters = filtersSnapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        setProductFilters(filters);

        // Add exchange rate to each product
        const productsWithRate = productsData.map((product) => ({
          ...product,
          currentExchangeRate: rate,
        }));

        setAllProducts(productsWithRate);
        setFilteredProducts(productsWithRate);
      } catch (err) {
        setError("فشل في تحميل المنتجات.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleBookNow = (product) => {
    setSelectedProduct(product);
    setShowBookingModal(true);
  };

  const handleCloseModal = () => {
    setShowBookingModal(false);
    setSelectedProduct(null);
  };

  const handleFilterChange = (filters) => {
    setSelectedFilters(filters);
    applyFilters(filters);
  };

  const applyFilters = (filters) => {
    let filtered = [...allProducts];

    Object.keys(filters).forEach((filterName) => {
      const filterValue = filters[filterName];
      if (
        !filterValue &&
        !filterName.endsWith("_min") &&
        !filterName.endsWith("_max")
      )
        return;

      // Handle price filter specially - use product.price instead of product[filterName]
      if (
        filterName === "price_min" ||
        filterName === "price_max" ||
        filterName === "السعر_min" ||
        filterName === "السعر_max"
      ) {
        const baseName = filterName.replace(/_min$|_max$/, "");
        const minValue = parseFloat(filters[`${baseName}_min`] || 0);
        const maxValue = parseFloat(filters[`${baseName}_max`] || Infinity);
        filtered = filtered.filter((product) => {
          // Use product.price for price filter
          const productPrice = parseFloat(product.price) || 0;
          return productPrice >= minValue && productPrice <= maxValue;
        });
        return; // Skip other processing for price filter
      }

      // Handle badge filter specially - use product.badge (badge text)
      if (filterName === "badge" || filterName === "شارة") {
        filtered = filtered.filter((product) => {
          // Product must have badge text that matches the filter value (case-insensitive)
          if (!product.badge) return false;
          const productBadge = String(product.badge).trim().toLowerCase();
          const filterBadge = String(filterValue).trim().toLowerCase();
          return productBadge === filterBadge;
        });
        return; // Skip other processing for badge filter
      }

      // Handle checkbox filters (comma-separated values)
      if (filterValue && filterValue.includes(",")) {
        const values = filterValue.split(",").filter(Boolean);
        filtered = filtered.filter((product) => {
          const productValue = product[filterName];
          return values.some((val) => {
            if (Array.isArray(productValue)) {
              return productValue.includes(val);
            }
            return String(productValue) === String(val);
          });
        });
      }
      // Handle range filters
      else if (filterName.endsWith("_min") || filterName.endsWith("_max")) {
        const baseName = filterName.replace(/_min$|_max$/, "");
        const minValue = parseFloat(filters[`${baseName}_min`] || 0);
        const maxValue = parseFloat(filters[`${baseName}_max`] || Infinity);
        filtered = filtered.filter((product) => {
          const productValue = parseFloat(product[baseName]) || 0;
          return productValue >= minValue && productValue <= maxValue;
        });
      }
      // Handle regular select filters
      else if (filterValue) {
        filtered = filtered.filter((product) => {
          const productValue = product[filterName];
          if (Array.isArray(productValue)) {
            return productValue.includes(filterValue);
          }
          return String(productValue) === String(filterValue);
        });
      }
    });

    setFilteredProducts(filtered);
  };

  return (
    <>
      <Header />
      <main className="bg-gray-50 py-8 md:py-20 px-4 min-h-[60vh] mt-16">
        <div className="container mx-auto relative">
          {/* Back Button */}
          <motion.button
            onClick={() => navigate("/alhaj")}
            className="flex items-center gap-2 absolute top-0 left-2 cursor-pointer bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,35%)] mb-6 md:mb-8 transition-all duration-200 font-medium text-sm md:text-base px-4 py-2 rounded-lg shadow-md hover:shadow-lg"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <FaArrowLeft className="text-lg" />
            <span>العودة إلى باقات الحج</span>
          </motion.button>

          {/* Breadcrumb Navigation */}
          <div className="mb-6">
            <nav className="flex items-center space-x-2 text-sm text-gray-600">
              <button
                onClick={() => navigate("/")}
                className="hover:text-[hsl(173,100%,25%)] transition-colors font-medium"
              >
                الرئيسية
              </button>
              <FaArrowRight className="text-xs" />
              <button
                onClick={() => navigate("/alhaj")}
                className="hover:text-[hsl(173,100%,25%)] transition-colors font-medium"
              >
                الحج
              </button>
              <FaArrowRight className="text-xs" />
              <span className="text-gray-800 font-medium">حج الخارج</span>
            </nav>
          </div>
          <motion.h1
            className="text-4xl md:text-5xl mt-6 font-extrabold text-[hsl(173,100%,25%)] text-center mb-14 relative"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            باقات حج الخارج
            <span className="absolute bottom-[-16px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
          </motion.h1>
          {loading ? (
            <div className="text-center text-gray-500 text-xl py-20">
              جاري التحميل...
            </div>
          ) : error ? (
            <div className="text-center text-red-600 text-xl py-20">
              {error}
            </div>
          ) : (
            <div className="flex gap-6">
              {/* Products Grid */}
              <div className="flex-1">
                {filteredProducts.length === 0 ? (
                  <div className="text-center text-gray-500 text-xl py-20">
                    لا توجد باقات حج متاحة حالياً.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
                    {filteredProducts.map((product, idx) => (
                      <motion.div
                        key={product.id}
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.7, delay: idx * 0.1 }}
                      >
                        <ProductCard
                          id={product.id}
                          image={
                            product.images?.[0]?.url ||
                            "https://via.placeholder.com/300x200"
                          }
                          title={product.name}
                          description={product.description}
                          shortDescription={product.shortDescription}
                          price={product.price}
                          originalPrice={product.originalPrice}
                          salePrice={product.salePrice}
                          rating={product.rating || 5}
                          badge={product.badge || undefined}
                          features={product.features || []}
                          options={product.options || []}
                          productType={product.productType}
                          badgeStyle={product.badgeStyle}
                          currentExchangeRate={product.currentExchangeRate}
                          containerType="hajj"
                          category={product.category}
                          customFields={product.customFields || []}
                          cardSections={product.cardSections || []}
                          cardPrice={product.price}
                          cardButtonText={
                            product.cardButtonText || "عرض التفاصيل"
                          }
                          hasDiscount={product.hasDiscount}
                          discountType={product.discountType}
                          discountValue={product.discountValue}
                          onBookNow={handleBookNow}
                          productFilters={productFilters}
                          product={product}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
              {/* Filters Sidebar */}
              <div className="w-80 hidden lg:block">
                <FilterPanel
                  category="hajj_international"
                  onFilterChange={handleFilterChange}
                  isOpen={true}
                  onToggle={() => {}}
                />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Booking Modal */}
      {selectedProduct && showBookingModal && (
        <HajjBookingModal
          isOpen={showBookingModal}
          onClose={handleCloseModal}
          product={selectedProduct}
          category="hajj_international"
        />
      )}
    </>
  );
};

export default HajjInternational;
