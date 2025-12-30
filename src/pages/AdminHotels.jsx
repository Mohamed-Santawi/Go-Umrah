import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import { db, auth } from "../firebase/config";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate, useLocation } from "react-router-dom";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { FaPlus, FaEdit, FaTrash, FaEye } from "react-icons/fa";

const AdminHotels = () => {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    location: "makkah",
    rating: 4.5,
    roomPrices: { double: "", triple: "", quadruple: "" },
    weekendPrices: { double: "", triple: "", quadruple: "" },
    images: [],
    amenities: [],
    distanceToHaram: "",
    address: "",
    description: "",
    options: [],
    weekendEnabled: false,
    weekendDays: [4, 5], // Thursday (4), Friday (5)
    availableFrom: "",
    availableTo: "",
  });

  const availableAmenities = [
    "واي فاي",
    "موقف سيارات",
    "مسبح",
    "مطعم",
    "مصاعد",
    "مكيف هواء",
    "خدمة الغرف",
    "صالة رياضية",
    "سبا",
    "خدمة النقل",
    "البطاقات الإتمانية",
    "المساعدة",
  ];

  const navigate = useNavigate();
  const location = useLocation();

  // Auth check with permissions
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

      // User has permission, fetch hotels
      fetchHotels();
    });

    return () => unsubscribe();
  }, [navigate, location.pathname]);

  const fetchHotels = async () => {
    try {
      // Fetch from both collections to get all hotels
      const [hotelsSnapshot, adminHotelsSnapshot] = await Promise.all([
        getDocs(collection(db, "hotels")),
        getDocs(collection(db, "adminHotels")),
      ]);

      const hotelsData = [
        ...hotelsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          sourceCollection: "hotels",
        })),
        ...adminHotelsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          sourceCollection: "adminHotels",
        })),
      ];

      setHotels(hotelsData);
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFormData((prev) => ({
        ...prev,
        images: [{ url, file }],
      }));
    }
  };

  const handleImageRemove = () => {
    setFormData((prev) => ({
      ...prev,
      images: [],
    }));
  };

  const handleAmenityToggle = (amenity) => {
    setFormData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  // Weekend handlers
  const toggleWeekendEnabled = () => {
    setFormData((prev) => ({ ...prev, weekendEnabled: !prev.weekendEnabled }));
  };
  const toggleWeekendDay = (dayNumber) => {
    setFormData((prev) => {
      const has = prev.weekendDays.includes(dayNumber);
      return {
        ...prev,
        weekendDays: has
          ? prev.weekendDays.filter((d) => d !== dayNumber)
          : [...prev.weekendDays, dayNumber],
      };
    });
  };

  // Hotel options handlers
  const addOption = () => {
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, { name: "", price: "" }],
    }));
  };

  const removeOption = (index) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  const handleOptionChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.options];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, options: updated };
    });
  };

  const uploadImage = async (file) => {
    if (!file) return "";
    const storage = getStorage();
    const storageRef = ref(storage, `hotels/${Date.now()}_${file.name}`);

    try {
      const uploadResult = await uploadBytes(storageRef, file);

      const url = await getDownloadURL(storageRef);

      return url;
    } catch (err) {

      throw err;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let imageUrl = "";
      if (formData.images.length > 0 && formData.images[0].file) {

        imageUrl = await uploadImage(formData.images[0].file);
      } else if (formData.images.length > 0 && formData.images[0].url) {
        imageUrl = formData.images[0].url;
      }

      const hotelData = {
        name: formData.name,
        location: formData.location,
        rating: formData.rating,
        roomPrices: {
          double: Number(formData.roomPrices.double),
          triple: Number(formData.roomPrices.triple),
          quadruple: Number(formData.roomPrices.quadruple),
        },
        weekendPrices: {
          double: Number(formData.weekendPrices.double),
          triple: Number(formData.weekendPrices.triple),
          quadruple: Number(formData.weekendPrices.quadruple),
        },
        imageUrl,
        amenities: formData.amenities,
        distanceToHaram: formData.distanceToHaram,
        address: formData.address,
        description: formData.description,
        options: (formData.options || []).map((opt) => ({
          name: opt.name || "",
          price: Number(opt.price) || 0,
        })),
        weekendEnabled: !!formData.weekendEnabled,
        weekendDays: Array.isArray(formData.weekendDays)
          ? formData.weekendDays
          : [4, 5],
        availableFrom: formData.availableFrom || "",
        availableTo: formData.availableTo || "",
        createdAt: new Date().toISOString(),
      };

      if (editingHotel) {
        // Update in the same collection where the hotel was originally saved
        const collectionName = editingHotel.sourceCollection || "hotels";
        await updateDoc(doc(db, collectionName, editingHotel.id), hotelData);
      } else {
        // Always save new hotels to the "hotels" collection
        await addDoc(collection(db, "hotels"), hotelData);
      }

      setFormData({
        name: "",
        location: "makkah",
        rating: 4.5,
        roomPrices: { double: "", triple: "", quadruple: "" },
        weekendPrices: { double: "", triple: "", quadruple: "" },
        images: [],
        amenities: [],
        distanceToHaram: "",
        address: "",
        description: "",
        options: [],
        weekendEnabled: false,
        weekendDays: [4, 5],
        availableFrom: "",
        availableTo: "",
      });
      setShowForm(false);
      setEditingHotel(null);
      fetchHotels();
    } catch (error) {

      alert("حدث خطأ أثناء حفظ الفندق");
    }
  };

  const handleEdit = (hotel) => {
    setEditingHotel(hotel);
    setFormData({
      name: hotel.name || "",
      location: hotel.location || "makkah",
      rating: hotel.rating || 4.5,
      roomPrices: hotel.roomPrices || {
        double: hotel.pricePerNight || hotel.price || "",
        triple: "",
        quadruple: "",
      },
      weekendPrices: hotel.weekendPrices || {
        double: "",
        triple: "",
        quadruple: "",
      },
      images: hotel.imageUrl ? [{ url: hotel.imageUrl }] : [],
      amenities: hotel.amenities || [],
      distanceToHaram: hotel.distanceToHaram || "",
      address: hotel.address || "",
      description: hotel.description || "",
      options: hotel.options || [],
      weekendEnabled: hotel.weekendEnabled || false,
      weekendDays: hotel.weekendDays || [4, 5],
      availableFrom: hotel.availableFrom || "",
      availableTo: hotel.availableTo || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (hotel) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الفندق؟")) {
      try {
        const collectionName = hotel.sourceCollection || "hotels";
        await deleteDoc(doc(db, collectionName, hotel.id));
        fetchHotels();
      } catch (error) {

        alert("حدث خطأ أثناء حذف الفندق");
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      location: "makkah",
      rating: 4.5,
      roomPrices: { double: "", triple: "", quadruple: "" },
      weekendPrices: { double: "", triple: "", quadruple: "" },
      images: [],
      amenities: [],
      distanceToHaram: "",
      address: "",
      description: "",
      options: [],
      weekendEnabled: false,
      weekendDays: [4, 5],
      availableFrom: "",
      availableTo: "",
    });
    setEditingHotel(null);
    setShowForm(false);
  };

  return (
    <AdminLayout>
      <Helmet>
        <title>إدارة الفنادق | لوحة التحكم</title>
        <meta
          name="description"
          content="إدارة فنادق مكة المكرمة والمدينة المنورة"
        />
      </Helmet>

      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
            إدارة الفنادق
          </h1>
          <button
            onClick={() => setShowForm(true)}
            className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors flex items-center gap-2"
          >
            <FaPlus /> إضافة فندق جديد
          </button>
        </div>

        {/* Hotel Form */}
        {showForm && (
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-semibold mb-4">
              {editingHotel ? "تعديل الفندق" : "إضافة فندق جديد"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    اسم الفندق
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    الموقع
                  </label>
                  <select
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  >
                    <option value="makkah">مكة المكرمة</option>
                    <option value="madinah">المدينة المنورة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    التقييم
                  </label>
                  <input
                    type="number"
                    name="rating"
                    value={formData.rating}
                    onChange={handleInputChange}
                    min="0"
                    max="5"
                    step="0.1"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    الأسعار حسب نوع الغرفة (ريال)
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        غرفة زوجي
                      </label>
                      <input
                        type="number"
                        name="double"
                        value={formData.roomPrices.double}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            roomPrices: {
                              ...prev.roomPrices,
                              double: e.target.value,
                            },
                          }))
                        }
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        غرفة ثلاثي
                      </label>
                      <input
                        type="number"
                        name="triple"
                        value={formData.roomPrices.triple}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            roomPrices: {
                              ...prev.roomPrices,
                              triple: e.target.value,
                            },
                          }))
                        }
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        غرفة رباعي
                      </label>
                      <input
                        type="number"
                        name="quadruple"
                        value={formData.roomPrices.quadruple}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            roomPrices: {
                              ...prev.roomPrices,
                              quadruple: e.target.value,
                            },
                          }))
                        }
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  العنوان
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوصف
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  صورة الفندق
                </label>
                <ImageUploader
                  images={formData.images}
                  onUpload={handleImageUpload}
                  onRemove={handleImageRemove}
                  multiple={false}
                  label="اضغط لرفع صورة الفندق"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الخدمات المتاحة
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {availableAmenities.map((amenity) => (
                    <label
                      key={amenity}
                      className="flex items-center space-x-2 space-x-reverse"
                    >
                      <input
                        type="checkbox"
                        checked={formData.amenities.includes(amenity)}
                        onChange={() => handleAmenityToggle(amenity)}
                        className="rounded border-gray-300 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)]"
                      />
                      <span className="text-sm text-gray-700">{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Hotel Options (extra add-ons) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الخيارات الإضافية (سعر يُضاف للحجز)
                </label>
                <div className="space-y-3">
                  {(formData.options || []).map((opt, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-1 md:grid-cols-7 gap-2 items-end"
                    >
                      <div className="md:col-span-4">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          اسم الخيار
                        </label>
                        <input
                          type="text"
                          value={opt.name}
                          onChange={(e) =>
                            handleOptionChange(index, "name", e.target.value)
                          }
                          placeholder="مثال: إفطار - نقل - ترقية غرفة"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 focus:border-transparent"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          السعر (ر.س)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={opt.price}
                          onChange={(e) =>
                            handleOptionChange(index, "price", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 focus:border-transparent"
                        />
                      </div>
                      <div className="md:col-span-1">
                        <button
                          type="button"
                          onClick={() => removeOption(index)}
                          className="w-full bg-red-500 text-white cursor-pointer px-3 py-2 rounded-lg hover:bg-red-600"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addOption}
                    className="bg-[hsl(173,100%,25%)] text-white cursor-pointer px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)]"
                  >
                    إضافة خيار
                  </button>
                </div>
              </div>

              {/* Weekend Pricing */}
              <div className="mt-6 p-4 border rounded-lg">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <input
                    type="checkbox"
                    checked={!!formData.weekendEnabled}
                    onChange={toggleWeekendEnabled}
                    className="rounded border-gray-300 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)]"
                  />
                  تفعيل سعر نهاية الأسبوع
                </label>
                {formData.weekendEnabled && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        أسعار نهاية الأسبوع حسب نوع الغرفة (ريال)
                      </label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            غرفة زوجي - نهاية الأسبوع
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.weekendPrices.double}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                weekendPrices: {
                                  ...prev.weekendPrices,
                                  double: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            غرفة ثلاثي - نهاية الأسبوع
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.weekendPrices.triple}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                weekendPrices: {
                                  ...prev.weekendPrices,
                                  triple: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            غرفة رباعي - نهاية الأسبوع
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.weekendPrices.quadruple}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                weekendPrices: {
                                  ...prev.weekendPrices,
                                  quadruple: e.target.value,
                                },
                              }))
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        أيام نهاية الأسبوع
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { n: 4, label: "الخميس" },
                          { n: 5, label: "الجمعة" },
                        ].map((d) => (
                          <label
                            key={d.n}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              checked={formData.weekendDays.includes(d.n)}
                              onChange={() => toggleWeekendDay(d.n)}
                              className="rounded border-gray-300 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)]"
                            />
                            {d.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Availability Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    متاح من تاريخ
                  </label>
                  <input
                    type="date"
                    name="availableFrom"
                    value={formData.availableFrom}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    اتركه فارغاً إذا كان الفندق متاح دائماً
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    متاح حتى تاريخ
                  </label>
                  <input
                    type="date"
                    name="availableTo"
                    value={formData.availableTo}
                    onChange={handleInputChange}
                    min={formData.availableFrom}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    اتركه فارغاً إذا كان الفندق متاح دائماً
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-6 py-2 rounded-lg hover:bg-[#0a6e3d] transition-colors"
                >
                  {editingHotel ? "تحديث" : "إضافة"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-500 text-white cursor-pointer px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Hotels List */}
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)] mx-auto"></div>
            <p className="mt-4 text-gray-600">جاري التحميل...</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الفندق
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الموقع
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      التقييم
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      السعر لليلة
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الإجراءات
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {hotels.map((hotel) => (
                    <tr key={hotel.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-12 w-12">
                            <img
                              className="h-12 w-12 rounded-lg object-cover"
                              src={hotel.imageUrl}
                              alt={hotel.name}
                            />
                          </div>
                          <div className="mr-4">
                            <div className="text-sm font-medium text-gray-900">
                              {hotel.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {hotel.address}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {hotel.location === "makkah"
                          ? "مكة المكرمة"
                          : "المدينة المنورة"}
                        {hotel.sourceCollection === "adminHotels" && (
                          <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                            قديم
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {hotel.rating} ⭐
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        زوجي: {hotel.roomPrices?.double ?? "-"} ريال
                        <br />
                        ثلاثي: {hotel.roomPrices?.triple ?? "-"} ريال
                        <br />
                        رباعي: {hotel.roomPrices?.quadruple ?? "-"} ريال
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(hotel)}
                            className="text-[hsl(173,100%,25%)] cursor-pointer hover:text-[hsl(173,100%,35%)]"
                          >
                            <FaEdit />
                          </button>
                          <button
                            onClick={() => handleDelete(hotel)}
                            className="text-red-600 hover:text-red-900 cursor-pointer"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminHotels;
