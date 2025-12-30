import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import SingleImageUploader from "../components/SingleImageUploader";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaMapMarkerAlt,
  FaClock,
  FaMap,
  FaUsers,
  FaBusAlt,
  FaUtensils,
} from "react-icons/fa";

const AdminAttractions = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [attractions, setAttractions] = useState([]);
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAttractionForm, setShowAttractionForm] = useState(false);
  const [showTourForm, setShowTourForm] = useState(false);
  const [editingAttraction, setEditingAttraction] = useState(null);
  const [editingTour, setEditingTour] = useState(null);
  const [activeTab, setActiveTab] = useState("attractions"); // "attractions" or "tours"

  const [attractionFormData, setAttractionFormData] = useState({
    name: "",
    location: "",
    description: "",
    visitingHours: "",
    address: "",
    category: "مساجد",
    imageUrl: "",
    imagePath: "",
  });

  const [tourFormData, setTourFormData] = useState({
    title: "",
    description: "",
    duration: "",
    price: "",
    imageUrl: "",
    imagePath: "",
    features: [
      { icon: "users", text: "مجموعة صغيرة" },
      { icon: "bus", text: "نقل مكيف" },
      { icon: "food", text: "وجبة غداء" },
    ],
    tripDate: "",
    tripTime: "",
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
        return;
      }

      // Check page-specific permission
      const hasPagePermission = await checkPagePermission(user, location.pathname);
      if (!hasPagePermission) {
        navigate("/admin/dashboard");
        return;
      }

      // User has permission, fetch data
      fetchAttractions();
      fetchTours();
    });
    return () => unsubscribe();
  }, [navigate, location.pathname]);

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

  const handleAttractionSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const attractionData = {
        name: attractionFormData.name,
        location: attractionFormData.location,
        description: attractionFormData.description,
        visitingHours: attractionFormData.visitingHours,
        address: attractionFormData.address,
        category: attractionFormData.category,
        imageUrl: attractionFormData.imageUrl,
        createdAt: new Date().toISOString(),
      };

      if (editingAttraction) {
        await updateDoc(
          doc(db, "attractions", editingAttraction.id),
          attractionData
        );
      } else {
        await addDoc(collection(db, "attractions"), attractionData);
      }

      resetAttractionForm();
      fetchAttractions();
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const handleTourSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const tourData = {
        title: tourFormData.title,
        description: tourFormData.description,
        duration: tourFormData.duration,
        price: tourFormData.price,
        imageUrl: tourFormData.imageUrl,
        features: tourFormData.features,
        tripDate: tourFormData.tripDate,
        tripTime: tourFormData.tripTime,
        createdAt: new Date().toISOString(),
      };

      if (editingTour) {
        await updateDoc(doc(db, "tours", editingTour.id), tourData);
      } else {
        await addDoc(collection(db, "tours"), tourData);
      }

      resetTourForm();
      fetchTours();
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const handleAttractionEdit = (attraction) => {
    setEditingAttraction(attraction);
    setAttractionFormData({
      name: attraction.name,
      location: attraction.location,
      description: attraction.description,
      visitingHours: attraction.visitingHours,
      address: attraction.address,
      category: attraction.category,
      imageUrl: attraction.imageUrl,
      imagePath: "",
    });
    setShowAttractionForm(true);
    setActiveTab("attractions");
  };

  const handleTourEdit = (tour) => {
    setEditingTour(tour);
    setTourFormData({
      title: tour.title,
      description: tour.description,
      duration: tour.duration,
      price: tour.price,
      imageUrl: tour.imageUrl,
      imagePath: "",
      features: tour.features || [
        { icon: "users", text: "مجموعة صغيرة" },
        { icon: "bus", text: "نقل مكيف" },
        { icon: "food", text: "وجبة غداء" },
      ],
      tripDate: tour.tripDate || "",
      tripTime: tour.tripTime || "",
    });
    setShowTourForm(true);
    setActiveTab("tours");
  };

  const handleAttractionDelete = async (id) => {
    if (window.confirm("هل أنت متأكد من حذف هذا المزار؟")) {
      try {
        await deleteDoc(doc(db, "attractions", id));
        fetchAttractions();
      } catch (error) {

      }
    }
  };

  const handleTourDelete = async (id) => {
    if (window.confirm("هل أنت متأكد من حذف هذه الجولة؟")) {
      try {
        await deleteDoc(doc(db, "tours", id));
        fetchTours();
      } catch (error) {

      }
    }
  };

  const resetAttractionForm = () => {
    setAttractionFormData({
      name: "",
      location: "",
      description: "",
      visitingHours: "",
      address: "",
      category: "مساجد",
      imageUrl: "",
      imagePath: "",
    });
    setEditingAttraction(null);
    setShowAttractionForm(false);
  };

  const resetTourForm = () => {
    setTourFormData({
      title: "",
      description: "",
      duration: "",
      price: "",
      imageUrl: "",
      imagePath: "",
      features: [
        { icon: "users", text: "مجموعة صغيرة" },
        { icon: "bus", text: "نقل مكيف" },
        { icon: "food", text: "وجبة غداء" },
      ],
      tripDate: "",
      tripTime: "",
    });
    setEditingTour(null);
    setShowTourForm(false);
  };

  const updateTourFeature = (index, field, value) => {
    setTourFormData((prev) => ({
      ...prev,
      features: prev.features.map((feature, i) =>
        i === index ? { ...feature, [field]: value } : feature
      ),
    }));
  };

  const addTourFeature = () => {
    setTourFormData((prev) => ({
      ...prev,
      features: [...prev.features, { icon: "users", text: "" }],
    }));
  };

  const removeTourFeature = (index) => {
    setTourFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
          إدارة المزارات والجولات
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setShowAttractionForm(true);
              setActiveTab("attractions");
            }}
            className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-md hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center gap-2"
          >
            <FaPlus /> إضافة مزار جديد
          </button>
          <button
            onClick={() => {
              setShowTourForm(true);
              setActiveTab("tours");
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <FaPlus /> إضافة جولة سياحية
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab("attractions")}
          className={`px-4 py-2 font-medium ${
            activeTab === "attractions"
              ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          المزارات ({attractions.length})
        </button>
        <button
          onClick={() => setActiveTab("tours")}
          className={`px-4 py-2 font-medium ${
            activeTab === "tours"
              ? "text-[hsl(173,100%,25%)] border-b-2 border-[hsl(173,100%,25%)]"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          الجولات السياحية ({tours.length})
        </button>
      </div>

      {/* Attractions Tab */}
      {activeTab === "attractions" && (
        <>
          {showAttractionForm && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">
                {editingAttraction ? "تعديل المزار" : "إضافة مزار جديد"}
              </h2>
              <form onSubmit={handleAttractionSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      اسم المزار
                    </label>
                    <input
                      type="text"
                      value={attractionFormData.name}
                      onChange={(e) =>
                        setAttractionFormData({
                          ...attractionFormData,
                          name: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      الموقع
                    </label>
                    <select
                      value={attractionFormData.location}
                      onChange={(e) =>
                        setAttractionFormData({
                          ...attractionFormData,
                          location: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    >
                      <option value="">اختر الموقع</option>
                      <option value="مكة المكرمة">مكة المكرمة</option>
                      <option value="المدينة المنورة">المدينة المنورة</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      الفئة
                    </label>
                    <select
                      value={attractionFormData.category}
                      onChange={(e) =>
                        setAttractionFormData({
                          ...attractionFormData,
                          category: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    >
                      <option value="مساجد">مساجد</option>
                      <option value="معالم تاريخية">معالم تاريخية</option>
                      <option value="جبال">جبال</option>
                      <option value="مقابر">مقابر</option>
                      <option value="متاحف">متاحف</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      وقت الزيارة
                    </label>
                    <input
                      type="text"
                      value={attractionFormData.visitingHours}
                      onChange={(e) =>
                        setAttractionFormData({
                          ...attractionFormData,
                          visitingHours: e.target.value,
                        })
                      }
                      placeholder="مثال: 8 صباحاً - 6 مساءً"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    العنوان التفصيلي
                  </label>
                  <input
                    type="text"
                    value={attractionFormData.address}
                    onChange={(e) =>
                      setAttractionFormData({
                        ...attractionFormData,
                        address: e.target.value,
                      })
                    }
                    placeholder="مثال: جبل النور، مكة المكرمة"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الوصف
                  </label>
                  <textarea
                    value={attractionFormData.description}
                    onChange={(e) =>
                      setAttractionFormData({
                        ...attractionFormData,
                        description: e.target.value,
                      })
                    }
                    rows="4"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    صورة المزار
                  </label>
                  <ImageUploader
                    onImageUpload={(imageUrl, imagePath) =>
                      setAttractionFormData({
                        ...attractionFormData,
                        imageUrl,
                        imagePath,
                      })
                    }
                    currentImageUrl={attractionFormData.imageUrl}
                    uploadPath="attractions"
                    label="اضغط أو اسحب صورة المزار هنا للرفع"
                  />
                </div>
                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-md hover:bg-green-800 transition-colors disabled:opacity-50"
                  >
                    {loading
                      ? "جاري الحفظ..."
                      : editingAttraction
                      ? "تحديث"
                      : "حفظ"}
                  </button>
                  <button
                    type="button"
                    onClick={resetAttractionForm}
                    className="bg-gray-500 text-white px-6 py-2 rounded-md hover:bg-gray-600 transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)] mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                    <div className="absolute top-2 right-2 bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded text-sm flex items-center gap-1">
                      <FaMapMarkerAlt />
                      {attraction.location}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {attraction.name}
                      </h3>
                      <span className="bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded-full text-xs">
                        {attraction.category}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {attraction.description}
                    </p>
                    <div className="space-y-1 mb-4">
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FaClock />
                        <span>{attraction.visitingHours}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FaMap />
                        <span>{attraction.address}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAttractionEdit(attraction)}
                        className="flex-1 bg-blue-500 text-white px-3 py-2 rounded-md hover:bg-blue-600 transition-colors text-sm flex items-center justify-center gap-1"
                      >
                        <FaEdit /> تعديل
                      </button>
                      <button
                        onClick={() => handleAttractionDelete(attraction.id)}
                        className="flex-1 bg-red-500 text-white px-3 py-2 rounded-md hover:bg-red-600 transition-colors text-sm flex items-center justify-center gap-1"
                      >
                        <FaTrash /> حذف
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {attractions.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-500">
              لا توجد مزارات مضافة بعد. ابدأ بإضافة مزار جديد.
            </div>
          )}
        </>
      )}

      {/* Tours Tab */}
      {activeTab === "tours" && (
        <>
          {showTourForm && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">
                {editingTour ? "تعديل الجولة" : "إضافة جولة سياحية جديدة"}
              </h2>
              <form onSubmit={handleTourSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      عنوان الجولة
                    </label>
                    <input
                      type="text"
                      value={tourFormData.title}
                      onChange={(e) =>
                        setTourFormData({
                          ...tourFormData,
                          title: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      مدة الجولة
                    </label>
                    <input
                      type="text"
                      value={tourFormData.duration}
                      onChange={(e) =>
                        setTourFormData({
                          ...tourFormData,
                          duration: e.target.value,
                        })
                      }
                      placeholder="مثال: 6 ساعات"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      السعر
                    </label>
                    <input
                      type="number"
                      value={tourFormData.price}
                      onChange={(e) =>
                        setTourFormData({
                          ...tourFormData,
                          price: e.target.value,
                        })
                      }
                      placeholder="مثال: 300"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      تاريخ الرحلة
                    </label>
                    <input
                      type="date"
                      value={tourFormData.tripDate}
                      onChange={(e) =>
                        setTourFormData({
                          ...tourFormData,
                          tripDate: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      وقت الرحلة
                    </label>
                    <input
                      type="time"
                      value={tourFormData.tripTime}
                      onChange={(e) =>
                        setTourFormData({
                          ...tourFormData,
                          tripTime: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    وصف الجولة
                  </label>
                  <textarea
                    value={tourFormData.description}
                    onChange={(e) =>
                      setTourFormData({
                        ...tourFormData,
                        description: e.target.value,
                      })
                    }
                    rows="4"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    صورة الجولة
                  </label>
                  <SingleImageUploader
                    onImageUpload={(imageUrl, imagePath) =>
                      setTourFormData({ ...tourFormData, imageUrl, imagePath })
                    }
                    currentImageUrl={tourFormData.imageUrl}
                    uploadPath="tours"
                    label="اضغط أو اسحب صورة الجولة هنا للرفع"
                  />
                </div>

                {/* Tour Features */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    مميزات الجولة
                  </label>
                  <div className="space-y-2">
                    {tourFormData.features.map((feature, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <select
                          value={feature.icon}
                          onChange={(e) =>
                            updateTourFeature(index, "icon", e.target.value)
                          }
                          className="px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          <option value="users">مجموعة صغيرة</option>
                          <option value="bus">نقل مكيف</option>
                          <option value="food">وجبة غداء</option>
                        </select>
                        <input
                          type="text"
                          value={feature.text}
                          onChange={(e) =>
                            updateTourFeature(index, "text", e.target.value)
                          }
                          placeholder="نص الميزة"
                          className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeTourFeature(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addTourFeature}
                      className="text-[hsl(173,100%,25%)] hover:text-green-700 text-sm"
                    >
                      + إضافة ميزة
                    </button>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-md hover:bg-green-800 transition-colors disabled:opacity-50"
                  >
                    {loading ? "جاري الحفظ..." : editingTour ? "تحديث" : "حفظ"}
                  </button>
                  <button
                    type="button"
                    onClick={resetTourForm}
                    className="bg-gray-500 text-white px-6 py-2 rounded-md hover:bg-gray-600 transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)] mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tours.map((tour) => (
                <div
                  key={tour.id}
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
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      {tour.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {tour.description}
                    </p>
                    <div className="space-y-1 mb-4">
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
                    <div className="text-center mb-4">
                      <span className="text-lg font-bold text-[hsl(173,100%,25%)]">
                        {tour.price} ريال
                      </span>
                      <span className="text-gray-500 text-xs">/ للشخص</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleTourEdit(tour)}
                        className="flex-1 bg-blue-500 text-white px-3 py-2 rounded-md hover:bg-blue-600 transition-colors text-sm flex items-center justify-center gap-1"
                      >
                        <FaEdit /> تعديل
                      </button>
                      <button
                        onClick={() => handleTourDelete(tour.id)}
                        className="flex-1 bg-red-500 text-white px-3 py-2 rounded-md hover:bg-red-600 transition-colors text-sm flex items-center justify-center gap-1"
                      >
                        <FaTrash /> حذف
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tours.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-500">
              لا توجد جولات مضافة بعد. ابدأ بإضافة جولة جديدة.
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
};

export default AdminAttractions;
