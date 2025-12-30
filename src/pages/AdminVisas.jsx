import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  addDoc,
  updateDoc,
} from "firebase/firestore";
import {
  ref,
  deleteObject,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import { FaPlus } from "react-icons/fa";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { useLocation } from "react-router-dom";

const AdminVisas = () => {
  const [visas, setVisas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingVisa, setEditingVisa] = useState(null);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    imageUrl: "",
    imagePath: "",
    detailsLink: "",
    applyLink: "",
    order: 1,
    imageWidth: 400,
    imageHeight: 200,
    customFields: [],
    cardSections: [],
  });
  const [uploading, setUploading] = useState(false);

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
    });
    return () => unsubscribe();
  }, [navigate, location.pathname]);

  // Fetch visas
  const fetchVisas = async () => {
    setLoading(true);
    setError("");
    try {
      const querySnapshot = await getDocs(collection(db, "visas"));
      const visasData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setVisas(visasData.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (err) {
      setError("فشل في تحميل التأشيرات.");

    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVisas();
  }, []);

  // Toast effect
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Form handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `visas/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setFormData((prev) => ({
        ...prev,
        imageUrl: url,
        imagePath: storageRef.fullPath,
      }));
    } catch (err) {
      setError("فشل رفع الصورة. حاول مرة أخرى.");

    }
    setUploading(false);
  };

  const handleRemoveImage = async () => {
    if (formData.imagePath) {
      try {
        await deleteObject(ref(storage, formData.imagePath));
      } catch (err) {

      }
    }
    setFormData((prev) => ({
      ...prev,
      imageUrl: "",
      imagePath: "",
    }));
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      imageUrl: "",
      imagePath: "",
      detailsLink: "",
      applyLink: "",
      order: 1,
      imageWidth: 400,
      imageHeight: 200,
      customFields: [],
      cardSections: [],
    });
    setEditingVisa(null);
  };

  const handleAdd = () => {
    resetForm();
    setFormData((prev) => ({ ...prev, order: visas.length + 1 }));
    setShowForm(true);
  };

  const handleEdit = (visa) => {
    setFormData({
      title: visa.title || "",
      description: visa.description || "",
      imageUrl: visa.imageUrl || "",
      imagePath: visa.imagePath || "",
      detailsLink: visa.detailsLink || "",
      applyLink: visa.applyLink || "",
      order: visa.order || 1,
      imageWidth: visa.imageWidth || 400,
      imageHeight: visa.imageHeight || 200,
      customFields: visa.customFields || [],
      cardSections: visa.cardSections || [],
    });
    setEditingVisa(visa);
    setShowForm(true);
  };

  // Helper function to normalize URLs
  const normalizeUrl = (url) => {
    if (!url || !url.trim()) {
      return "";
    }
    let normalizedUrl = url.trim();

    // If it doesn't start with http:// or https://, add https://
    if (
      !normalizedUrl.startsWith("http://") &&
      !normalizedUrl.startsWith("https://")
    ) {
      normalizedUrl = "https://" + normalizedUrl;
    }

    return normalizedUrl;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError("اسم التأشيرة مطلوب.");
      return;
    }
    setActionLoading(true);
    setError("");
    try {
      const visaData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        imageUrl: formData.imageUrl,
        imagePath: formData.imagePath,
        detailsLink: normalizeUrl(formData.detailsLink),
        applyLink: normalizeUrl(formData.applyLink),
        order: parseInt(formData.order),
        imageWidth: parseInt(formData.imageWidth),
        imageHeight: parseInt(formData.imageHeight),
        customFields: formData.customFields || [],
        cardSections: formData.cardSections || [],
        updatedAt: new Date().toISOString(),
      };
      if (editingVisa) {
        await updateDoc(doc(db, "visas", editingVisa.id), visaData);
        setToast("تم تحديث التأشيرة بنجاح!");
      } else {
        await addDoc(collection(db, "visas"), {
          ...visaData,
          createdAt: new Date().toISOString(),
        });
        setToast("تم إنشاء التأشيرة بنجاح!");
      }
      setShowForm(false);
      resetForm();
      fetchVisas();
    } catch (err) {
      setError("فشل في حفظ التأشيرة.");

    }
    setActionLoading(false);
  };

  const handleDelete = async (visa) => {
    if (!window.confirm("هل أنت متأكد من حذف هذه التأشيرة؟")) return;
    setActionLoading(true);
    setError("");
    try {
      if (visa.imagePath) {
        try {
          await deleteObject(ref(storage, visa.imagePath));
        } catch (storageError) {

        }
      }
      await deleteDoc(doc(db, "visas", visa.id));
      setVisas((prev) => prev.filter((v) => v.id !== visa.id));
      setToast("تم حذف التأشيرة بنجاح!");
    } catch (err) {
      setError("فشل حذف التأشيرة.");

    }
    setActionLoading(false);
  };

  const moveVisa = async (visaId, direction) => {
    const currentIndex = visas.findIndex((v) => v.id === visaId);
    if (currentIndex === -1) return;

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= visas.length) return;

    const newVisas = [...visas];
    const [movedVisa] = newVisas.splice(currentIndex, 1);
    newVisas.splice(newIndex, 0, movedVisa);

    // Update orders
    const updatedVisas = newVisas.map((visa, index) => ({
      ...visa,
      order: index + 1,
    }));

    setActionLoading(true);
    try {
      // Update all visas with new orders
      for (const visa of updatedVisas) {
        await updateDoc(doc(db, "visas", visa.id), {
          order: visa.order,
          updatedAt: new Date().toISOString(),
        });
      }
      setVisas(updatedVisas);
      setToast("تم تغيير ترتيب التأشيرات بنجاح!");
    } catch (err) {
      setError("فشل في تغيير الترتيب.");

    }
    setActionLoading(false);
  };

  return (
    <AdminLayout>
      {toast && (
        <div className="fixed z-50 px-6 py-3 text-white bg-green-500 rounded shadow-lg top-8 right-8">
          {toast}
        </div>
      )}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
          أنواع التأشيرات
        </h1>
        <button
          className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-md cursor-pointer hover:bg-[hsl(173,100%,20%)] transition-colors"
          onClick={handleAdd}
        >
          إضافة تأشيرة جديدة
        </button>
      </div>
      {loading ? (
        <div className="text-center text-gray-500">جاري التحميل...</div>
      ) : error ? (
        <div className="text-center text-red-600">{error}</div>
      ) : visas.length === 0 ? (
        <div className="text-center text-gray-500">لا توجد تأشيرات بعد.</div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <div className="overflow-x-auto bg-white rounded-lg shadow">
              <table className="w-full text-right">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-2 py-3 font-semibold w-20">الترتيب</th>
                    <th className="px-2 py-3 font-semibold w-20">صورة</th>
                    <th className="px-2 py-3 font-semibold w-40">الاسم</th>
                    <th className="px-2 py-3 font-semibold max-w-[180px]">
                      الوصف
                    </th>
                    <th className="px-2 py-3 font-semibold w-32">الروابط</th>
                    <th className="px-2 py-3 font-semibold w-32">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {visas.map((visa, index) => (
                    <tr key={visa.id} className="border-b align-top">
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => moveVisa(visa.id, "up")}
                            disabled={index === 0 || actionLoading}
                            className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↑
                          </button>
                          <span className="text-center font-semibold">
                            {visa.order || index + 1}
                          </span>
                          <button
                            onClick={() => moveVisa(visa.id, "down")}
                            disabled={
                              index === visas.length - 1 || actionLoading
                            }
                            className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↓
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        <img
                          src={
                            visa.imageUrl || "https://via.placeholder.com/40"
                          }
                          alt={visa.title}
                          className="object-cover w-10 h-10 rounded-md"
                        />
                      </td>
                      <td className="px-2 py-3">{visa.title}</td>
                      <td className="px-2 py-3 max-w-[180px] whitespace-normal break-words">
                        {visa.description}
                      </td>
                      <td className="px-2 py-3">
                        {visa.detailsLink && (
                          <a
                            href={visa.detailsLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline block text-sm"
                            title={visa.detailsLink}
                          >
                            التفاصيل
                          </a>
                        )}
                        {visa.applyLink && (
                          <a
                            href={visa.applyLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-green-600 hover:underline block text-sm"
                            title={visa.applyLink}
                          >
                            التقديم
                          </a>
                        )}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-2">
                          <button
                            className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                            onClick={() => handleEdit(visa)}
                          >
                            تعديل
                          </button>
                          <button
                            className="bg-red-500 cursor-pointer text-white px-3 py-1 rounded hover:bg-red-600"
                            onClick={() => handleDelete(visa)}
                            disabled={actionLoading}
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {/* Mobile Card List */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {visas.map((visa, index) => (
              <div
                key={visa.id}
                className="p-4 space-y-3 bg-white rounded-lg shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-800">
                      {visa.order || index + 1}
                    </span>
                    <h3 className="font-semibold text-gray-800">
                      {visa.title}
                    </h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveVisa(visa.id, "up")}
                      disabled={index === 0 || actionLoading}
                      className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveVisa(visa.id, "down")}
                      disabled={index === visas.length - 1 || actionLoading}
                      className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                    >
                      ↓
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <img
                    src={visa.imageUrl || "https://via.placeholder.com/60"}
                    alt={visa.title}
                    className="flex-shrink-0 object-cover w-16 h-16 rounded-md"
                  />
                  <div className="flex-1">
                    <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                      {visa.description}
                    </p>
                    {visa.detailsLink && (
                      <a
                        href={visa.detailsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-xs block mt-1"
                        title={visa.detailsLink}
                      >
                        رابط التفاصيل
                      </a>
                    )}
                    {visa.applyLink && (
                      <a
                        href={visa.applyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-green-600 hover:underline text-xs block mt-1"
                      >
                        رابط التقديم
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 justify-end mt-2">
                  <button
                    className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                    onClick={() => handleEdit(visa)}
                  >
                    تعديل
                  </button>
                  <button
                    className="bg-red-500 text-white cursor-pointer px-3 py-1 rounded hover:bg-red-600"
                    onClick={() => handleDelete(visa)}
                    disabled={actionLoading}
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {/* Full Page Form */}
      {showForm && (
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
              {editingVisa ? "تعديل التأشيرة" : "إضافة تأشيرة جديدة"}
            </h1>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingVisa(null);
                resetForm();
              }}
              className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 cursor-pointer"
            >
              إلغاء
            </button>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6">
            {/* Build Visa Card Section */}
              <div>
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                بناء بطاقة التأشيرة
              </h2>
              <div className="bg-blue-50 border-r-4 border-blue-500 p-4 mb-4 rounded">
                <p className="text-blue-800 font-medium mb-1">
                  📋 هذا القسم لإنشاء بطاقة التأشيرة
                </p>
                <p className="text-blue-700 text-sm">
                  الحقول والأقسام التي تضيفها هنا ستظهر في بطاقة التأشيرة على
                  صفحة التأشيرات. يمكنك إضافة اسم التأشيرة، الصورة، الحقول المخصصة،
                  وأقسام مثل المميزات.
                </p>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                أضف حقول مخصصة ستظهر في بطاقة التأشيرة - يمكنك إضافة حقول مختلفة
                حسب نوعها
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Side - Form Builder */}
                <div className="space-y-4">
                  {/* Basic Card Information */}
                  <div className="border-2 border-[hsl(173,100%,25%)] rounded-lg p-4 bg-blue-50">
                    <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                      معلومات البطاقة الأساسية
                    </h3>

                    {/* Visa Title */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        اسم التأشيرة *
                      </label>
                <input
                        type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="أدخل اسم التأشيرة"
                  required
                />
              </div>

                    {/* Visa Image */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        صورة التأشيرة الرئيسية
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                        {formData.imageUrl ? (
                          <div className="relative">
                            <img
                              src={formData.imageUrl}
                              alt="Visa preview"
                              className="w-full h-32 object-cover rounded-lg mb-2"
                            />
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                            >
                              حذف
                            </button>
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleImageUpload}
                              className="hidden"
                              id="visa-image-upload"
                            />
                            <label
                              htmlFor="visa-image-upload"
                              className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)] inline-block"
                            >
                              اختر صورة
                            </label>
                            <p className="text-xs text-gray-400 mt-2">
                              أو اسحب وأفلت الصورة هنا
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        الوصف القصير للبطاقة
                      </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="وصف قصير يظهر في بطاقة التأشيرة"
                />
              </div>

                    {/* Links */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        رابط التفاصيل
                      </label>
                <input
                        type="text"
                  name="detailsLink"
                  value={formData.detailsLink}
                  onChange={handleInputChange}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  placeholder="مثال: www.domain.com أو domain.com"
                />
                <p className="text-xs text-gray-500 mt-1">
                  يمكنك إدخال الرابط مع أو بدون http:// أو https://
                </p>
              </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        رابط التقديم
                      </label>
                      <input
                        type="text"
                        name="applyLink"
                        value={formData.applyLink}
                        onChange={handleInputChange}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="مثال: www.domain.com أو domain.com"
                      />
                    </div>

                    {/* Order and Image Dimensions */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          الترتيب
                        </label>
                <input
                          type="number"
                  name="order"
                  value={formData.order}
                  onChange={handleInputChange}
                  min="1"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                />
              </div>
                    </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                    عرض الصورة (px)
                  </label>
                  <input
                          type="number"
                    name="imageWidth"
                    value={formData.imageWidth}
                    onChange={handleInputChange}
                    min="100"
                    max="800"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                </div>
                <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                    ارتفاع الصورة (px)
                  </label>
                  <input
                          type="number"
                    name="imageHeight"
                    value={formData.imageHeight}
                    onChange={handleInputChange}
                    min="100"
                    max="600"
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                </div>
              </div>
                  </div>

                  {/* Custom Fields Section */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 mt-4">
                    <h3 className="text-md font-semibold mb-3 text-gray-700">
                      الحقول المخصصة
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      أضف حقول مخصصة ستظهر في بطاقة التأشيرة
                    </p>
                    {(formData.customFields || []).map((customField, index) => (
                      <div
                        key={index}
                        className="border border-gray-300 rounded-lg p-3 bg-white mb-3"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">
                            حقل #{index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const newCustomFields = (formData.customFields || []).filter(
                                (_, i) => i !== index
                              );
                              setFormData((prev) => ({
                                ...prev,
                                customFields: newCustomFields,
                              }));
                            }}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            حذف
                          </button>
                        </div>

                        <div className="space-y-2">
              <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              نوع الحقل
                            </label>
                            <select
                              value={customField.type || "text"}
                              onChange={(e) => {
                                const newCustomFields = [...(formData.customFields || [])];
                                newCustomFields[index] = {
                                  ...customField,
                                  type: e.target.value,
                                };
                                setFormData((prev) => ({
                                  ...prev,
                                  customFields: newCustomFields,
                                }));
                              }}
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            >
                              <option value="text">نص</option>
                              <option value="textarea">نص طويل</option>
                              <option value="number">رقم</option>
                              <option value="date">تاريخ</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              التسمية
                            </label>
                            <input
                              type="text"
                              value={customField.label || ""}
                              onChange={(e) => {
                                const newCustomFields = [...(formData.customFields || [])];
                                newCustomFields[index] = {
                                  ...customField,
                                  label: e.target.value,
                                };
                                setFormData((prev) => ({
                                  ...prev,
                                  customFields: newCustomFields,
                                }));
                              }}
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                              placeholder="مثال: المدة"
                />
              </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              القيمة
                            </label>
                            {customField.type === "textarea" ? (
                              <textarea
                                value={customField.value || ""}
                                onChange={(e) => {
                                  const newCustomFields = [...(formData.customFields || [])];
                                  newCustomFields[index] = {
                                    ...customField,
                                    value: e.target.value,
                                  };
                                  setFormData((prev) => ({
                                    ...prev,
                                    customFields: newCustomFields,
                                  }));
                                }}
                                rows="2"
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                                placeholder="أدخل القيمة"
                              />
                            ) : (
                              <input
                                type={customField.type === "number" ? "number" : customField.type === "date" ? "date" : "text"}
                                value={customField.value || ""}
                                onChange={(e) => {
                                  const newCustomFields = [...(formData.customFields || [])];
                                  newCustomFields[index] = {
                                    ...customField,
                                    value: e.target.value,
                                  };
                                  setFormData((prev) => ({
                                    ...prev,
                                    customFields: newCustomFields,
                                  }));
                                }}
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                                placeholder="أدخل القيمة"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          customFields: [
                            ...(prev.customFields || []),
                            {
                              label: "",
                              type: "text",
                              value: "",
                            },
                          ],
                        }));
                      }}
                      className="w-full bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded hover:bg-[hsl(173,100%,35%)] flex items-center justify-center gap-2 text-sm"
                    >
                      <FaPlus />
                      <span>إضافة حقل جديد</span>
                    </button>
                  </div>

                  {/* Card Sections */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 mt-4">
                    <h3 className="text-md font-semibold mb-3 text-gray-700">
                      أقسام البطاقة (مثل: المميزات)
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      أضف أقسام ستظهر في بطاقة التأشيرة مع عنوان ومحتوى
                    </p>
                    {(formData.cardSections || []).map((section, index) => (
                      <div
                        key={section.id || index}
                        className="border border-gray-300 rounded-lg p-3 bg-white mb-3"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">
                            قسم #{index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const newCardSections = (formData.cardSections || []).filter(
                                (_, i) => i !== index
                              );
                              setFormData((prev) => ({
                                ...prev,
                                cardSections: newCardSections,
                              }));
                            }}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            حذف
                          </button>
                        </div>

                        <div className="space-y-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              عنوان القسم
                            </label>
                            <input
                              type="text"
                              value={section.title || ""}
                              onChange={(e) => {
                                const newCardSections = [...(formData.cardSections || [])];
                                newCardSections[index] = {
                                  ...section,
                                  title: e.target.value,
                                };
                                setFormData((prev) => ({
                                  ...prev,
                                  cardSections: newCardSections,
                                }));
                              }}
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                              placeholder="مثال: المميزات"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              نوع المحتوى
                            </label>
                            <select
                              value={section.type || "text"}
                              onChange={(e) => {
                                const newCardSections = [...(formData.cardSections || [])];
                                newCardSections[index] = {
                                  ...section,
                                  type: e.target.value,
                                };
                                setFormData((prev) => ({
                                  ...prev,
                                  cardSections: newCardSections,
                                }));
                              }}
                              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            >
                              <option value="text">نص</option>
                              <option value="textarea">نص طويل</option>
                              <option value="list">قائمة</option>
                            </select>
                          </div>

                          {section.type === "list" ? (
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">
                                عناصر القائمة (كل عنصر في سطر منفصل)
                              </label>
                              <textarea
                                value={
                                  Array.isArray(section.items)
                                    ? section.items.join("\n")
                                    : ""
                                }
                                onChange={(e) => {
                                  const items = e.target.value
                                    .split("\n")
                                    .map((item) => item.trim())
                                    .filter((item) => item);
                                  const newCardSections = [...(formData.cardSections || [])];
                                  newCardSections[index] = {
                                    ...section,
                                    items,
                                  };
                                  setFormData((prev) => ({
                                    ...prev,
                                    cardSections: newCardSections,
                                  }));
                                }}
                                rows="5"
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                                placeholder="عنصر 1&#10;عنصر 2&#10;عنصر 3&#10;عنصر 4"
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                أدخل كل عنصر في سطر منفصل. سيتم عرضها كقائمة نقطية.
                              </p>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">
                                المحتوى
                              </label>
                              <textarea
                                value={section.content || ""}
                                onChange={(e) => {
                                  const newCardSections = [...(formData.cardSections || [])];
                                  newCardSections[index] = {
                                    ...section,
                                    content: e.target.value,
                                  };
                                  setFormData((prev) => ({
                                    ...prev,
                                    cardSections: newCardSections,
                                  }));
                                }}
                                rows="3"
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                                placeholder="أدخل المحتوى هنا..."
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          cardSections: [
                            ...(prev.cardSections || []),
                            {
                              id: Date.now().toString(),
                              title: "",
                              type: "text",
                              content: "",
                              items: [],
                            },
                          ],
                        }));
                      }}
                      className="w-full bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded hover:bg-[hsl(173,100%,35%)] flex items-center justify-center gap-2 text-sm"
                    >
                      <FaPlus />
                      <span>إضافة قسم جديد</span>
                    </button>
                  </div>
                </div>

                {/* Right Side - Live Preview */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-gray-800">
                    معاينة البطاقة
                  </h3>
                  <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden sticky top-4">
                    {/* Visa Card Preview */}
                    <div className="relative">
                      <img
                        src={
                          formData.imageUrl ||
                          `https://via.placeholder.com/${
                            formData.imageWidth || 400
                          }x${formData.imageHeight || 200}?text=صورة+التأشيرة`
                        }
                        alt={formData.title || "التأشيرة"}
                        className="w-full object-cover"
                        style={{
                          height: `${formData.imageHeight || 200}px`,
                          maxHeight: `${formData.imageHeight || 200}px`,
                          minHeight: `${formData.imageHeight || 200}px`,
                        }}
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-2">
                        {formData.title || "اسم التأشيرة"}
                      </h3>

                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {formData.description || "وصف التأشيرة..."}
                      </p>

                      {/* Custom Fields Preview */}
                      {formData.customFields &&
                        formData.customFields.length > 0 && (
                          <div className="mb-4 space-y-2">
                            {formData.customFields.map((field, index) => {
                              if (!field.value) return null;
                              return (
                                <div
                                  key={index}
                                  className="text-xs text-gray-600"
                                >
                                  {field.label && (
                                    <span className="font-medium text-[hsl(173,100%,25%)]">
                                      {field.label}:{" "}
                                    </span>
                                  )}
                                  {field.value}
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {/* Card Sections Preview */}
                      {formData.cardSections &&
                        formData.cardSections.length > 0 && (
                          <div className="mb-4 space-y-3">
                            {formData.cardSections.map((section, index) => {
                              if (!section.title) return null;
                              return (
                                <div
                                  key={section.id || index}
                                  className="border-t border-gray-200 pt-3"
                                >
                                  <h4 className="font-semibold mb-2 text-[hsl(173,100%,25%)] text-sm">
                                    {section.title}
                                  </h4>
                                  {section.type === "text" && section.content && (
                                    <p className="text-gray-600 text-xs line-clamp-2">
                                      {section.content}
                                    </p>
                                  )}
                                  {section.type === "textarea" &&
                                    section.content && (
                                      <p className="text-gray-600 text-xs line-clamp-2">
                                        {section.content}
                                      </p>
                                    )}
                                  {section.type === "list" &&
                                    Array.isArray(section.items) &&
                                    section.items.length > 0 && (
                                      <ul className="text-gray-600 text-xs list-disc list-inside space-y-1">
                                        {section.items.map((item, itemIndex) => (
                                          <li key={itemIndex}>{item}</li>
                                        ))}
                                      </ul>
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                      <div className="flex flex-col gap-3 mt-4">
                        {formData.detailsLink && formData.detailsLink.trim() && (
                          <a
                            href={formData.detailsLink.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[hsl(173,100%,25%)] text-center hover:text-[hsl(173,100%,20%)] font-semibold text-sm"
                          >
                            المزيد من التفاصيل
                          </a>
                        )}
                        {formData.applyLink && formData.applyLink.trim() ? (
                          <a
                            href={formData.applyLink.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block cursor-pointer bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 text-center w-full"
                          >
                            تقديم طلب {formData.title || "التأشيرة"}
                          </a>
                        ) : (
                          <button
                            type="button"
                            className="inline-block cursor-pointer bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 text-center w-full"
                          >
                            تقديم طلب {formData.title || "التأشيرة"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="text-center text-red-600 bg-red-50 p-4 rounded">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-4 pt-4 border-t">
                <button
                  type="button"
                  className="px-6 py-2 bg-gray-200 rounded hover:bg-gray-300 cursor-pointer"
                onClick={() => {
                  setShowForm(false);
                  setEditingVisa(null);
                  resetForm();
                }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                className="cursor-pointer px-6 py-2 rounded bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,35%)]"
                  disabled={actionLoading}
                >
                  {actionLoading
                    ? "جاري الحفظ..."
                    : editingVisa
                    ? "تحديث"
                    : "إضافة"}
                </button>
              </div>
            </form>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminVisas;
