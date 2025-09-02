import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/config";
import { motion } from "framer-motion";

const UmrahInternational = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentExchangeRate, setCurrentExchangeRate] = useState(8.5);

  const fetchProducts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "products"));
      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("Error fetching products:", err);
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
      console.error("Error fetching exchange rate:", err);
      return 8.5;
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        // Load products and exchange rate in parallel
        const [productsData, rate] = await Promise.all([
          fetchProducts(),
          fetchExchangeRate(),
        ]);

        // Add exchange rate to each product
        const productsWithRate = productsData.map((product) => ({
          ...product,
          currentExchangeRate: rate,
        }));

        setProducts(productsWithRate);
        setCurrentExchangeRate(rate);
      } catch (err) {
        console.error("Error loading data:", err);
        setError("فشل في تحميل المنتجات.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  return (
    <>
      <Header />
      <main className="bg-gray-50 py-20 px-4 min-h-[60vh]">
        <div className="container mx-auto">
          <motion.h1
            className="text-4xl md:text-5xl mt-6 font-extrabold text-[hsl(173,100%,25%)] text-center mb-14 relative"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            باقات عمرة الخارج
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
          ) : products.length === 0 ? (
            <div className="text-center text-gray-500 text-xl py-20">
              لا توجد باقات متاحة حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {products.map((product, idx) => (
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
                    price={product.price}
                    originalPrice={product.originalPrice}
                    rating={product.rating || 5}
                    badge={product.showBadge ? product.badge : undefined}
                    badgeType={product.badgeType}
                    features={product.features || []}
                    options={product.options || []}
                    productType={product.productType}
                    badgeStyle={product.badgeStyle}
                    currentExchangeRate={product.currentExchangeRate}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default UmrahInternational;
