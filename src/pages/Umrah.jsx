import React, { useState, useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { FaHome, FaGlobe, FaCogs } from "react-icons/fa";
import { getFormFields } from "../services/formFieldsApi";
import SingleImageUploader from "../components/SingleImageUploader";
import { db, auth } from "../firebase/config";
import { collection, addDoc } from "firebase/firestore";

const Umrah = () => {
  const navigate = useNavigate();
  const [showFlexibleModal, setShowFlexibleModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [formFields, setFormFields] = useState([]);
  const [formValues, setFormValues] = useState({});
  const [formImages, setFormImages] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Trip categories mapping
  const tripCategories = {
    domestic: {
      title: "عمرة الداخل",
      description: "باقات متنوعة للمعتمرين من كافة مدن المملكة",
      icon: FaHome,
      color: "amber",
    },
    international: {
      title: "عمرة الخارج",
      description: "برامج متكاملة للمعتمرين من خارج المملكة",
      icon: FaGlobe,
      color: "amber",
    },
    flexible: {
      title: "عمرة مرنة",
      description:
        "صمم رحلتك بنفسك! اختر الفنادق، ووسائل النقل، والخدمات الإضافية",
      icon: FaCogs,
      color: "amber",
    },
  };

  // Load form configuration when modal opens
  useEffect(() => {
    if (showFlexibleModal && selectedCategory) {
      setLoading(true);
      getFormFields("trip")
        .then((fields) => {
          const fieldsArray = fields || [];
          setFormFields(fieldsArray);

          // Set default values
          const initial = {};
          fieldsArray.forEach((f) => {
            if (f.type === "radio" || f.type === "select") {
              initial[f.label] = f.options?.[0]?.label || "";
            } else if (f.type === "checkbox") {
              initial[f.label] = [];
              if (f.hasOtherOption) {
                initial[`${f.label}_other`] = false;
                initial[`${f.label}_other_text`] = "";
              }
            } else {
              initial[f.label] = "";
            }
          });
          setFormValues(initial);
          setFormImages({});
          setLoading(false);
        })
        .catch((error) => {
          console.error("❌ Umrah - Error loading fields:", error);
          setLoading(false);
        });
    }
  }, [showFlexibleModal, selectedCategory]);

  const handleCategorySelect = (categoryKey) => {
    setSelectedCategory(categoryKey);
    setShowFlexibleModal(true);
  };

  const handleFormChange = (label, value) => {
    setFormValues((prev) => ({ ...prev, [label]: value }));
  };

  const handleImageUpload = (label, imageUrl) => {
    setFormImages((prev) => ({ ...prev, [label]: imageUrl }));
  };

  const calculateFinalPrice = () => {
    let basePrice = 1260; // Base price for flexible trips

    formFields.forEach((f) => {
      if ((f.type === "radio" || f.type === "select") && f.options?.length) {
        const selected = f.options.find(
          (opt) => opt.label === formValues[f.label]
        );
        if (selected && selected.extra) {
          basePrice += Number(selected.extra);
        }
      }

      // Handle checkbox fields with multiple selections
      if (f.type === "checkbox" && f.options?.length) {
        const selectedValues = formValues[f.label] || [];
        selectedValues.forEach((selectedLabel) => {
          const option = f.options.find((opt) => opt.label === selectedLabel);
          if (option && option.extra) {
            basePrice += Number(option.extra);
          }
        });
      }
    });

    return basePrice;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Create submission data
      const submissionData = {
        productType: "trip",
        productName: selectedCategory
          ? tripCategories[selectedCategory]?.title
          : "الباقة المميزة",
        productId: selectedCategory || "flexible",
        totalPrice: calculateFinalPrice(),
        originalPrice: calculateFinalPrice(),
        customerName:
          formValues["اسم المعتمر"] || auth.currentUser?.displayName || "",
        customerPhone:
          auth.currentUser?.phoneNumber ||
          auth.currentUser?.phone ||
          formValues["رقم الهاتف"] ||
          "-",
        customerEmail:
          auth.currentUser?.email || formValues["البريد الإلكتروني"] || "-",
        userId: auth.currentUser?.uid || "guest",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),

        // Trip-specific data
        tripCategory: selectedCategory,
        tripFormData: formValues,
        tripImages: formImages,
      };


      // Add submission to Firestore
      const submissionRef = await addDoc(
        collection(db, "umrahFormSubmissions"),
        submissionData
      );

      console.log(
        "Form submission created successfully with ID:",
        submissionRef.id
      );

      // Close the modal
      setShowFlexibleModal(false);
      setSelectedCategory(null);

      // Show success message
      alert("تم إرسال النموذج بنجاح! سنتواصل معك قريباً.");
    } catch (error) {
      console.error("Error submitting form:", error);
      alert("حدث خطأ أثناء إرسال النموذج. الرجاء المحاولة مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <main className="bg-gray-50 py-20 px-4 min-h-[60vh] mt-16">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl mb-6 font-extrabold text-[hsl(173,100%,25%)] relative">
              باقات العمرة
              <span className="absolute bottom-[-12px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h1>
            <p className="text-lg text-gray-500 mt-4 max-w-3xl mx-auto">
              سواء كنتم داخل المملكة أو قادمين من الخارج، أو ترغبون في تصميم
              رحلتكم الخاصة، لدينا الباقة المثالية التي تلبي تطلعاتكم لرحلة عمرة
              لا تُنسى.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-12 max-w-6xl mx-auto">
            <div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-amber-500 cursor-pointer group"
              onClick={() => navigate("/umrah/domestic")}
            >
              <div className="p-4 bg-amber-100 rounded-full mb-6">
                <FaHome className="h-10 w-10 text-amber-700" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                عمرة الداخل
              </h3>
              <p className="text-gray-600 flex-grow mb-6">
                باقات متنوعة للمعتمرين من كافة مدن المملكة، مع خيارات متعددة
                للفنادق والنقل لتجربة مريحة ومميزة.
              </p>
              <div className="flex items-center text-amber-600 font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>اكتشف الباقات</span>
                <FaHome className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
            <div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-amber-500 cursor-pointer group"
              onClick={() => navigate("/umrah/international")}
            >
              <div className="p-4 bg-amber-100 rounded-full mb-6">
                <FaGlobe className="h-10 w-10 text-amber-700" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                عمرة الخارج
              </h3>
              <p className="text-gray-500 flex-grow mb-6">
                برامج متكاملة للمعتمرين من خارج المملكة تشمل الاستقبال والتوديع،
                والإقامة الفاخرة، والنقل المريح بين المشاعر.
              </p>
              <div className="flex items-center text-amber-600 font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>اكتشف الباقات</span>
                <FaGlobe className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
            <div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-amber-500 cursor-pointer group"
              onClick={() => handleCategorySelect("flexible")}
            >
              <div className="p-4 bg-amber-100 rounded-full mb-6">
                <FaCogs className="h-10 w-10 text-amber-700" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                عمرة مرنة
              </h3>
              <p className="text-gray-500 flex-grow mb-6">
                صمم رحلتك بنفسك! اختر الفنادق، ووسائل النقل، والخدمات الإضافية
                التي تناسبك للحصول على تجربة عمرة مخصصة بالكامل.
              </p>
              <div className="flex items-center text-amber-600 font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>صمم باقتك</span>
                <FaCogs className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {showFlexibleModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4">
              <div className="bg-white rounded-lg shadow-lg w-full max-w-6xl p-8 relative max-h-[95vh] flex flex-col">
                <button
                  className="absolute top-4 right-4 cursor-pointer text-gray-500 hover:text-red-600 text-3xl font-bold"
                  onClick={() => {
                    setShowFlexibleModal(false);
                    setSelectedCategory(null);
                  }}
                  aria-label="إغلاق"
                >
                  ×
                </button>
                <h2 className="text-3xl font-bold mb-12 text-center text-[hsl(173,100%,25%)]">
                  حجز الباقة:{" "}
                  {selectedCategory
                    ? tripCategories[selectedCategory]?.title
                    : "الباقة المميزة"}
                </h2>

                {loading ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="space-y-6 overflow-y-auto flex-1 pr-2"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 px-4">
                      {formFields.map((field, index) => (
                        <div
                          key={index}
                          className={
                            field.type === "textarea" ||
                            field.type === "checkbox"
                              ? "lg:col-span-3"
                              : ""
                          }
                        >
                          {field.type === "text" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <input
                                className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                placeholder={field.placeholder || field.label}
                                required={field.required}
                                type="text"
                                value={formValues[field.label] || ""}
                                onChange={(e) =>
                                  handleFormChange(field.label, e.target.value)
                                }
                              />
                            </div>
                          )}

                          {field.type === "tel" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <input
                                className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                placeholder={field.placeholder || field.label}
                                required={field.required}
                                type="tel"
                                value={formValues[field.label] || ""}
                                onChange={(e) =>
                                  handleFormChange(field.label, e.target.value)
                                }
                              />
                            </div>
                          )}

                          {field.type === "email" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <input
                                className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                placeholder={field.placeholder || field.label}
                                required={field.required}
                                type="email"
                                value={formValues[field.label] || ""}
                                onChange={(e) =>
                                  handleFormChange(field.label, e.target.value)
                                }
                              />
                            </div>
                          )}

                          {field.type === "date" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <input
                                className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                placeholder={field.placeholder || field.label}
                                required={field.required}
                                type="date"
                                value={formValues[field.label] || ""}
                                onChange={(e) =>
                                  handleFormChange(field.label, e.target.value)
                                }
                              />
                            </div>
                          )}

                          {field.type === "textarea" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <textarea
                                className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                placeholder={field.placeholder || field.label}
                                required={field.required}
                                rows={4}
                                value={formValues[field.label] || ""}
                                onChange={(e) =>
                                  handleFormChange(field.label, e.target.value)
                                }
                              />
                            </div>
                          )}

                          {/* Number input with increment/decrement buttons */}
                          {(field.label === "عدد البالغين" ||
                            field.label === "عدد الاطفال" ||
                            field.label === "عدد الرضع" ||
                            field.label === "مدة الفترة المكيه" ||
                            field.label === "مدة الفترة المدنية" ||
                            field.label === "مدة البرنامج") && (
                            <div>
                              <div className="flex items-center mt-4 justify-center space-x-4 rtl:space-x-reverse">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const currentValue =
                                      parseInt(formValues[field.label]) || 0;
                                    if (currentValue > 0) {
                                      handleFormChange(
                                        field.label,
                                        currentValue - 1
                                      );
                                    }
                                  }}
                                  className="w-10 h-10 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center justify-center text-xl font-semibold cursor-pointer"
                                >
                                  -
                                </button>
                                <div className="w-12 h-12 bg-gray-100 border-1 border-gray-300 rounded-lg flex items-center justify-center">
                                  <span className="text-xl font-bold text-[hsl(173,100%,25%)]">
                                    {formValues[field.label] || 0}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const currentValue =
                                      parseInt(formValues[field.label]) || 0;
                                    handleFormChange(
                                      field.label,
                                      currentValue + 1
                                    );
                                  }}
                                  className="w-10 h-10 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center justify-center text-xl font-semibold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          )}

                          {field.type === "checkbox" && (
                            <div>
                              <label className="block mb-4 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {field.options?.map((option, optIndex) => (
                                  <label
                                    key={optIndex}
                                    className="flex items-center gap-3 p-4 border-1 border-gray-200 rounded-lg cursor-pointer text-[hsl(173,100%,25%)] hover:border-[hsl(173,100%,25%)] hover:bg-gray-50 transition-all"
                                  >
                                    <input
                                      type="checkbox"
                                      value={option.label}
                                      checked={
                                        formValues[field.label]?.includes(
                                          option.label
                                        ) || false
                                      }
                                      onChange={(e) => {
                                        const currentValues =
                                          formValues[field.label] || [];
                                        if (e.target.checked) {
                                          handleFormChange(field.label, [
                                            ...currentValues,
                                            option.label,
                                          ]);
                                        } else {
                                          handleFormChange(
                                            field.label,
                                            currentValues.filter(
                                              (val) => val !== option.label
                                            )
                                          );
                                        }
                                      }}
                                      className="w-4 h-4 cursor-pointer text-[hsl(173,100%,25%)] border-gray-200 rounded focus:ring-[hsl(173,100%,25%)]"
                                    />
                                    <span className="font-medium">
                                      {option.label}
                                    </span>
                                    {option.extra > 0 && (
                                      <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                        +{option.extra} ر.س
                                      </span>
                                    )}
                                  </label>
                                ))}
                                {field.hasOtherOption && (
                                  <div className="md:col-span-2">
                                    <label className="flex items-center gap-3 p-4 border-1 border-transparent rounded-lg cursor-pointer text-[hsl(173,100%,25%)] hover:bg-gray-50 transition-all">
                                      <input
                                        type="checkbox"
                                        checked={
                                          formValues[`${field.label}_other`] ||
                                          false
                                        }
                                        onChange={(e) =>
                                          handleFormChange(
                                            `${field.label}_other`,
                                            e.target.checked
                                          )
                                        }
                                        className="w-4 h-4 cursor-pointer text-[hsl(173,100%,25%)] border-gray-200 rounded focus:ring-[hsl(173,100%,25%)]"
                                      />
                                      <span className="font-medium">أخرى</span>
                                    </label>
                                    {formValues[`${field.label}_other`] && (
                                      <input
                                        type="text"
                                        className="w-full mt-3 p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                        placeholder="اذكر التفاصيل"
                                        value={
                                          formValues[
                                            `${field.label}_other_text`
                                          ] || ""
                                        }
                                        onChange={(e) =>
                                          handleFormChange(
                                            `${field.label}_other_text`,
                                            e.target.value
                                          )
                                        }
                                      />
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {field.type === "image" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <SingleImageUploader
                                onImageUpload={(imageUrl) =>
                                  handleImageUpload(field.label, imageUrl)
                                }
                                currentImageUrl={formImages[field.label]}
                                uploadPath="umrah-trips"
                                label={field.label}
                              />
                            </div>
                          )}

                          {field.type === "radio" && (
                            <div>
                              <label className="block mb-4 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {field.options?.map((option, optIndex) => (
                                  <label
                                    key={optIndex}
                                    className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer text-[hsl(173,100%,25%)] hover:border-[hsl(173,100%,25%)] hover:bg-gray-50 transition-all"
                                  >
                                    <input
                                      type="radio"
                                      name={field.label}
                                      value={option.label}
                                      checked={
                                        formValues[field.label] === option.label
                                      }
                                      onChange={() =>
                                        handleFormChange(
                                          field.label,
                                          option.label
                                        )
                                      }
                                      required={field.required}
                                      className="w-5 h-5 text-[hsl(173,100%,25%)] border-gray-300 focus:ring-[hsl(173,100%,25%)]"
                                    />
                                    <span className="font-medium">
                                      {option.label}
                                    </span>
                                    <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                      {option.extra > 0
                                        ? `+${option.extra} ر.س`
                                        : "بدون زيادة"}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          )}

                          {field.type === "select" && (
                            <div>
                              <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                {field.label}
                              </label>
                              <select
                                className="w-full text-[hsl(173,100%,25%)] p-4 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                value={formValues[field.label] || ""}
                                onChange={(e) =>
                                  handleFormChange(field.label, e.target.value)
                                }
                                required={field.required}
                              >
                                {field.options?.map((option, optIndex) => (
                                  <option key={optIndex} value={option.label}>
                                    {option.label}{" "}
                                    {option.extra > 0
                                      ? `(+${option.extra} ر.س)`
                                      : ""}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* <div className="text-xl font-bold text-[hsl(173,100%,25%)] text-center">
                      السعر النهائي: {calculateFinalPrice()} ر.س
                    </div> */}

                    <div className="flex justify-center pt-6">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full max-w-md cursor-pointer bg-[hsl(173,100%,25%)] text-white py-4 rounded-lg font-semibold text-xl hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? "جاري الحفظ..." : "ارسال النموذج"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </AnimatePresence>
      </main>
      <Footer />
    </>
  );
};

export default Umrah;
