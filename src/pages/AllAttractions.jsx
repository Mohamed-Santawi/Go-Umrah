import React, { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";
import Header from "../components/Header";
import Footer from "../components/Footer";
import {
  FaMapMarkerAlt,
  FaClock,
  FaMap,
  FaSearch,
  FaFilter,
} from "react-icons/fa";

const AllAttractions = () => {
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    fetchAttractions();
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
      console.error("Error fetching attractions:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter attractions based on search and filters
  const filteredAttractions = attractions.filter((attraction) => {
    const matchesSearch =
      attraction.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      attraction.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLocation =
      selectedLocation === "all" || attraction.location === selectedLocation;
    const matchesCategory =
      selectedCategory === "all" || attraction.category === selectedCategory;

    return matchesSearch && matchesLocation && matchesCategory;
  });

  // Get unique locations and categories for filters
  const locations = [...new Set(attractions.map((a) => a.location))];
  const categories = [...new Set(attractions.map((a) => a.category))];

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 pt-24 px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4 relative inline-block">
            جميع المزارات
            <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[#0c8a4d]"></span>
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            استكشف جميع المزارات الإسلامية والتاريخية في مكة المكرمة والمدينة
            المنورة
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="البحث في المزارات..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0c8a4d]"
              />
            </div>

            {/* Location Filter */}
            <div>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0c8a4d]"
              >
                <option value="all">جميع المواقع</option>
                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0c8a4d]"
              >
                <option value="all">جميع الفئات</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            {/* Results Count */}
            <div className="flex items-center justify-center text-gray-600">
              <FaFilter className="ml-2" />
              <span>{filteredAttractions.length} مزار</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#0c8a4d]"></div>
            <span className="mr-4 text-lg text-gray-600">
              جاري تحميل المزارات...
            </span>
          </div>
        ) : (
          <>
            {filteredAttractions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredAttractions.map((attraction) => (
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
                        <span className="text-gray-500">
                          {attraction.location}
                        </span>
                        <button className="bg-[#0c8a4d] text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors duration-300">
                          عرض التفاصيل
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <div className="text-gray-400 text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold text-gray-600 mb-2">
                  لا توجد نتائج
                </h3>
                <p className="text-gray-500">
                  جرب تغيير معايير البحث أو الفلاتر
                </p>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </>
  );
};

export default AllAttractions;
