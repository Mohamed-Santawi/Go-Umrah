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

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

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
      console.error(err);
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
      title: "",
      description: "",
      imageUrl: "",
      imagePath: "",
      detailsLink: "",
      applyLink: "",
      order: 1,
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
    });
    setEditingVisa(visa);
    setShowForm(true);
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
        detailsLink: formData.detailsLink.trim(),
        applyLink: formData.applyLink.trim(),
        order: parseInt(formData.order),
        updatedAt: new Date(),
      };
      if (editingVisa) {
        await updateDoc(doc(db, "visas", editingVisa.id), visaData);
        setToast("تم تحديث التأشيرة بنجاح!");
      } else {
        await addDoc(collection(db, "visas"), {
          ...visaData,
          createdAt: new Date(),
        });
        setToast("تم إنشاء التأشيرة بنجاح!");
      }
      setShowForm(false);
      resetForm();
      fetchVisas();
    } catch (err) {
      setError("فشل في حفظ التأشيرة.");
      console.error(err);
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
          console.error("Could not delete image from storage:", storageError);
        }
      }
      await deleteDoc(doc(db, "visas", visa.id));
      setVisas((prev) => prev.filter((v) => v.id !== visa.id));
      setToast("تم حذف التأشيرة بنجاح!");
    } catch (err) {
      setError("فشل حذف التأشيرة.");
      console.error(err);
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
          updatedAt: new Date(),
        });
      }
      setVisas(updatedVisas);
      setToast("تم تغيير ترتيب التأشيرات بنجاح!");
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
        <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">أنواع التأشيرات</h1>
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
                            className="text-blue-600 hover:underline block"
                          >
                            التفاصيل
                          </a>
                        )}
                        {visa.applyLink && (
                          <a
                            href={visa.applyLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-green-600 hover:underline block"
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
      {/* Form Modal */}
      {showForm && (
        <div className=" fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-lg relative overflow-y-auto max-h-[97vh]">
            <button
              className="absolute top-2 left-2 text-gray-500 hover:text-gray-700 cursor-pointer"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>
            <h2 className="text-xl font-bold mb-6 text-[hsl(173,100%,25%)]">
              {editingVisa ? "تعديل التأشيرة" : "إضافة تأشيرة جديدة"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block mb-1 font-medium">اسم التأشيرة *</label>
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  type="text"
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">الوصف</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                  rows={3}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">رابط التفاصيل</label>
                <input
                  name="detailsLink"
                  value={formData.detailsLink}
                  onChange={handleInputChange}
                  type="text"
                  className="w-full p-2 border rounded"
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">رابط التقديم</label>
                <input
                  name="applyLink"
                  value={formData.applyLink}
                  onChange={handleInputChange}
                  type="text"
                  className="w-full p-2 border rounded"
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
                <label className="block mb-1 font-medium">صورة التأشيرة</label>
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
                    : editingVisa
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

export default AdminVisas;
