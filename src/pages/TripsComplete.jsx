import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Hero from "../components/Hero";
import completeTripHero from "../assets/islamic/complete_trip.jpg";
import { Link } from "react-router-dom";
import { db } from "../firebase/config";
import { collection, getDocs } from "firebase/firestore";

const TripsComplete = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");
      try {
        const snap = await getDocs(collection(db, "products"));
        setProducts(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      } catch {
        setError("فشل تحميل المنتجات.");
      }
      setLoading(false);
    };
    fetchProducts();
  }, []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 pt-16 md:pt-20">
        {/* Hero Section */}
        <Hero
          title="رحلات عمرة كاملة"
          description="باقات شاملة تتضمن كل ما تحتاجه لرحلة عمرة مميزة"
          image={completeTripHero}
        />

        {/* Page Title Section */}
        <section className="py-8 sm:py-12">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h1 className="text-3xl font-bold text-gray-900 mb-2 relative inline-block">
                رحلات عمرة كاملة
                <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[#0c8a4d]"></span>
              </h1>
              <p className="text-gray-600 mt-6">
                اختر من بين أفضل باقات العمرة الكاملة التي تناسب احتياجاتك
              </p>
            </div>
            {/* Products Grid */}
            {loading ? (
              <div className="text-center text-gray-500">جاري التحميل...</div>
            ) : error ? (
              <div className="text-center text-red-600">{error}</div>
            ) : products.length === 0 ? (
              <div className="text-center text-gray-500">
                لا توجد منتجات متاحة حالياً.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 flex flex-col"
                  >
                    {product.images && product.images[0] && (
                      <img
                        src={product.images[0].url}
                        alt={product.name}
                        className="w-full h-48 object-cover"
                      />
                    )}
                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="text-xl font-semibold mb-3 text-center">
                        {product.name}
                      </h3>
                      <div className="mb-4 text-gray-600 text-sm">
                        {product.description}
                      </div>
                      <div className="flex justify-between items-center mt-auto">
                        <span className="text-2xl font-bold text-[#0c8a4d]">
                          {product.price} ريال
                        </span>
                        <Link
                          to={"/buy/" + product.id}
                          className="bg-[#0c8a4d] text-white px-6 py-2 rounded-md hover:bg-green-800 transition-colors"
                        >
                          شراء الآن
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default TripsComplete;
