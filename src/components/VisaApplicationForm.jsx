import React, { useEffect, useState } from "react";
import { db } from "../firebase/config";
import { collection, getDoc, doc, addDoc, getDocs } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import ImageUploader from "./ImageUploader";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getActiveAdminFieldValues } from "../services/adminFieldValuesApi";

const VisaApplicationForm = ({ visaTitle, onClose }) => {
  const { currentUser } = useAuth();
  const [fields, setFields] = useState([]);
  const [formData, setFormData] = useState({});
  const [adminFieldValues, setAdminFieldValues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formInitialized, setFormInitialized] = useState(false); // Add this to track form initialization

  useEffect(() => {
    const fetchFields = async () => {
      setLoading(true);
      setError("");
      try {
        // Get the current visa ID from the visa title
        const visasSnapshot = await getDocs(collection(db, "visas"));
        const currentVisa = visasSnapshot.docs.find(
          (doc) => doc.data().title === visaTitle
        );
        const currentVisaId = currentVisa?.id || null;

        // Load fields from AdminVisaFormFields (basic visa form fields)
        const basicFieldsQuery = await getDocs(
          collection(db, "visaFormFields")
        );
        const basicFieldsData = basicFieldsQuery.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((field) => field.id !== "config") // Exclude config document
          .filter((field) => {
            // Show fields that either:
            // 1. Have no visaId (apply to all visas)
            // 2. Have a visaId that matches the current visa
            if (!field.visaId) return true;
            return field.visaId === currentVisaId;
          })
          .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

        // Load fields from AdminFormFieldsConfig (custom admin fields)
        const configDoc = await getDoc(doc(db, "visaFormFields", "config"));
        let customFieldsData = [];

        if (configDoc.exists()) {
          customFieldsData = configDoc.data().fields || [];
        }

        // Combine both types of fields
        const allFieldsData = [...basicFieldsData, ...customFieldsData];

        // Sort all fields by order
        allFieldsData.sort(
          (a, b) => Number(a.order || 0) - Number(b.order || 0)
        );

        // Deduplicate by label to avoid rendering duplicate inputs
        const seen = new Set();
        const unique = [];
        for (const f of allFieldsData) {
          const key = (f.label || f.id || "").trim();
          if (!key || seen.has(key)) continue;
          seen.add(key);
          unique.push(f);
        }

        // Separate basic fields from admin fields and ensure admin fields are last
        const basicFields = unique.filter(
          (field) => !field.isAdminField && !field.type?.startsWith("admin_")
        );
        const adminFields = unique.filter(
          (field) => field.isAdminField || field.type?.startsWith("admin_")
        );

        // Combine fields with admin fields at the end
        const finalFields = [...basicFields, ...adminFields];
        setFields(finalFields);

        // Initialize formData with empty values for all fields
        const initialData = {};
        finalFields.forEach((field) => {
          if (field.type === "image") {
            initialData[field.label] = [];
          } else if (field.type === "file") {
            initialData[field.label] = null;
          } else if (field.type === "price" || field.type === "info") {
            // Price and info fields don't need form data as they're read-only and get values from admin field values
            initialData[field.label] = "";
          } else {
            initialData[field.label] = "";
          }
        });
        setFormData(initialData);
        setFormInitialized(true); // Set formInitialized to true after initial data is set

        // Load admin field values for the specific visa type
        const adminValues = await getActiveAdminFieldValues("visa");

        // Filter admin values for the specific visa type ONLY
        const visaSpecificValues = adminValues.filter(
          (value) => value.visaType === visaTitle
        );
        setAdminFieldValues(visaSpecificValues);
      } catch (err) {
        setError("فشل في تحميل الحقول.");
        console.error("Error fetching fields:", err);
      }
      setLoading(false);
    };
    fetchFields();
  }, [visaTitle]);

  const handleChange = (e, field) => {
    const { type, value, files, checked } = e.target;
    if (type === "file") {
      setFormData((prev) => ({ ...prev, [field.label]: files[0] || null }));
    } else if (type === "checkbox") {
      setFormData((prev) => ({ ...prev, [field.label]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [field.label]: value }));
    }
  };

  // Handle image upload for ImageUploader
  const handleImageUpload = (fieldLabel, e) => {
    const files = Array.from(e.target.files || []);
    const images = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setFormData((prev) => ({
      ...prev,
      [fieldLabel]: [...(prev[fieldLabel] || []), ...images],
    }));
  };

  const handleImageRemove = (fieldLabel, idx) => {
    setFormData((prev) => ({
      ...prev,
      [fieldLabel]: (prev[fieldLabel] || []).filter((_, i) => i !== idx),
    }));
  };

  const uploadFileAndGetUrl = async (pathPrefix, file) => {
    const storage = getStorage();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${pathPrefix}/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      // Check if user is authenticated
      if (!currentUser) {
        setError("يجب تسجيل الدخول أولاً لتقديم طلب التأشيرة");
        setSubmitting(false);
        return;
      }

      const dataToSave = {
        visaTitle,
        userId: currentUser.uid,
        userEmail: currentUser.email || "",
        userName: currentUser.displayName || "",
        createdAt: new Date().toISOString(),
        status: "pending",
      };

      // Prepare uploads under a namespaced folder
      const basePath = `visaApplications/${currentUser.uid}`;

      for (const field of fields) {
        try {
          if (field.type === "file") {
            const theFile = formData[field.label];
            if (theFile instanceof File) {
              const url = await uploadFileAndGetUrl(basePath, theFile);
              dataToSave[field.label] = { url, name: theFile.name };
            } else {
              dataToSave[field.label] = "";
            }
          } else if (field.type === "image") {
            const imgs = formData[field.label] || [];
            const urls = [];
            for (const img of imgs) {
              if (img?.file instanceof File) {
                const url = await uploadFileAndGetUrl(basePath, img.file);
                urls.push({ url, name: img.file.name });
              }
            }
            dataToSave[field.label] = urls;
          } else {
            const value = formData[field.label];
            dataToSave[field.label] =
              value !== undefined && value !== null ? value : "";
          }
        } catch (fieldError) {
          dataToSave[field.label] = "";
        }
      }

      // Add customer profile data for admin access
      const finalData = {
        ...dataToSave,
        userId: currentUser.uid,
        customerName: currentUser.displayName || dataToSave.name || "-",
        customerEmail: currentUser.email || dataToSave.email || "-",
        customerPhone:
          currentUser.phoneNumber ||
          currentUser.phone ||
          dataToSave.phone ||
          "-",
        createdAt: new Date().toISOString(),
        status: "pending",
      };

      await addDoc(collection(db, "visaApplications"), finalData);
      setSuccess("تم إرسال الطلب بنجاح!");
      setTimeout(() => {
        setSuccess("");
        onClose();
      }, 2000);
    } catch (err) {
      setError("فشل في إرسال الطلب. " + (err.message || ""));
    }
    setSubmitting(false);
  };

  if (loading)
    return <div className="text-center py-8">جاري تحميل الحقول...</div>;
  if (error)
    return <div className="text-center text-red-600 py-8">{error}</div>;
  if (success)
    return <div className="text-center text-green-600 py-8">{success}</div>;
  if (!formInitialized)
    return <div className="text-center py-8">جاري تهيئة النموذج...</div>;

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {/* Form Fields */}
      {fields.map((field) => {
        // Check if this is an admin field (from AdminFormFieldsConfig)
        const isAdminField =
          field.isAdminField || field.type?.startsWith("admin_");

        // For admin fields, get the value from admin field values
        let fieldValue = "";
        let adminValue = null; // Declare adminValue in the outer scope

        // Price and info fields should always get their value from admin field values
        if (field.type === "price" || field.type === "info" || isAdminField) {
          // Find the admin value for this specific field - filter by visa type for visa category
          const relevantAdminValues = adminFieldValues.filter((entry) => {
            // For visa category, only show values for the specific visa type
            if (entry.visaType && entry.visaType !== visaTitle) {
              return false;
            }
            return true;
          });

          adminValue = relevantAdminValues.find((entry) => {
            if (!entry.values) return false;

            // Try to find the value by field ID first, then by field label
            const hasValue = Object.keys(entry.values).some(
              (key) => key === field.id || key === field.label
            );

            return hasValue;
          });

          if (adminValue) {
            fieldValue =
              adminValue.values[field.id] ||
              adminValue.values[field.label] ||
              "";
          } else {
            // For price and info fields, if no admin value found, don't render the field
            if (field.type === "price" || field.type === "info") {
              return null;
            }
            // For other admin fields, if no admin value found for this visa type, don't render the field
            if (isAdminField) {
              return null;
            }
          }
        } else {
          // For regular fields, use form data
          fieldValue = formData[field.label] || "";
        }

        return (
          <div key={field.id} className="mb-4">
            {/* Price and Info fields with special styling - label is inside the styled box */}
            {field.type === "price" ? (
              <div className="w-full p-4 rounded-lg bg-[hsl(173,100%,25%)] text-white text-center">
                <div className="text-sm font-medium mb-2">{field.label}</div>
                <div className="text-2xl font-bold">
                  {fieldValue ? `${fieldValue} ريال` : "السعر غير محدد"}
                </div>
              </div>
            ) : field.type === "info" ? (
              <div className="w-full p-4 rounded-lg bg-[hsl(173,100%,25%)] text-white text-center">
                <div className="text-sm font-medium mb-2">{field.label}</div>
                <div className="text-lg font-semibold whitespace-pre-line">
                  {fieldValue || "لا توجد معلومات"}
                </div>
              </div>
            ) : (
              <>
                <label className="block text-gray-700 font-medium mb-2">
                  {field.label}{" "}
                  {field.required && <span className="text-red-500">*</span>}
                </label>
                {field.type === "text" ||
                field.type === "email" ||
                field.type === "tel" ||
                field.type === "date" ||
                field.type === "number" ||
                field.type === "admin_text" ||
                field.type === "admin_number" ||
                field.type === "admin_price" ? (
                  <input
                    type={
                      field.type === "admin_number" ||
                      field.type === "admin_price"
                        ? "number"
                        : field.type === "admin_text"
                        ? "text"
                        : field.type
                    }
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent ${
                      isAdminField
                        ? "border-green-300 bg-green-50"
                        : "border-gray-300"
                    }`}
                    placeholder={field.placeholder}
                    required={field.required}
                    value={fieldValue}
                    onChange={(e) => handleChange(e, field)}
                    readOnly={isAdminField} // Make admin fields read-only
                  />
                ) : field.type === "textarea" ||
                  field.type === "admin_notes" ? (
                  <textarea
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent ${
                      isAdminField
                        ? "border-green-300 bg-green-50"
                        : "border-gray-300"
                    }`}
                    placeholder={field.placeholder}
                    required={field.required}
                    value={fieldValue}
                    onChange={(e) => handleChange(e, field)}
                    readOnly={isAdminField} // Make admin fields read-only
                  />
                ) : field.type === "image" ? (
                  <ImageUploader
                    images={formData[field.label] || []}
                    onUpload={(e) => handleImageUpload(field.label, e)}
                    onRemove={(idx) => handleImageRemove(field.label, idx)}
                    multiple={true}
                    label={field.placeholder || field.label}
                  />
                ) : field.type === "file" ? (
                  <ImageUploader
                    images={
                      formData[field.label]
                        ? [{ url: URL.createObjectURL(formData[field.label]) }]
                        : []
                    }
                    onUpload={(e) => handleChange(e, field)}
                    onRemove={() =>
                      setFormData((prev) => ({ ...prev, [field.label]: null }))
                    }
                    onReorder={() => {}}
                    uploading={false}
                    multiple={false}
                    label={field.placeholder || "اضغط أو اسحب الملف هنا للرفع"}
                    accept="*/*"
                  />
                ) : field.type === "admin_button" ? (
                  <div className="flex justify-center">
                    {(() => {
                      const buttonText =
                        fieldValue ||
                        field.label ||
                        field.buttonText ||
                        "زر بدون عنوان";

                      return (
                        <button
                          type="button"
                          className={`inline-block px-12 py-3 rounded-lg font-semibold transition-colors duration-300 ${
                            adminValue?.values?.[
                              `${field.id || field.label}_disabled`
                            ] || field.disabled
                              ? "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"
                              : "bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,35%)] cursor-pointer"
                          }`}
                          onClick={(e) => {
                            // Prevent click if disabled
                            if (
                              adminValue?.values?.[
                                `${field.id || field.label}_disabled`
                              ] ||
                              field.disabled
                            ) {
                              e.preventDefault();
                              return;
                            }

                            const buttonUrl =
                              adminValue?.values?.[
                                `${field.id || field.label}_url`
                              ] || field.buttonUrl;
                            if (buttonUrl) {
                              window.open(buttonUrl, "_blank");
                            } else if (field.onClick) {
                              field.onClick();
                            }
                          }}
                        >
                          {buttonText}
                        </button>
                      );
                    })()}
                  </div>
                ) : field.type === "button" ? (
                  <button
                    type="button"
                    className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                      field.disabled
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-[hsl(173,100%,25%)] text-white hover:bg-[hsl(173,100%,35%)] cursor-pointer"
                    }`}
                    disabled={field.disabled}
                    onClick={() => {
                      if (field.buttonUrl) {
                        window.open(field.buttonUrl, "_blank");
                      } else if (field.onClick) {
                        field.onClick();
                      }
                    }}
                  >
                    {field.buttonText || field.label}
                  </button>
                ) : null}
              </>
            )}
          </div>
        );
      })}

      <div className="flex justify-end gap-4 mt-6">
        <button
          type="button"
          className="cursor-pointer px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
          onClick={onClose}
          disabled={submitting}
        >
          إلغاء
        </button>
        <button
          type="submit"
          className="cursor-pointer px-6 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[#0a6e3d] transition-colors disabled:opacity-50"
          disabled={submitting}
        >
          {submitting ? "جاري الإرسال..." : `طلب التأشيرة`}
        </button>
      </div>
    </form>
  );
};

export default VisaApplicationForm;
