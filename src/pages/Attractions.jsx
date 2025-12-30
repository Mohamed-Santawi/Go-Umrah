import React, { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Hero from "../components/Hero";
import { useCart } from "../context/CartContext";

import { motion } from "framer-motion";
import attractionHero from "../assets/islamic/attractions_hero.jpg";
import {
  FaMapMarkerAlt,
  FaClock,
  FaMap,
  FaUsers,
  FaBusAlt,
  FaUtensils,
} from "react-icons/fa";

const Attractions = () => {
  const [attractions, setAttractions] = useState([]);
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { addToCart } = useCart();

  useEffect(() => {
    fetchAttractions();
    fetchTours();
  }, []);

  const fetchAttractions = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "attractions"));
      const attractionsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setAttractions(attractionsData);
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const fetchTours = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "tours"));
      const toursData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setTours(toursData);
    } catch (error) {

    }
  };

  const handleTourBooking = (tour) => {
    // Prepare cart item for attraction/tour
    const cartItem = {
      id: tour.id,
      cartItemId: `attraction-${tour.id}-${Date.now()}`,
      name: tour.title,
      price: tour.price,
      basePrice: tour.price,
      quantity: 1,
      image: tour.imageUrl || "https://via.placeholder.com/300x200",
      description: tour.description,
      productType: "attraction",
      duration: tour.duration,
      features: tour.features || [],
      selectedOptions: [],
      tripDate: tour.tripDate || "",
      tripTime: tour.tripTime || "",
      // Store original tour data for checkout
      tourData: {
        id: tour.id,
        title: tour.title,
        description: tour.description,
        imageUrl: tour.imageUrl,
        duration: tour.duration,
        features: tour.features || [],
        tripDate: tour.tripDate || "",
        tripTime: tour.tripTime || "",
      },
    };

    // Add to cart
    addToCart(cartItem);

    // Navigate to cart page
    navigate("/cart");
  };

  return (
    <>
      <Header />
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 1.2,
          ease: [0.43, 0.13, 0.23, 0.96],
          delay: 0.2,
        }}
        className="min-h-screen bg-gray-50 pt-24 px-4 sm:px-6 lg:px-8"
      >
        {/* Section Title with Border Bottom */}
        {/* <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4 relative inline-block">
            مزارات مميزة
            <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[#0c8a4d]"></span>
          </h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            اكتشف أهم المزارات الإسلامية والتاريخية في مكة المكرمة والمدينة
            المنورة
          </p>
        </div> */}

        {/* {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#0c8a4d]"></div>
            <span className="mr-4 text-lg text-gray-600">
              جاري تحميل المزارات...
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {attractions.map((attraction) => (
              <div
                key={attraction.id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
              >
                <div className="relative">
                  <img
                    src={
                      attraction.imageUrl ||
                      "https://via.placeholder.com/300x200"
                    }
                    alt={attraction.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-2 right-2 bg-[#0c8a4d] text-white px-2 py-1 rounded text-sm flex items-center gap-1">
                    <FaMapMarkerAlt />
                    {attraction.location}
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {attraction.name}
                    </h3>
                    <span className="bg-[#0c8a4d] text-white px-3 py-1 rounded-full text-sm">
                      {attraction.category}
                    </span>
                  </div>
                  <div className="text-gray-600 mb-4 line-clamp-3">
                    {attraction.description}
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <FaClock className="text-[#0c8a4d]" />
                      <span>وقت الزيارة: {attraction.visitingHours}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <FaMap className="text-[#0c8a4d]" />
                      <span>الموقع: {attraction.address}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{attraction.location}</span>
                    <button className="bg-[#0c8a4d] text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors duration-300">
                      عرض التفاصيل
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )} */}

        {/* {attractions.length === 0 && !loading && (
          <div className="text-center py-20">
            <div className="text-gray-400 text-6xl mb-4">🏛️</div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              لا توجد مزارات متاحة حالياً
            </h3>
            <p className="text-gray-500">
              سيتم إضافة المزارات قريباً. تحقق من الصفحة لاحقاً.
            </p>
          </div>
        )} */}

        {/* View All Attractions Link
        <div className="text-center mt-8 mb-12">
          <Link
            to="/all-attractions"
            className="cursor-pointer btn btn-outline-primary btn-lg bg-transparent border-2 border-[#0c8a4d] text-[#0c8a4d] px-8 py-3 rounded-lg hover:bg-[#0c8a4d] hover:text-white transition-colors duration-300 font-semibold inline-block"
          >
            عرض جميع المزارات
          </Link>
        </div> */}

        {/* Tours Section */}
        {tours.length > 0 && (
          <div className="mt-2">
            {/* Tours Section Title */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 1,
                ease: [0.43, 0.13, 0.23, 0.96],
              }}
              className="text-center mb-12"
            >
              <h2 className="text-4xl font-bold text-[hsl(173,100%,25%)] mb-6 relative inline-block">
                برامج السياحة
                <span className="absolute bottom-[-14px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
              </h2>
              <p className="text-lg text-gray-500 max-w-3xl mx-auto">
                استمتع بجولات سياحية مميزة لزيارة أهم المزارات الإسلامية
                والتاريخية
              </p>
            </motion.div>

            {/* Tours Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {tours.map((tour, index) => (
                <motion.div
                  key={tour.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.8,
                    ease: [0.43, 0.13, 0.23, 0.96],
                    delay: index * 0.1, // Stagger effect
                  }}
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
                >
                  <div className="relative">
                    <img
                      src={
                        tour.imageUrl || "https://via.placeholder.com/300x200"
                      }
                      alt={tour.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="absolute top-2 right-2 bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded text-sm flex items-center gap-1">
                      <FaClock />
                      {tour.duration}
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-3">
                      {tour.title}
                    </h3>
                    <div className="text-gray-500 mb-4 line-clamp-3">
                      {tour.description}
                    </div>

                    {/* Tour Date & Time */}
                    {(tour.tripDate || tour.tripTime) && (
                      <div className="space-y-1 mb-4 text-sm text-gray-600">
                        {tour.tripDate && (
                          <div>
                            <strong>تاريخ الجولة:</strong> {new Date(tour.tripDate).toLocaleDateString("en-GB")}
                          </div>
                        )}
                        {tour.tripTime && (
                          <div>
                            <strong>وقت الجولة:</strong> {tour.tripTime}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tour Features */}
                    <div className="space-y-2 mb-4">
                      {tour.features &&
                        tour.features.map((feature, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 text-sm text-gray-500"
                          >
                            {feature.icon === "users" && (
                              <FaUsers className="text-[hsl(173,100%,25%)]" />
                            )}
                            {feature.icon === "bus" && (
                              <FaBusAlt className="text-[hsl(173,100%,25%)]" />
                            )}
                            {feature.icon === "food" && (
                              <FaUtensils className="text-[hsl(173,100%,25%)]" />
                            )}
                            <span>{feature.text}</span>
                          </div>
                        ))}
                    </div>

                    {/* Tour Price */}
                    <div className="text-center mb-4">
                      <span className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                        {tour.price} ريال
                      </span>
                      <span className="text-gray-500 text-sm">/ للشخص</span>
                    </div>

                    <button
                      onClick={() => handleTourBooking(tour)}
                      className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white px-4 py-3 rounded-md hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 font-semibold"
                    >
                      اضف الي السلة
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

    </>
  );
};

export default Attractions;

