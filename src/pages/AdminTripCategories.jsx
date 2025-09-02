import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminTripCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    imagePath: "",
    order: 1,
  });
  const [uploading, setUploading] = useState(false);

  // Auth check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Fetch categories
  const fetchCategories = async () => {
    setLoading(true);
    setError("");
    try {
      const querySnapshot = await getDocs(collection(db, "categories"));
      const categoriesData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCategories(
        categoriesData.sort((a, b) => (a.order || 0) - (b.order || 0))
      );
    } catch (err) {
      setError("فشل في تحميل الفئات.");
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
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
      // Auto-generate slug from name if name field is changed
      ...(name === "name" && {
        slug: value
          .toLowerCase()
          .replace(/[\u0600-\u06FF\s]+/g, "-") // Replace Arabic chars and spaces with dashes
          .replace(/[^\w-]+/g, "") // Remove special characters
          .replace(/--+/g, "-") // Replace multiple dashes with single dash
          .replace(/^-+/, "") // Remove leading dashes
          .replace(/-+$/, ""), // Remove trailing dashes
      }),
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `categories/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setFormData((prev) => ({
        ...prev,
        imageUrl: url,
        imagePath: storageRef.fullPath,
      }));
    } catch (err) {
      setError("فشل رفع الصورة. حاول مرة أخرى.");
      console.error(err);
    }
    setUploading(false);
  };

  const handleRemoveImage = async () => {
    if (formData.imagePath) {
      try {
        await deleteObject(ref(storage, formData.imagePath));
      } catch (err) {
        console.error("Error deleting image:", err);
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
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      imagePath: "",
      order: 1,
    });
    setEditingCategory(null);
  };

  const handleAdd = () => {
    resetForm();
    setFormData((prev) => ({ ...prev, order: categories.length + 1 }));
    setShowForm(true);
  };

  const handleEdit = (category) => {
    setFormData({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      imageUrl: category.imageUrl || "",
      imagePath: category.imagePath || "",
      order: category.order || 1,
    });
    setEditingCategory(category);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError("اسم الفئة مطلوب.");
      return;
    }
    setActionLoading(true);
    setError("");
    try {
      const categoryData = {
        name: formData.name.trim(),
        slug:
          formData.slug.trim() ||
          formData.name.toLowerCase().replace(/\s+/g, "-"),
        description: formData.description.trim(),
        imageUrl: formData.imageUrl,
        imagePath: formData.imagePath,
        order: parseInt(formData.order),
        updatedAt: new Date(),
      };
      if (editingCategory) {
        await updateDoc(
          doc(db, "categories", editingCategory.id),
          categoryData
        );
        setToast("تم تحديث الفئة بنجاح!");
      } else {
        await addDoc(collection(db, "categories"), {
          ...categoryData,
          createdAt: new Date(),
        });
        setToast("تم إنشاء الفئة بنجاح!");
      }
      setShowForm(false);
      resetForm();
      fetchCategories();
    } catch (err) {
      setError("فشل في حفظ الفئة.");
      console.error(err);
    }
    setActionLoading(false);
  };

  const handleDelete = async (category) => {
    if (!window.confirm("هل أنت متأكد من حذف هذه الفئة؟")) return;
    setActionLoading(true);
    setError("");
    try {
      if (category.imagePath) {
        try {
          await deleteObject(ref(storage, category.imagePath));
        } catch (storageError) {
          console.error("Could not delete image from storage:", storageError);
        }
      }
      await deleteDoc(doc(db, "categories", category.id));
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setToast("تم حذف الفئة بنجاح!");
    } catch (err) {
      setError("فشل حذف الفئة.");
      console.error(err);
    }
    setActionLoading(false);
  };

  const moveCategory = async (categoryId, direction) => {
    const currentIndex = categories.findIndex((c) => c.id === categoryId);
    if (currentIndex === -1) return;

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= categories.length) return;

    const newCategories = [...categories];
    const [movedCategory] = newCategories.splice(currentIndex, 1);
    newCategories.splice(newIndex, 0, movedCategory);

    // Update orders
    const updatedCategories = newCategories.map((category, index) => ({
      ...category,
      order: index + 1,
    }));

    setActionLoading(true);
    try {
      // Update all categories with new orders
      for (const category of updatedCategories) {
        await updateDoc(doc(db, "categories", category.id), {
          order: category.order,
          updatedAt: new Date(),
        });
      }
      setCategories(updatedCategories);
      setToast("تم تغيير ترتيب الفئات بنجاح!");
    } catch (err) {
      setError("فشل في تغيير الترتيب.");
      console.error(err);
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
        <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">فئات الرحلات</h1>
        <button
          className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-md cursor-pointer hover:bg-[hsl(173,100%,20%)] transition-colors"
          onClick={handleAdd}
        >
          إضافة فئة جديدة
        </button>
      </div>
      {loading ? (
        <div className="text-center text-gray-500">جاري التحميل...</div>
      ) : error ? (
        <div className="text-center text-red-600">{error}</div>
      ) : categories.length === 0 ? (
        <div className="text-center text-gray-500">لا توجد فئات بعد.</div>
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
                    <th className="px-2 py-3 font-semibold w-32">الرابط</th>
                    <th className="px-2 py-3 font-semibold max-w-[180px]">
                      الوصف
                    </th>
                    <th className="px-2 py-3 font-semibold w-32">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category, index) => (
                    <tr key={category.id} className="border-b align-top">
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => moveCategory(category.id, "up")}
                            disabled={index === 0 || actionLoading}
                            className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                          >
                            ↑
                          </button>
                          <span className="text-center font-semibold">
                            {category.order || index + 1}
                          </span>
                          <button
                            onClick={() => moveCategory(category.id, "down")}
                            disabled={
                              index === categories.length - 1 || actionLoading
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
                            category.imageUrl ||
                            "https://via.placeholder.com/40"
                          }
                          alt={category.name}
                          className="object-cover w-10 h-10 rounded-md"
                        />
                      </td>
                      <td className="px-2 py-3">{category.name}</td>
                      <td className="px-2 py-3">
                        <code className="px-2 py-1 text-sm bg-gray-100 rounded">
                          /trips/{category.slug}
                        </code>
                      </td>
                      <td className="px-2 py-3 max-w-[180px] whitespace-normal break-words">
                        {category.description || "لا يوجد وصف"}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-2">
                          <button
                            className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                            onClick={() => handleEdit(category)}
                          >
                            تعديل
                          </button>
                          <button
                            className="bg-red-500 cursor-pointer text-white px-3 py-1 rounded hover:bg-red-600"
                            onClick={() => handleDelete(category)}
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
            {categories.map((category, index) => (
              <div
                key={category.id}
                className="p-4 space-y-3 bg-white rounded-lg shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-800">
                      {category.order || index + 1}
                    </span>
                    <h3 className="font-semibold text-gray-800">
                      {category.name}
                    </h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveCategory(category.id, "up")}
                      disabled={index === 0 || actionLoading}
                      className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveCategory(category.id, "down")}
                      disabled={
                        index === categories.length - 1 || actionLoading
                      }
                      className="bg-gray-200 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                    >
                      ↓
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <img
                    src={category.imageUrl || "https://via.placeholder.com/60"}
                    alt={category.name}
                    className="flex-shrink-0 object-cover w-16 h-16 rounded-md"
                  />
                  <div className="flex-1">
                    <p className="mt-1 text-sm text-gray-500">
                      /trips/{category.slug}
                    </p>
                    {category.description && (
                      <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 justify-end mt-2">
                  <button
                    className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                    onClick={() => handleEdit(category)}
                  >
                    تعديل
                  </button>
                  <button
                    className="bg-red-500 text-white cursor-pointer px-3 py-1 rounded hover:bg-red-600"
                    onClick={() => handleDelete(category)}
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
      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-lg relative overflow-y-auto max-h-[97vh]">
            <button
              className="absolute top-2 left-2 text-gray-500 hover:text-gray-700 cursor-pointer"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>
            <h2 className="text-xl font-bold mb-6 text-[hsl(173,100%,25%)]">
              {editingCategory ? "تعديل الفئة" : "إضافة فئة جديدة"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block mb-1 font-medium">اسم الفئة *</label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  type="text"
                  className="w-full p-2 border rounded"
                  placeholder="مثال: رحلات عمرة كاملة"
                  required
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">الرابط (Slug)</label>
                <input
                  name="slug"
                  value={formData.slug}
                  onChange={handleInputChange}
                  type="text"
                  className="w-full p-2 border rounded"
                  placeholder="complete-trips"
                />
                <p className="mt-1 text-sm text-gray-500">
                  سيتم إنشاؤه تلقائياً من اسم الفئة إذا تُرك فارغاً
                </p>
              </div>
              <div>
                <label className="block mb-1 font-medium">الوصف</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="وصف الفئة..."
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">الترتيب</label>
                <input
                  name="order"
                  value={formData.order}
                  onChange={handleInputChange}
                  type="number"
                  min="1"
                  className="w-full p-2 border rounded"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">صورة الفئة</label>
                <ImageUploader
                  images={formData.imageUrl ? [{ url: formData.imageUrl }] : []}
                  onUpload={handleImageUpload}
                  onRemove={handleRemoveImage}
                  uploading={uploading}
                  multiple={false}
                  label="اضغط أو اسحب الصورة هنا للرفع"
                  accept="image/*"
                />
              </div>
              {error && <div className="text-center text-red-600">{error}</div>}
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  className="px-6 py-2 bg-gray-200 rounded hover:bg-gray-300 cursor-pointer"
                  onClick={() => setShowForm(false)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="cursor-pointer px-6 py-2 rounded bg-[hsl(173,100%,25%)] text-white hover:bg-green-800"
                  disabled={actionLoading}
                >
                  {actionLoading
                    ? "جاري الحفظ..."
                    : editingCategory
                    ? "تحديث"
                    : "إضافة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminTripCategories;
