import React, { useState, useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import {
  FaSearch,
  FaBuilding,
  FaEnvelope,
  FaPhone,
  FaTag,
  FaEye,
  FaTimes,
} from "react-icons/fa";
import { collection, query, getDocs, orderBy } from "firebase/firestore";
import { db } from "../firebase/config";

const Advertises = () => {
  const [advertisements, setAdvertisements] = useState([]);
  const [filteredAds, setFilteredAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAd, setSelectedAd] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [customFields, setCustomFields] = useState({});

  const categories = [
    { value: "all", label: "جميع الأقسام" },
    { value: "umrah", label: "العمرة" },
    { value: "hajj", label: "الحج" },
    { value: "flights", label: "الطيران" },
    { value: "hotels", label: "الفنادق" },
    { value: "visas", label: "التأشيرات" },
    { value: "transportation", label: "النقل" },
    { value: "attractions", label: "السياحة" },
    { value: "store", label: "المتجر" },
  ];

  useEffect(() => {
    loadAdvertisements();
    loadCustomFields();
  }, []);

  useEffect(() => {
    filterAdvertisements();
  }, [advertisements, selectedCategory, searchTerm]);

  const loadAdvertisements = async () => {
    try {
      setLoading(true);
      // Remove the where clause to avoid index requirement, filter client-side instead
      const q = query(
        collection(db, "advertisements"),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const ads = querySnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter((ad) => ad.status === "approved"); // Filter client-side
      setAdvertisements(ads);
    } catch (error) {
      console.error("Error loading advertisements:", error);
      setAdvertisements([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomFields = async () => {
    try {
      const q = query(
        collection(db, "advertisementFormFields"),
        orderBy("order", "asc")
      );
      const querySnapshot = await getDocs(q);
      const fields = {};
      querySnapshot.docs.forEach((doc) => {
        fields[doc.id] = doc.data();
      });
      setCustomFields(fields);
    } catch (error) {
      console.error("Error loading custom fields:", error);
    }
  };

  const filterAdvertisements = () => {
    let filtered = advertisements;

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter((ad) => ad.category === selectedCategory);
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (ad) =>
          ad.companyName.toLowerCase().includes(term) ||
          ad.email.toLowerCase().includes(term) ||
          ad.phone.includes(term)
      );
    }

    setFilteredAds(filtered);
  };

  const handleAdClick = (ad) => {
    setSelectedAd(ad);
    setShowModal(true);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "-";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-GB");
  };

  const getCategoryLabel = (categoryValue) => {
    const category = categories.find((cat) => cat.value === categoryValue);
    return category ? category.label : categoryValue;
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-20">
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 pt-20">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
              الإعلانات
            </h1>
            <p className="text-gray-600">
              تصفح الإعلانات المعتمدة من إدارة الموقع
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar - Search and Filters */}
            <div className="lg:w-1/4">
              <div className="bg-white rounded-lg shadow-lg p-6 sticky top-24">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  البحث والتصفية
                </h2>

                {/* Search */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    البحث
                  </label>
                  <div className="relative">
                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="ابحث في الإعلانات..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Category Filter */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    القسم
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  >
                    {categories.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Results Count */}
                <div className="text-sm text-gray-600">
                  تم العثور على {filteredAds.length} إعلان
                </div>
              </div>
            </div>

            {/* Main Content - Advertisements Grid */}
            <div className="lg:w-3/4">
              {filteredAds.length === 0 ? (
                <div className="bg-white rounded-lg shadow-lg p-8 text-center">
                  <FaSearch className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    لا توجد إعلانات
                  </h3>
                  <p className="text-gray-500">
                    {searchTerm || selectedCategory !== "all"
                      ? "جرب تغيير معايير البحث"
                      : "لا توجد إعلانات معتمدة حالياً"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
                  {filteredAds.map((ad) => (
                    <div
                      key={ad.id}
                      className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer"
                      onClick={() => handleAdClick(ad)}
                    >
                      {/* Image */}
                      <div className="h-72 bg-gray-200 relative">
                        {ad.images && ad.images.length > 0 ? (
                          <img
                            src={ad.images[0].url}
                            alt={ad.companyName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FaBuilding className="h-12 w-12 text-gray-400" />
                          </div>
                        )}
                        <div className="absolute top-2 right-2">
                          <span className="bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded-full text-xs">
                            {getCategoryLabel(ad.category)}
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">
                          {ad.companyName}
                        </h3>
                        {ad.content && (
                          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                            {ad.content.length > 150
                              ? `${ad.content.substring(0, 150)}...`
                              : ad.content}
                          </p>
                        )}
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <FaEnvelope className="text-[hsl(173,100%,25%)]" />
                            <span>{ad.email}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FaPhone className="text-[hsl(173,100%,25%)]" />
                            <span>{ad.phone}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FaTag className="text-[hsl(173,100%,25%)]" />
                            <span>{getCategoryLabel(ad.category)}</span>
                          </div>
                        </div>
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <button className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-2 px-4 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 flex items-center justify-center gap-2">
                            <FaEye />
                            عرض التفاصيل
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Advertisement Detail Modal */}
      {showModal && selectedAd && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-5xl w-full max-h-[95vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold text-gray-800">
                  {selectedAd.companyName}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 cursor-pointer hover:text-gray-600"
                >
                  <FaTimes size={20} />
                </button>
              </div>

              {/* Images */}
              {selectedAd.images && selectedAd.images.length > 0 && (
                <div className="mb-6">
                  <div className="space-y-4 px-4">
                    {selectedAd.images.map((image, index) => (
                      <div
                        key={index}
                        className="relative flex justify-center mb-8"
                      >
                        <img
                          src={image.url}
                          alt={`${selectedAd.companyName} - ${index + 1}`}
                          className="w-[40%] h-[30%] object-cover rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Details */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <FaEnvelope className="text-[hsl(173,100%,25%)]" />
                    <div>
                      <p className="text-sm text-gray-500">البريد الإلكتروني</p>
                      <p className="font-medium">{selectedAd.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaPhone className="text-[hsl(173,100%,25%)]" />
                    <div>
                      <p className="text-sm text-gray-500">رقم الجوال</p>
                      <p className="font-medium">{selectedAd.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaTag className="text-[hsl(173,100%,25%)]" />
                    <div>
                      <p className="text-sm text-gray-500">القسم</p>
                      <p className="font-medium">
                        {getCategoryLabel(selectedAd.category)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaBuilding className="text-[hsl(173,100%,25%)]" />
                    <div>
                      <p className="text-sm text-gray-500">تاريخ النشر</p>
                      <p className="font-medium">
                        {formatDate(selectedAd.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Content */}
                {selectedAd.content && (
                  <div className="pt-4 border-t border-gray-200">
                    {/* <h3 className="text-lg font-semibold text-gray-800 mb-3">
                      محتوى الإعلان
                    </h3> */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-gray-700 whitespace-pre-wrap">
                        {selectedAd.content}
                      </p>
                    </div>
                  </div>
                )}

                {/* Custom Fields */}
                {selectedAd.customFieldValues &&
                  Object.keys(selectedAd.customFieldValues).length > 0 && (
                    <div className="pt-4 border-t border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries(selectedAd.customFieldValues).map(
                          ([fieldId, value]) => {
                            const fieldData = customFields[fieldId];
                            const fieldLabel = fieldData
                              ? fieldData.label
                              : "";
                            return (
                              <div
                                key={fieldId}
                                className="flex items-center gap-3"
                              >
                                <div>
                                  <p className="text-sm text-gray-500">
                                    {fieldLabel}
                                  </p>
                                  <p className="font-medium">
                                    {typeof value === "boolean"
                                      ? value
                                        ? "نعم"
                                        : "لا"
                                      : String(value)}
                                  </p>
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setShowModal(false)}
                  className="w-1/3 flex justify-center mt-4 mx-auto bg-gray-500 cursor-pointer text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors duration-300"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
};

export default Advertises;
