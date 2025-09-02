import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import tripsHero from "../assets/islamic/trips_hero.jpg";
import Hero from "../components/Hero";
import { db } from "../firebase/config";
import { collection, getDocs } from "firebase/firestore";
import {
  FaHotel,
  FaPlane,
  FaBusAlt,
  FaUtensils,
  FaMapMarkedAlt,
  FaHeadset,
  FaStar,
  FaStarHalfAlt,
} from "react-icons/fa";
import { Helmet } from "react-helmet-async";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

const Trips = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch categories from Firebase
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "categories"));
        const categoriesData = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        // Sort categories by order field
        setCategories(
          categoriesData.sort((a, b) => (a.order || 0) - (b.order || 0))
        );
      } catch (err) {
        setError("فشل في تحميل فئات الرحلات");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);
  return (
    <>
      <Helmet>
        <title>Umrah Trips | Go Umrah</title>
        <meta
          name="description"
          content="Browse and book Umrah trip packages tailored to your needs and budget on Go Umrah."
        />
      </Helmet>
      <Header />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <Hero
          title=" رحلات جو عمرة"
          description="باقات متنوعة لرحلات العمرة تناسب جميع الاحتياجات والميزانيات"
          image={tripsHero}
        />
      </motion.div>

      {/* Types of Trips Section */}
      <section className="py-5">
        <div className="container">
          <div className="text-center mb-10">
            <motion.h2
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              className="text-3xl font-bold text-[hsl(173,100%,25%)]  relative inline-block"
            >
              أنواع الرحلات
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </motion.h2>
            <p className="text-gray-600 mt-6">
              نقدم لكم مجموعة متنوعة من باقات العمرة
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Loading state */}
            {loading ? (
              <div className="col-span-full text-center text-gray-500">
                جاري تحميل فئات الرحلات...
              </div>
            ) : error ? (
              <div className="col-span-full text-center text-red-500">
                {error}
              </div>
            ) : categories.length === 0 ? (
              <div className="col-span-full text-center text-gray-500">
                لا توجد فئات رحلات متاحة حالياً
              </div>
            ) : (
              /* Dynamic Trip Categories */
              categories.map((category, index) => (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1, delay: 0.2 * index }}
                  className="bg-white rounded-lg shadow-md overflow-hidden p-3"
                >
                  <img
                    src={
                      category.imageUrl || "https://via.placeholder.com/400x200"
                    }
                    alt={category.name}
                    className="w-full h-48 object-cover rounded-md"
                  />
                  <div className="p-6">
                    <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">
                      {category.name}
                    </h3>
                    <p className="text-gray-600 mb-4">{category.description}</p>
                    <div className="flex justify-between items-center">
                      <Link
                        to={`/trips/${category.slug}`}
                        className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-md hover:bg-[hsl(45,85%,60%)] hover:text-[hsl(173,100%,25%)] transition-colors transform duration-300 ease-in-out"
                      >
                        عرض الباقات
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 bg-gray-50">
        <div className="container">
          <div className="text-center mb-10">
            <motion.h2
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
              className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2 relative inline-block"
            >
              لماذا تختار رحلات جو عمرة؟
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </motion.h2>
            <p className="text-gray-600 mt-6">نقدم لكم تجربة عمرة لا تُنسى</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex justify-center items-center mb-4">
                <div className="text-4xl text-[hsl(173,100%,25%)]">
                  <FaHotel />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">فنادق فاخرة</h3>
              <p className="text-gray-600">
                إقامة في فنادق فاخرة قريبة من الحرمين الشريفين
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex justify-center items-center mb-4">
                <div className="text-4xl text-[hsl(173,100%,25%)]">
                  <FaPlane />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">رحلات طيران مريحة</h3>
              <p className="text-gray-600">
                رحلات طيران مباشرة على أفضل شركات الطيران
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.6 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex justify-center items-center mb-4">
                <div className="text-4xl text-[hsl(173,100%,25%)]">
                  <FaBusAlt />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">مواصلات متميزة</h3>
              <p className="text-gray-600">
                خدمات نقل متميزة بين المطار والفنادق والحرمين الشريفين
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.8 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex justify-center items-center mb-4">
                <div className="text-4xl text-[hsl(173,100%,25%)]">
                  <FaUtensils />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">وجبات شهية</h3>
              <p className="text-gray-600">وجبات متنوعة تناسب جميع الأذواق</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex justify-center items-center mb-4">
                <div className="text-4xl text-[hsl(173,100%,25%)]">
                  <FaMapMarkedAlt />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">زيارة المعالم</h3>
              <p className="text-gray-600">
                جولات سياحية لزيارة أهم المعالم الإسلامية
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.2 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex justify-center items-center mb-4">
                <div className="text-4xl text-[hsl(173,100%,25%)]">
                  <FaHeadset />
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-3 text-[hsl(173,100%,25%)]">مرشدين متخصصين</h3>
              <p className="text-gray-600">
                مرشدين ذوي خبرة لمساعدتكم في أداء مناسك العمرة
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-12">
        <div className="container">
          <div className="text-center mb-10">
            <motion.h2
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
              className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2 relative inline-block"
            >
              آراء عملائنا
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </motion.h2>
            <p className="text-gray-600 mt-6">
              ماذا يقول عملاؤنا عن تجربتهم مع جو عمرة
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center"
            >
              <div className="flex justify-center mb-4 text-yellow-400">
                <FaStar />
                <FaStar />
                <FaStar />
                <FaStar />
                <FaStar />
              </div>
              <p className="text-gray-600 mb-4">
                "تجربة رائعة مع جو عمرة، خدمة ممتازة وفنادق فاخرة قريبة من
                الحرم. أنصح الجميع بالتعامل معهم."
              </p>
              <h5 className="font-semibold">أحمد محمد</h5>
              <p className="text-gray-500">الرياض، السعودية</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center"
            >
              <div className="flex justify-center mb-4 text-yellow-400">
                <FaStar />
                <FaStar />
                <FaStar />
                <FaStar />
                <FaStar />
              </div>
              <p className="text-gray-600 mb-4">
                "استمتعت كثيراً برحلة العمرة مع جو عمرة، كل شيء كان منظماً بشكل
                رائع من لحظة وصولنا وحتى المغادرة."
              </p>
              <h5 className="font-semibold">فاطمة علي</h5>
              <p className="text-gray-500">القاهرة، مصر</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.6 }}
              viewport={{ once: true }}
              className="bg-white rounded-lg shadow-md p-6 text-center"
            >
              <div className="flex justify-center mb-4 text-yellow-400">
                <FaStar />
                <FaStar />
                <FaStar />
                <FaStar />
                <FaStarHalfAlt />
              </div>
              <p className="text-gray-600 mb-4">
                "خدمة ممتازة وفريق عمل محترف، الفنادق كانت رائعة والمواصلات
                مريحة. سأختار جو عمرة مرة أخرى بالتأكيد."
              </p>
              <h5 className="font-semibold">عبدالله خالد</h5>
              <p className="text-gray-500">دبي، الإمارات</p>
            </motion.div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
};

export default Trips;
