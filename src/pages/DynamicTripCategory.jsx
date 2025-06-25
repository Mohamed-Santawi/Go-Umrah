import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import TripProductGrid from "../components/TripProductGrid";
import { db } from "../firebase/config";
import { collection, getDocs, query, where } from "firebase/firestore";

const DynamicTripCategory = () => {
  const { categorySlug } = useParams();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCategory = async () => {
      if (!categorySlug) {
        setError("معرف الفئة غير صحيح");
        setLoading(false);
        return;
      }

      try {
        // Fetch category by slug
        const q = query(
          collection(db, "categories"),
          where("slug", "==", categorySlug)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setError("الفئة غير موجودة");
        } else {
          const categoryData = querySnapshot.docs[0].data();
          setCategory({
            id: querySnapshot.docs[0].id,
            ...categoryData,
          });
        }
      } catch (err) {
        setError("فشل في تحميل بيانات الفئة");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCategory();
  }, [categorySlug]);

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg text-gray-600">جاري التحميل...</div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !category) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg text-red-600 mb-4">
              {error || "الفئة غير موجودة"}
            </div>
            <a
              href="/trips"
              className="bg-[#0c8a4d] text-white px-6 py-3 rounded-md hover:bg-green-800 transition-colors"
            >
              العودة إلى الرحلات
            </a>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <TripProductGrid
        title={category.name}
        description={category.description}
        heroImage={category.imageUrl}
        tripType={categorySlug} // Use slug as tripType for filtering products
      />
      <Footer />
    </>
  );
};

export default DynamicTripCategory;
