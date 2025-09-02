import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ImageUploader from "../components/ImageUploader";
import {
  FaBuilding,
  FaEnvelope,
  FaPhone,
  FaTag,
  FaImage,
  FaPaperPlane,
  FaEdit,
} from "react-icons/fa";
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  getDocs,
  orderBy,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase/config";

const AddAdvertise = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [formData, setFormData] = useState({
    companyName: "",
    email: "",
    phone: "",
    category: "",
    content: "", // Add content field
  });
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customFields, setCustomFields] = useState([]);
  const [customFieldValues, setCustomFieldValues] = useState({});

  const categories = [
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
    loadCustomFields();
  }, []);

  const loadCustomFields = async () => {
    try {
      const q = query(
        collection(db, "advertisementFormFields"),
        orderBy("order", "asc")
      );
      const querySnapshot = await getDocs(q);
      const fieldsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCustomFields(fieldsData);
    } catch (error) {
      console.error("Error loading custom fields:", error);
    }
  };

  // Redirect if not logged in
  if (!currentUser) {
    navigate("/login");
    return null;
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    const newImages = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
      name: file.name,
    }));
    setImages((prev) => [...prev, ...newImages]);
  };

  const handleImageRemove = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.companyName.trim()) {
      newErrors.companyName = "اسم الشركة مطلوب";
    }

    if (!formData.email.trim()) {
      newErrors.email = "البريد الإلكتروني مطلوب";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "البريد الإلكتروني غير صحيح";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "رقم الجوال مطلوب";
    } else if (!/^[+]?[0-9\s\-()]{8,}$/.test(formData.phone)) {
      newErrors.phone = "رقم الجوال غير صحيح";
    }

    if (!formData.category) {
      newErrors.category = "يرجى اختيار القسم";
    }

    if (!formData.content.trim()) {
      newErrors.content = "محتوى الإعلان مطلوب";
    }

    if (images.length === 0) {
      newErrors.images = "يرجى رفع صورة واحدة على الأقل";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    console.log("Starting advertisement submission...");

    try {
      // Upload images to Firebase Storage
      const uploadedImages = [];
      console.log("Uploading images...");
      for (const image of images) {
        const storageRef = ref(
          storage,
          `advertisements/${Date.now()}_${image.name}`
        );
        const snapshot = await uploadBytes(storageRef, image.file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        uploadedImages.push({
          name: image.name,
          url: downloadURL,
          type: image.file.type,
        });
        console.log("Uploaded image:", image.name);
      }

      const advertiseData = {
        ...formData,
        userId: currentUser.uid,
        userEmail: currentUser.email,
        userName: currentUser.displayName || currentUser.email,
        images: uploadedImages,
        status: "pending", // pending, approved, rejected
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        customFieldValues: customFieldValues, // Add custom fields to data
      };

      console.log("Saving advertisement data:", advertiseData);
      await addDoc(collection(db, "advertisements"), advertiseData);

      alert("تم إرسال الإعلان بنجاح! سيتم مراجعته من قبل الإدارة.");
      navigate("/advertises");
    } catch (error) {
      console.error("Error submitting advertisement:", error);
      alert("حدث خطأ أثناء إرسال الإعلان. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 pt-20">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
              اضف اعلانك
            </h1>
            <p className="text-gray-600">
              املأ النموذج التالي لإضافة إعلانك وسيتم مراجعته من قبل الإدارة
            </p>
          </div>

          {/* Form */}
          <div className="bg-white rounded-lg shadow-lg p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Company Name */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <FaBuilding className="text-[hsl(173,100%,25%)]" />
                  اسم الشركة *
                </label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent ${
                    errors.companyName ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="أدخل اسم الشركة"
                />
                {errors.companyName && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.companyName}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <FaEnvelope className="text-[hsl(173,100%,25%)]" />
                  البريد الإلكتروني *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent ${
                    errors.email ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="أدخل البريد الإلكتروني"
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <FaPhone className="text-[hsl(173,100%,25%)]" />
                  رقم الجوال *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent ${
                    errors.phone ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="أدخل رقم الجوال"
                />
                {errors.phone && (
                  <p className="text-red-500 text-sm mt-1">{errors.phone}</p>
                )}
              </div>

              {/* Category */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <FaTag className="text-[hsl(173,100%,25%)]" />
                  القسم *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent ${
                    errors.category ? "border-red-500" : "border-gray-300"
                  }`}
                >
                  <option value="">اختر القسم</option>
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="text-red-500 text-sm mt-1">{errors.category}</p>
                )}
              </div>

              {/* Content */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <FaEdit className="text-[hsl(173,100%,25%)]" />
                  محتوى الإعلان *
                </label>
                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  rows={6}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent ${
                    errors.content ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="اكتب محتوى الإعلان هنا..."
                />
                {errors.content && (
                  <p className="text-red-500 text-sm mt-1">{errors.content}</p>
                )}
              </div>

              {/* Image Upload */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <FaImage className="text-[hsl(173,100%,25%)]" />
                  رفع الصور *
                </label>
                <ImageUploader
                  images={images}
                  onUpload={handleImageUpload}
                  onRemove={handleImageRemove}
                  uploading={false} // Removed setUploading
                  multiple={true}
                  label="اضغط أو اسحب الصور هنا للرفع"
                />
                {errors.images && (
                  <p className="text-red-500 text-sm mt-1">{errors.images}</p>
                )}
              </div>

              {/* Custom Fields */}
              {customFields.map((field) => (
                <div key={field.id}>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    {field.label} {field.required && "*"}
                  </label>
                  {field.type === "textarea" ? (
                    <textarea
                      name={field.id}
                      value={customFieldValues[field.id] || ""}
                      onChange={(e) =>
                        setCustomFieldValues((prev) => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      placeholder={field.placeholder}
                      rows={4}
                      required={field.required}
                    />
                  ) : field.type === "select" ? (
                    <select
                      name={field.id}
                      value={customFieldValues[field.id] || ""}
                      onChange={(e) =>
                        setCustomFieldValues((prev) => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      required={field.required}
                    >
                      <option value="">اختر {field.label}</option>
                      {field.options.map((option, index) => (
                        <option key={index} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "checkbox" ? (
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        name={field.id}
                        checked={customFieldValues[field.id] || false}
                        onChange={(e) =>
                          setCustomFieldValues((prev) => ({
                            ...prev,
                            [field.id]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)] border-gray-300 rounded"
                        required={field.required}
                      />
                      <label className="mr-2 text-sm text-gray-700">
                        {field.placeholder}
                      </label>
                    </div>
                  ) : field.type === "radio" ? (
                    <div className="space-y-2">
                      {field.options.map((option, index) => (
                        <div key={index} className="flex items-center">
                          <input
                            type="radio"
                            name={field.id}
                            value={option}
                            checked={customFieldValues[field.id] === option}
                            onChange={(e) =>
                              setCustomFieldValues((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }))
                            }
                            className="h-4 w-4 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)] border-gray-300"
                            required={field.required}
                          />
                          <label className="mr-2 text-sm text-gray-700">
                            {option}
                          </label>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <input
                      type={field.type}
                      name={field.id}
                      value={customFieldValues[field.id] || ""}
                      onChange={(e) =>
                        setCustomFieldValues((prev) => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      placeholder={field.placeholder}
                      required={field.required}
                    />
                  )}
                </div>
              ))}

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[hsl(173,100%,25%)] cursor-pointer text-white py-3 px-6 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaPaperPlane />
                  {isSubmitting ? "جاري الإرسال..." : "ارسال النموذج"}
                </button>
              </div>
            </form>
          </div>

          {/* Info Box */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-blue-800 font-medium mb-2">معلومات مهمة:</h3>
            <ul className="text-blue-700 text-sm space-y-1">
              <li>• سيتم مراجعة إعلانك من قبل الإدارة قبل النشر</li>
              <li>• تأكد من صحة المعلومات المدخلة</li>
              <li>• الصور يجب أن تكون واضحة وذات جودة عالية</li>
              <li>• سيتم إشعارك عند الموافقة على الإعلان</li>
            </ul>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AddAdvertise;
