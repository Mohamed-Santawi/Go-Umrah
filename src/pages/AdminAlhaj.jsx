import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import AdminLayout from "../components/AdminLayout";
import ImageUploader from "../components/ImageUploader";
import { FaPlus, FaStar } from "react-icons/fa";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  addDoc,
  deleteDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage, auth } from "../firebase/config";
import { hasAdminAccess, checkPagePermission } from "../utils/adminAuth";
import { useLocation } from "react-router-dom";

// Helper function to format date in Arabic numerals (Gregorian calendar)
const formatDateArabic = (dateString) => {
  try {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    // Convert to Arabic numerals
    const arabicNumerals = {
      0: "٠",
      1: "١",
      2: "٢",
      3: "٣",
      4: "٤",
      5: "٥",
      6: "٦",
      7: "٧",
      8: "٨",
      9: "٩",
    };

    const formatNumber = (num) => {
      return num
        .toString()
        .split("")
        .map((digit) => arabicNumerals[digit] || digit)
        .join("");
    };

    return `${formatNumber(day)}-${formatNumber(month)}-${formatNumber(year)}`;
  } catch {
    return dateString;
  }
};

const AdminAlhaj = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("hajj_domestic");
  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const location = useLocation();

  // Authentication check with permissions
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

  const categories = [
    { value: "hajj_domestic", label: "حج الداخل" },
    { value: "hajj_international", label: "حج الخارج" },
  ];

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "products"));
      const allProducts = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Filter products by category
      const filteredProducts = allProducts.filter(
        (product) => product.category === selectedCategory
      );

      setProducts(filteredProducts);
    } catch (err) {
      setError("حدث خطأ في تحميل المنتجات");
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleEditProduct = (product) => {
    const editedProduct = { ...product };
    let sections = [...(product.customContentSections || [])];

    // Check if "نبذة سريعة عن الباقة" section exists
    const hasQuickOverview = sections.some(
      (s) => s.isQuickOverview || s.title === "نبذة سريعة عن الباقة"
    );

    // If no "نبذة سريعة عن الباقة" section, add it with shortDescription as initial content
    if (!hasQuickOverview) {
      sections.unshift({
        id: `quick-overview-${Date.now()}`,
        title: "نبذة سريعة عن الباقة",
        type: "text",
        content: product.shortDescription || "",
        listItems: [],
        options: [],
        value: "",
        imageFile: null,
        order: 0,
        isQuickOverview: true,
      });
    }

    // If product has fullDescription but no "وصف الباقة" section, convert it
    if (
      product.fullDescription &&
      !sections.some((s) => s.title === "وصف الباقة")
    ) {
      sections.push({
        id: Date.now().toString(),
        title: "وصف الباقة",
        type: "textarea",
        content: product.fullDescription,
        listItems: [],
        options: [],
        value: "",
        imageFile: null,
        order: sections.length,
      });
    }
    // If no "وصف الباقة" section at all, add default one
    else if (!sections.some((s) => s.title === "وصف الباقة")) {
      sections.push({
        id: Date.now().toString(),
        title: "وصف الباقة",
        type: "textarea",
        content: product.fullDescription || "",
        listItems: [],
        options: [],
        value: "",
        imageFile: null,
        order: sections.length,
      });
    }

    // Update order for all sections and clean up listItems
    sections = sections.map((section, index) => {
      const cleanedSection = {
        ...section,
        order: section.order !== undefined ? section.order : index,
      };

      // Clean up listItems to remove duplicates
      if (section.type === "list" && Array.isArray(section.listItems)) {
        const seen = new Set();
        cleanedSection.listItems = section.listItems
          .map((item, itemIndex) => {
            // Convert string to object if needed
            const processedItem =
              typeof item === "string"
                ? {
                    id: `item-${section.id}-${itemIndex}`,
                    value: item,
                    label: item,
                    price: "",
                  }
                : item.id
                ? item
                : {
                    ...item,
                    id: `item-${section.id}-${itemIndex}`,
                  };

            // Create unique key
            const key =
              processedItem.id ||
              `${processedItem.value}-${processedItem.label}`;
            if (seen.has(key)) {
              return null; // Duplicate, mark for removal
            }
            seen.add(key);
            return processedItem;
          })
          .filter((item) => item !== null && (item.value || item.label));
      }

      return cleanedSection;
    });

    editedProduct.customContentSections = sections;

    setEditingProduct(editedProduct);
    setShowForm(true);
  };

  const handleAddProduct = () => {
    // Initialize product with default values for all dynamic fields
    const initialProduct = {
      name: "",
      description: "",
      shortDescription: "",
      fullDescription: "",
      price: "",
      originalPrice: "",
      salePrice: "",
      category: selectedCategory,
      features: [],
      options: [],
      images: [],
      customContentSections: [
        {
          id: `quick-overview-${Date.now()}`,
          title: "نبذة سريعة عن الباقة",
          type: "text",
          content: "",
          listItems: [],
          options: [],
          value: "",
          imageFile: null,
          order: 0,
          isQuickOverview: true, // Flag to identify this special section
        },
        {
          id: Date.now().toString(),
          title: "وصف الباقة",
          type: "textarea",
          content: "",
          listItems: [],
          options: [],
          value: "",
          imageFile: null,
          order: 1,
        },
      ],
      customFields: [],
      cardSections: [],
      cardPrice: undefined, // undefined means show price, false means hide
      cardButton: undefined, // undefined means show button, false means hide
      cardButtonText: "عرض التفاصيل",
      rating: 5,
      badge: "",
      badgeType: "bestseller",
      showBadge: false,
      hasDiscount: false,
      discountType: "percentage",
      discountValue: "",
    };

    setEditingProduct(initialProduct);
    setShowForm(true);
  };

  // Helper function to upload file to Firebase Storage
  const uploadFileToStorage = async (file) => {
    try {
      const storageRef = ref(storage, `products/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      throw error;
    }
  };

  // Helper function to process images and upload to Firebase Storage
  const processImagesForFirestore = async (images) => {
    if (!Array.isArray(images)) return [];

    const processedImages = [];
    for (const image of images) {
      try {
        // Skip null/undefined images
        if (!image || typeof image !== "object") {
          continue;
        }

        if (image.file && image.file instanceof File) {
          // Upload File to Firebase Storage
          const downloadURL = await uploadFileToStorage(image.file);
          processedImages.push({
            url: downloadURL,
            name: image.name || image.file.name || "image",
            // Don't include the file object
          });
        } else if (image.url) {
          // Already processed image (has URL but no file)
          processedImages.push({
            url: image.url,
            name: image.name || "image",
          });
        }
      } catch (error) {
        // Skip this image if there's an error
        continue;
      }
    }
    return processedImages;
  };

  const handleSaveProduct = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      // Show processing message for images
      if (
        editingProduct.images?.some((img) => img.file) ||
        editingProduct.customContentSections?.some(
          (section) =>
            section.galleryImages?.some((img) => img.file) ||
            section.testimonials?.some(
              (testimonial) => testimonial.imageFile
            ) ||
            section.imageFile
        ) ||
        editingProduct.cardSections?.some((section) => section.imageFile)
      ) {
        setSuccess("جاري رفع الصور إلى التخزين السحابي...");
      }

      // Process images to remove File objects
      const processedProduct = {
        ...editingProduct,
        images: await processImagesForFirestore(editingProduct.images || []),
        // Process custom content sections
        customContentSections: await Promise.all(
          (editingProduct.customContentSections || []).map(async (section) => {
            const baseSection = {
              id: section.id || Date.now().toString(),
              title: section.title || "",
              type: section.type || "text",
              content: section.content || "",
              listItems: Array.isArray(section.listItems)
                ? section.listItems.filter(
                    (item) => item !== null && item !== undefined && item !== ""
                  )
                : [],
              order: section.order || 0,
              isQuickOverview: section.isQuickOverview || false, // Persist the flag
            };

            // Handle image upload
            if (section.type === "image" && section.imageFile) {
              const imageUrl = await uploadFileToStorage(section.imageFile);
              baseSection.content = imageUrl;
            }

            // Handle select, radio, checkbox options and values
            if (["select", "radio", "checkbox"].includes(section.type)) {
              // Convert options to proper format (array of objects with value and label)
              const processedOptions = Array.isArray(section.options)
                ? section.options
                    .map((opt) => {
                      if (typeof opt === "string") {
                        return opt.trim() !== ""
                          ? { value: opt, label: opt }
                          : null;
                      }
                      if (
                        opt &&
                        typeof opt === "object" &&
                        opt.value &&
                        opt.label
                      ) {
                        return opt;
                      }
                      return null;
                    })
                    .filter((opt) => opt !== null)
                : [];
              baseSection.options = processedOptions;
              baseSection.value =
                section.value || (section.type === "checkbox" ? [] : "");
            }

            // Handle list items with prices
            if (section.type === "list") {
              const processedListItems = Array.isArray(section.listItems)
                ? section.listItems
                    .map((item) => {
                      if (typeof item === "string") {
                        return item.trim() !== ""
                          ? { value: item, label: item, price: "" }
                          : null;
                      }
                      if (
                        item &&
                        typeof item === "object" &&
                        (item.value || item.label)
                      ) {
                        return {
                          value: item.value || "",
                          label: item.label || "",
                          price: item.price || "",
                        };
                      }
                      return null;
                    })
                    .filter((item) => item !== null)
                : [];

              // Remove duplicates based on value and label combination
              const seen = new Set();
              baseSection.listItems = processedListItems.filter((item) => {
                const key = `${item.value || ""}-${item.label || ""}`;
                if (seen.has(key)) {
                  return false; // Duplicate found
                }
                seen.add(key);
                return true;
              });
            }

            // Handle gallery images
            if (section.type === "gallery" && section.galleryImages) {
              const uploadedImages = await Promise.all(
                section.galleryImages.map(async (image) => {
                  if (image.file) {
                    const imageUrl = await uploadFileToStorage(image.file);
                    return { url: imageUrl };
                  } else if (image.url) {
                    // Already uploaded image
                    return { url: image.url };
                  }
                  return null;
                })
              );
              baseSection.galleryImages = uploadedImages.filter(
                (img) => img !== null
              );
            }

            // Handle testimonials
            if (section.type === "testimonials" && section.testimonials) {
              const processedTestimonials = await Promise.all(
                section.testimonials.map(async (testimonial) => {
                  const processedTestimonial = {
                    id: testimonial.id || Date.now().toString(),
                    name: testimonial.name || "",
                    text: testimonial.text || "",
                    rating: Number(testimonial.rating) || 5,
                  };

                  // Upload testimonial image if it's a new file
                  if (testimonial.imageFile) {
                    const imageUrl = await uploadFileToStorage(
                      testimonial.imageFile
                    );
                    processedTestimonial.image = imageUrl;
                  } else if (testimonial.image) {
                    // Already uploaded image
                    processedTestimonial.image = testimonial.image;
                  }

                  return processedTestimonial;
                })
              );
              baseSection.testimonials = processedTestimonials;
            }

            // Handle old types (images, mixed) for backward compatibility
            if (section.type === "images" || section.type === "mixed") {
              return {
                ...baseSection,
                images: await processImagesForFirestore(section.images || []),
              };
            }

            return baseSection;
          })
        ),
        // Process card sections
        cardSections: await Promise.all(
          (editingProduct.cardSections || []).map(async (section) => {
            const baseSection = {
              id: section.id || Date.now().toString(),
              title: section.title || "",
              type: section.type || "text",
              content: section.content || "",
              listItems: Array.isArray(section.listItems)
                ? section.listItems.filter(
                    (item) => item !== null && item !== undefined && item !== ""
                  )
                : [],
              showButton: section.showButton || false,
              buttonText: section.buttonText || "",
              buttonLink: section.buttonLink || "",
            };

            // Handle image upload
            if (section.type === "image" && section.imageFile) {
              const imageUrl = await uploadFileToStorage(section.imageFile);
              baseSection.content = imageUrl;
            }

            // Handle select, radio, checkbox options and values
            if (["select", "radio", "checkbox"].includes(section.type)) {
              // Convert options to proper format (array of objects with value, label, and price)
              const processedOptions = Array.isArray(section.options)
                ? section.options
                    .map((opt) => {
                      if (typeof opt === "string") {
                        return opt.trim() !== ""
                          ? { value: opt, label: opt, price: "" }
                          : null;
                      }
                      if (
                        opt &&
                        typeof opt === "object" &&
                        (opt.value || opt.label)
                      ) {
                        return {
                          value: opt.value || "",
                          label: opt.label || "",
                          price: opt.price || "",
                        };
                      }
                      return null;
                    })
                    .filter((opt) => opt !== null)
                : [];
              baseSection.options = processedOptions;
              baseSection.value =
                section.value || (section.type === "checkbox" ? [] : "");
            }

            // Handle list items
            if (section.type === "list" && section.listItems) {
              const processedListItems = Array.isArray(section.listItems)
                ? section.listItems
                    .map((item) => {
                      if (typeof item === "string") {
                        return item.trim() !== ""
                          ? { value: item, label: item, price: "" }
                          : null;
                      }
                      if (
                        item &&
                        typeof item === "object" &&
                        (item.value || item.label || item.price)
                      ) {
                        return {
                          value: item.value || "",
                          label: item.label || "",
                          price: item.price || "",
                        };
                      }
                      return null;
                    })
                    .filter((item) => item !== null)
                : [];

              // Remove duplicates based on value and label combination
              const seen = new Set();
              baseSection.listItems = processedListItems.filter((item) => {
                const key = `${item.value || ""}-${item.label || ""}-${
                  item.price || ""
                }`;
                if (seen.has(key)) {
                  return false; // Duplicate found
                }
                seen.add(key);
                return true;
              });
            }

            return baseSection;
          })
        ),
      };

      // Final cleanup: remove any undefined/null values recursively
      const cleanProductForFirestore = (obj) => {
        if (obj === null || obj === undefined) return null;
        if (typeof obj !== "object") return obj;
        if (Array.isArray(obj)) {
          return obj
            .map(cleanProductForFirestore)
            .filter((item) => item !== null && item !== undefined);
        }
        const cleaned = {};
        for (const [key, value] of Object.entries(obj)) {
          if (value !== null && value !== undefined) {
            cleaned[key] = cleanProductForFirestore(value);
          }
        }
        return cleaned;
      };

      const finalProduct = cleanProductForFirestore(processedProduct);

      if (editingProduct.id) {
        // Update existing product
        await updateDoc(doc(db, "products", editingProduct.id), {
          ...finalProduct,
          updatedAt: new Date().toISOString(),
        });
        setSuccess("تم تحديث المنتج بنجاح");
      } else {
        // Add new product
        await addDoc(collection(db, "products"), {
          ...finalProduct,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        setSuccess("تم إضافة المنتج بنجاح");
      }

      setShowForm(false);
      setEditingProduct(null);
      fetchProducts();
    } catch (err) {
      setError("حدث خطأ في حفظ المنتج");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
      try {
        await deleteDoc(doc(db, "products", productId));
        setSuccess("تم حذف المنتج بنجاح");
        fetchProducts();
      } catch (err) {
        setError("حدث خطأ في حذف المنتج");
      }
    }
  };

  const handleFormChange = (field, value) => {
    setEditingProduct((prev) => {
      const updated = {
        ...prev,
        [field]: value,
      };

      // If shortDescription changes and "نبذة سريعة عن الباقة" section doesn't exist, create it
      if (field === "shortDescription") {
        const quickOverviewSection = updated.customContentSections?.find(
          (section) =>
            section.isQuickOverview || section.title === "نبذة سريعة عن الباقة"
        );

        // Only create the section if it doesn't exist, but don't sync content automatically
        if (!quickOverviewSection) {
          updated.customContentSections = [
            {
              id: `quick-overview-${Date.now()}`,
              title: "نبذة سريعة عن الباقة",
              type: "text",
              content: value || "",
              listItems: [],
              options: [],
              value: "",
              imageFile: null,
              order: 0,
              isQuickOverview: true,
            },
            ...(updated.customContentSections || []),
          ];
        }
      }

      return updated;
    });
  };

  const handleImageUpload = (images) => {
    setEditingProduct((prev) => ({
      ...prev,
      images: images,
    }));
  };

  // Custom content sections management
  const addCustomContentSection = () => {
    setEditingProduct((prev) => ({
      ...prev,
      customContentSections: [
        ...(prev.customContentSections || []),
        {
          id: Date.now().toString(),
          title: "",
          type: "text",
          content: "",
          listItems: [],
          options: [],
          value: "",
          imageFile: null,
          order: (prev.customContentSections || []).length + 1,
        },
      ],
    }));
  };

  const removeCustomContentSection = (sectionId) => {
    setEditingProduct((prev) => {
      return {
        ...prev,
        customContentSections: (prev.customContentSections || []).filter(
          (section) => section.id !== sectionId
        ),
      };
    });
  };

  const updateCustomContentSection = (sectionId, sectionData) => {
    setEditingProduct((prev) => {
      return {
        ...prev,
        customContentSections: (prev.customContentSections || []).map(
          (section) =>
            section.id === sectionId ? { ...section, ...sectionData } : section
        ),
      };
    });
  };

  const addListItem = (sectionId) => {
    setEditingProduct((prev) => {
      const updated = {
        ...prev,
        customContentSections: (prev.customContentSections || []).map(
          (section) =>
            section.id === sectionId
              ? {
                  ...section,
                  listItems: [
                    ...(Array.isArray(section.listItems)
                      ? section.listItems.map((item, index) =>
                          typeof item === "string"
                            ? {
                                id: `item-${sectionId}-${index}`,
                                value: item,
                                label: item,
                                price: "",
                              }
                            : item.id
                            ? item
                            : { ...item, id: `item-${sectionId}-${index}` }
                        )
                      : []),
                    {
                      id: `item-${sectionId}-${Date.now()}-${Math.random()}`,
                      value: "",
                      label: "",
                      price: "",
                    },
                  ],
                }
              : section
        ),
      };

      return updated;
    });
  };

  const removeListItem = (sectionId, itemId) => {
    setEditingProduct((prev) => {
      return {
        ...prev,
        customContentSections: (prev.customContentSections || []).map(
          (section) =>
            section.id === sectionId
              ? {
                  ...section,
                  listItems: (section.listItems || [])
                    .map((item, index) => {
                      // Ensure all items have IDs
                      if (typeof item === "string") {
                        return {
                          id: `item-${sectionId}-${index}`,
                          value: item,
                          label: item,
                          price: "",
                        };
                      }
                      return {
                        ...item,
                        id: item.id || `item-${sectionId}-${index}`,
                      };
                    })
                    .filter((item) => {
                      const itemIdToCheck = item.id;
                      const shouldKeep = itemIdToCheck !== itemId;

                      return shouldKeep;
                    }),
                }
              : section
        ),
      };
    });
  };

  const updateListItem = (sectionId, itemId, field, value) => {
    setEditingProduct((prev) => ({
      ...prev,
      customContentSections: (prev.customContentSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              listItems: section.listItems.map((item) => {
                const itemIdToCheck = typeof item === "string" ? null : item.id;
                if (itemIdToCheck === itemId) {
                  // If item is a string, convert it to object
                  if (typeof item === "string") {
                    return { id: itemId, value: item, label: item, price: "" };
                  }
                  // If item is already an object, update the field
                  return { ...item, [field]: value };
                }
                return item;
              }),
            }
          : section
      ),
    }));
  };

  // Options management for select, radio, checkbox
  const addOption = (sectionId) => {
    setEditingProduct((prev) => ({
      ...prev,
      customContentSections: (prev.customContentSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              options: [
                ...(Array.isArray(section.options)
                  ? section.options.map((opt) =>
                      typeof opt === "string"
                        ? { value: opt, label: opt, price: "" }
                        : { ...opt, price: opt.price || "" }
                    )
                  : []),
                { value: "", label: "", price: "" },
              ],
            }
          : section
      ),
    }));
  };

  const removeOption = (sectionId, optionIndex) => {
    setEditingProduct((prev) => ({
      ...prev,
      customContentSections: (prev.customContentSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              options: (Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string" ? { value: opt, label: opt } : opt
                  )
                : []
              ).filter((_, i) => i !== optionIndex),
            }
          : section
      ),
    }));
  };

  const updateOption = (sectionId, optionIndex, field, value) => {
    setEditingProduct((prev) => ({
      ...prev,
      customContentSections: (prev.customContentSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              options: (Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string" ? { value: opt, label: opt } : opt
                  )
                : []
              ).map((opt, i) =>
                i === optionIndex ? { ...opt, [field]: value } : opt
              ),
            }
          : section
      ),
    }));
  };

  const handleContentSectionImageUpload = (sectionId, images) => {
    setEditingProduct((prev) => ({
      ...prev,
      customContentSections: (prev.customContentSections || []).map((section) =>
        section.id === sectionId ? { ...section, images: images } : section
      ),
    }));
  };

  // Card sections management (for product card builder)
  const addCardSection = () => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: [
        ...(prev.cardSections || []),
        {
          id: Date.now().toString(),
          title: "",
          type: "text",
          content: "",
          listItems: [],
          options: [],
          value: "",
          showButton: false,
          buttonText: "",
          buttonLink: "",
        },
      ],
    }));
  };

  const removeCardSection = (sectionId) => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: (prev.cardSections || []).filter(
        (section) => section.id !== sectionId
      ),
    }));
  };

  const updateCardSection = (sectionId, sectionData) => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: (prev.cardSections || []).map((section) =>
        section.id === sectionId ? { ...section, ...sectionData } : section
      ),
    }));
  };

  const addCardSectionListItem = (sectionId) => {
    setEditingProduct((prev) => {
      const updated = {
        ...prev,
        cardSections: (prev.cardSections || []).map((section) =>
          section.id === sectionId
            ? {
                ...section,
                listItems: [
                  ...(Array.isArray(section.listItems)
                    ? section.listItems.map((item, index) =>
                        typeof item === "string"
                          ? {
                              id: `item-${sectionId}-${index}`,
                              value: item,
                              label: item,
                              price: "",
                            }
                          : item.id
                          ? item
                          : { ...item, id: `item-${sectionId}-${index}` }
                      )
                    : []),
                  {
                    id: `item-${sectionId}-${Date.now()}-${Math.random()}`,
                    value: "",
                    label: "",
                    price: "",
                  },
                ],
              }
            : section
        ),
      };

      return updated;
    });
  };

  const removeCardSectionListItem = (sectionId, itemId) => {
    setEditingProduct((prev) => {
      return {
        ...prev,
        cardSections: (prev.cardSections || []).map((section) =>
          section.id === sectionId
            ? {
                ...section,
                listItems: (section.listItems || [])
                  .map((item, index) => {
                    // Ensure all items have IDs
                    if (typeof item === "string") {
                      return {
                        id: `item-${sectionId}-${index}`,
                        value: item,
                        label: item,
                        price: "",
                      };
                    }
                    return {
                      ...item,
                      id: item.id || `item-${sectionId}-${index}`,
                    };
                  })
                  .filter((item) => {
                    const itemIdToCheck = item.id;
                    const shouldKeep = itemIdToCheck !== itemId;

                    return shouldKeep;
                  }),
              }
            : section
        ),
      };
    });
  };

  const updateCardSectionListItem = (sectionId, itemId, field, value) => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: (prev.cardSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              listItems: (section.listItems || []).map((item) => {
                const itemIdToCheck = typeof item === "string" ? null : item.id;
                if (itemIdToCheck === itemId) {
                  // If item is a string, convert it to object
                  if (typeof item === "string") {
                    return { id: itemId, value: item, label: item, price: "" };
                  }
                  // If item is already an object, update the field
                  return { ...item, [field]: value };
                }
                return item;
              }),
            }
          : section
      ),
    }));
  };

  // Card section options management (for select, radio, checkbox)
  const addCardSectionOption = (sectionId) => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: (prev.cardSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              options: [
                ...(Array.isArray(section.options)
                  ? section.options.map((opt) =>
                      typeof opt === "string"
                        ? { value: opt, label: opt, price: "" }
                        : { ...opt, price: opt.price || "" }
                    )
                  : []),
                {
                  id: Date.now().toString() + Math.random(),
                  value: "",
                  label: "",
                  price: "",
                },
              ],
            }
          : section
      ),
    }));
  };

  const removeCardSectionOption = (sectionId, optionIndex) => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: (prev.cardSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              options: (Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string"
                      ? { value: opt, label: opt, price: "" }
                      : opt
                  )
                : []
              ).filter((_, i) => i !== optionIndex),
            }
          : section
      ),
    }));
  };

  const updateCardSectionOption = (sectionId, optionIndex, field, value) => {
    setEditingProduct((prev) => ({
      ...prev,
      cardSections: (prev.cardSections || []).map((section) =>
        section.id === sectionId
          ? {
              ...section,
              options: (Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string"
                      ? { value: opt, label: opt, price: "" }
                      : opt
                  )
                : []
              ).map((opt, i) =>
                i === optionIndex ? { ...opt, [field]: value } : opt
              ),
            }
          : section
      ),
    }));
  };

  // Render content section preview
  const renderContentSectionPreview = (section) => {
    if (!section.title)
      return <span className="text-gray-400">أدخل عنوان القسم أولاً</span>;

    return (
      <div>
        <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-3">
          {section.title}
        </h3>

        {section.type === "text" && (
          <div className="text-gray-700 whitespace-pre-wrap">
            {section.content || "أدخل النص هنا..."}
          </div>
        )}

        {(section.type === "tel" ||
          section.type === "email" ||
          section.type === "date") && (
          <div className="text-gray-700">
            {section.content
              ? section.type === "date"
                ? formatDateArabic(section.content)
                : section.content
              : "أدخل القيمة..."}
          </div>
        )}

        {section.type === "textarea" && (
          <div className="text-gray-700 whitespace-pre-wrap">
            {section.content || "أدخل النص الطويل هنا..."}
          </div>
        )}

        {section.type === "image" && (
          <div>
            {section.content ? (
              <img
                src={section.content}
                alt={section.title}
                className="w-full h-48 object-cover rounded"
              />
            ) : (
              <div className="text-center text-gray-400 py-4">
                أضف صورة للقسم
              </div>
            )}
          </div>
        )}

        {section.type === "select" && (
          <div className="text-gray-700">
            {(() => {
              const options = Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string" ? { value: opt, label: opt } : opt
                  )
                : [];
              const selectedOption = options.find(
                (opt) => opt.value === section.value
              );
              if (selectedOption) {
                return (
                  <span>
                    {selectedOption.label || selectedOption.value}
                    {selectedOption.price &&
                      String(selectedOption.price).trim() !== "" && (
                        <span className="text-sm text-[hsl(173,100%,25%)] font-semibold mr-1">
                          {" "}
                          -{selectedOption.price} ريال
                        </span>
                      )}
                  </span>
                );
              }
              return section.value || "اختر القيمة...";
            })()}
          </div>
        )}

        {section.type === "radio" && (
          <div className="space-y-2">
            {(() => {
              const options = Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string"
                      ? { value: opt, label: opt, price: "" }
                      : opt
                  )
                : [];
              return options.length > 0 ? (
                options.map((opt, optIndex) => {
                  const isSelected = section.value === opt.value;
                  return (
                    <label
                      key={optIndex}
                      className={`flex items-center gap-2 p-2 border rounded ${
                        isSelected
                          ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,95%)]"
                          : "border-gray-200"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={isSelected}
                        readOnly
                        className="w-4 h-4 text-[hsl(173,100%,25%)]"
                      />
                      <span className="text-sm">
                        {opt.label || opt.value}
                        {opt.price && String(opt.price).trim() !== "" && (
                          <span className="text-sm text-[hsl(173,100%,25%)] font-semibold mr-1">
                            {" "}
                            -{opt.price} ريال
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })
              ) : (
                <div className="text-gray-400 text-sm">اختر القيمة...</div>
              );
            })()}
          </div>
        )}

        {section.type === "checkbox" && (
          <div className="space-y-2">
            {(() => {
              const options = Array.isArray(section.options)
                ? section.options.map((opt) =>
                    typeof opt === "string"
                      ? { value: opt, label: opt, price: "" }
                      : opt
                  )
                : [];
              const selectedValues = Array.isArray(section.value)
                ? section.value
                : [];
              return options.length > 0 ? (
                options.map((opt, optIndex) => {
                  const isSelected = selectedValues.includes(opt.value);
                  return (
                    <label
                      key={optIndex}
                      className={`flex items-center gap-2 p-2 border rounded ${
                        isSelected
                          ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,95%)]"
                          : "border-gray-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="w-4 h-4 text-[hsl(173,100%,25%)]"
                      />
                      <span className="text-sm">
                        {opt.label || opt.value}
                        {opt.price && String(opt.price).trim() !== "" && (
                          <span className="text-sm text-[hsl(173,100%,25%)] font-semibold mr-1">
                            {" "}
                            -{opt.price} ريال
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })
              ) : (
                <div className="text-gray-400 text-sm">اختر القيم...</div>
              );
            })()}
          </div>
        )}

        {section.type === "list" && (
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {section.listItems && section.listItems.length > 0 ? (
              (() => {
                // Convert to objects and filter out completely empty items
                const processedItems = section.listItems
                  .map((item, index) =>
                    typeof item === "string"
                      ? {
                          id: `preview-${section.id}-${index}`,
                          value: item,
                          label: item,
                          price: "",
                        }
                      : item.id
                      ? item
                      : { ...item, id: `preview-${section.id}-${index}` }
                  )
                  .filter((item) => {
                    // Show items that have at least label or price filled
                    const hasLabel =
                      item.label && String(item.label).trim() !== "";
                    const hasPrice =
                      item.price && String(item.price).trim() !== "";
                    return hasLabel || hasPrice;
                  });

                // Remove duplicates based on id, value, and label combination
                const seen = new Set();
                const uniqueItems = processedItems.filter((item) => {
                  // Create a unique key based on id, value, and label
                  const key = item.id || `${item.value}-${item.label}`;
                  if (seen.has(key)) {
                    return false;
                  }
                  seen.add(key);
                  return true;
                });

                return uniqueItems.length > 0 ? (
                  uniqueItems.map((itemObj, displayIndex) => (
                    <li
                      key={
                        itemObj.id || `preview-li-${section.id}-${displayIndex}`
                      }
                    >
                      {(() => {
                        const label =
                          itemObj.label || itemObj.value || "عنصر بدون نص";
                        const price =
                          itemObj.price && String(itemObj.price).trim() !== ""
                            ? itemObj.price
                            : null;
                        return price ? `${label}-${price} ريال` : label;
                      })()}
                    </li>
                  ))
                ) : (
                  <li className="text-gray-400">أضف عناصر للقائمة</li>
                );
              })()
            ) : (
              <li className="text-gray-400">أضف عناصر للقائمة</li>
            )}
          </ul>
        )}

        {section.type === "gallery" && (
          <div>
            {section.galleryImages && section.galleryImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {section.galleryImages.map((image, index) => (
                  <img
                    key={index}
                    src={image.url}
                    alt={`Gallery ${index + 1}`}
                    className="w-full h-20 object-cover rounded"
                  />
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-400 py-4">
                أضف صور للمعرض
              </div>
            )}
          </div>
        )}

        {section.type === "testimonials" && (
          <div className="space-y-3">
            {section.testimonials && section.testimonials.length > 0 ? (
              section.testimonials.map((testimonial, index) => (
                <div
                  key={testimonial.id || index}
                  className="border border-gray-200 rounded p-3 bg-gray-50"
                >
                  <div className="flex items-center gap-2 mb-2">
                    {testimonial.image && (
                      <img
                        src={testimonial.image}
                        alt={testimonial.name}
                        className="w-10 h-10 object-cover rounded-full"
                      />
                    )}
                    <div>
                      <div className="font-semibold text-sm">
                        {testimonial.name || "اسم العميل"}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {(() => {
                          const rating = testimonial.rating;
                          let ratingNum = 5;
                          if (rating !== null && rating !== undefined) {
                            ratingNum =
                              typeof rating === "number"
                                ? rating
                                : parseInt(String(rating), 10);
                            if (isNaN(ratingNum) || ratingNum < 1)
                              ratingNum = 5;
                            if (ratingNum > 5) ratingNum = 5;
                          }
                          return Array.from({ length: ratingNum }).map(
                            (_, i) => (
                              <FaStar
                                key={i}
                                className="text-yellow-400 text-xs"
                              />
                            )
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700">
                    {testimonial.text || "نص الشهادة..."}
                  </p>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-400 py-4">
                أضف شهادات العملاء
              </div>
            )}
          </div>
        )}

        {/* Keep support for old types (html, images, mixed) for backward compatibility */}
        {section.type === "html" && (
          <div
            className="text-gray-700"
            dangerouslySetInnerHTML={{
              __html: section.content || "أدخل HTML هنا...",
            }}
          />
        )}

        {section.type === "images" && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {section.images && section.images.length > 0 ? (
              section.images.map((img, index) => (
                <img
                  key={index}
                  src={img.url}
                  alt={`صورة ${index + 1}`}
                  className="w-full h-20 object-cover rounded"
                />
              ))
            ) : (
              <div className="col-span-3 text-center text-gray-400 py-4">
                أضف صور للقسم
              </div>
            )}
          </div>
        )}

        {section.type === "mixed" && (
          <div className="space-y-4">
            {section.content && (
              <div className="text-gray-700 whitespace-pre-wrap">
                {section.content}
              </div>
            )}
            {section.images && section.images.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {section.images.map((img, index) => (
                  <img
                    key={index}
                    src={img.url}
                    alt={`صورة ${index + 1}`}
                    className="w-full h-20 object-cover rounded"
                  />
                ))}
              </div>
            )}
            {!section.content &&
              (!section.images || section.images.length === 0) && (
                <div className="text-gray-400">أضف نص أو صور للقسم</div>
              )}
          </div>
        )}
      </div>
    );
  };

  if (showForm) {
    return (
      <AdminLayout>
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
              {editingProduct?.id ? "تعديل باقة الحج" : "إضافة باقة حج جديدة"}
            </h1>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingProduct(null);
              }}
              className="bg-gray-500 cursor-pointer text-white px-4 py-2 rounded hover:bg-gray-600"
            >
              إلغاء
            </button>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
            {/* Product Card Builder */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                بناء بطاقة المنتج
              </h2>
              <div className="bg-blue-50 border-r-4 border-blue-500 p-4 mb-4 rounded">
                <p className="text-blue-800 font-medium mb-1">
                  📋 هذا القسم لإنشاء بطاقة المنتج
                </p>
                <p className="text-blue-700 text-sm">
                  الحقول والأقسام التي تضيفها هنا ستظهر في بطاقة المنتج على
                  صفحات الحج (قائمة المنتجات). يمكنك إضافة اسم المنتج، الصورة،
                  الحقول المخصصة، وأقسام مثل المميزات.
                </p>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                أضف حقول مخصصة ستظهر في بطاقة المنتج - يمكنك إضافة حقول مختلفة
                حسب نوعها
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Side - Form Builder */}
                <div className="space-y-4">
                  {/* Product Name and Image Section */}
                  <div className="border-2 border-[hsl(173,100%,25%)] rounded-lg p-4 bg-blue-50">
                    <h3 className="text-lg font-semibold mb-4 text-[hsl(173,100%,25%)]">
                      معلومات البطاقة الأساسية
                    </h3>

                    {/* Product Name */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        برنامج الحج{" "}
                      </label>
                      <input
                        type="text"
                        value={editingProduct?.name || ""}
                        onChange={(e) =>
                          handleFormChange("name", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="أدخل برنامج الحج  "
                      />
                    </div>

                    {/* Product Image */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        صورة المنتج الرئيسية
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                        {editingProduct?.images?.[0]?.url ? (
                          <div className="relative">
                            <img
                              src={editingProduct.images[0].url}
                              alt="Product preview"
                              className="w-full h-32 object-cover rounded-lg mb-2"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const newImages = (
                                  editingProduct?.images || []
                                ).filter((_, i) => i !== 0);
                                handleImageUpload(newImages);
                              }}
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
                              onChange={(e) => {
                                const files = Array.from(e.target.files);
                                if (files.length > 0) {
                                  const newImages = files.map((file) => ({
                                    url: URL.createObjectURL(file),
                                    name: file.name,
                                    file: file,
                                  }));
                                  handleImageUpload([
                                    ...(Array.isArray(editingProduct?.images)
                                      ? editingProduct.images
                                      : []),
                                    ...newImages,
                                  ]);
                                }
                              }}
                              className="hidden"
                              id="product-main-image-upload"
                            />
                            <label
                              htmlFor="product-main-image-upload"
                              className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)] inline-block"
                            >
                              اختر صورة
                            </label>
                            <p className="text-xs text-gray-400 mt-2">
                              أو استخدم قسم "الصور" أدناه
                            </p>
                          </div>
                        )}
                        {editingProduct?.images?.[0]?.url && (
                          <div className="mt-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const files = Array.from(e.target.files);
                                if (files.length > 0) {
                                  const newImages = files.map((file) => ({
                                    url: URL.createObjectURL(file),
                                    name: file.name,
                                    file: file,
                                  }));
                                  // Replace first image
                                  const otherImages = (
                                    editingProduct?.images || []
                                  ).slice(1);
                                  handleImageUpload([
                                    ...newImages,
                                    ...otherImages,
                                  ]);
                                }
                              }}
                              className="hidden"
                              id="product-main-image-replace"
                            />
                            <label
                              htmlFor="product-main-image-replace"
                              className="cursor-pointer text-sm text-[hsl(173,100%,25%)] hover:underline"
                            >
                              استبدال الصورة
                            </label>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Product Price */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        سعر الباقة
                      </label>
                      <input
                        type="number"
                        value={editingProduct?.price || ""}
                        onChange={(e) =>
                          handleFormChange("price", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="أدخل السعر بالريال"
                        min="0"
                        step="0.01"
                      />
                    </div>

                    {/* Discount */}
                    <div className="mb-4">
                      <label className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          checked={editingProduct?.hasDiscount || false}
                          onChange={(e) =>
                            handleFormChange("hasDiscount", e.target.checked)
                          }
                          className="w-4 h-4"
                        />
                        <span className="text-sm font-medium text-gray-700">
                          إضافة خصم
                        </span>
                      </label>
                      {editingProduct?.hasDiscount && (
                        <div className="mt-2 space-y-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              نوع الخصم
                            </label>
                            <select
                              value={
                                editingProduct?.discountType || "percentage"
                              }
                              onChange={(e) =>
                                handleFormChange("discountType", e.target.value)
                              }
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                            >
                              <option value="percentage">نسبة مئوية (%)</option>
                              <option value="amount">مبلغ ثابت (ريال)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              {editingProduct?.discountType === "percentage"
                                ? "نسبة الخصم (%)"
                                : "مبلغ الخصم (ريال)"}
                            </label>
                            <input
                              type="number"
                              value={editingProduct?.discountValue || ""}
                              onChange={(e) =>
                                handleFormChange(
                                  "discountValue",
                                  e.target.value
                                )
                              }
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                              placeholder={
                                editingProduct?.discountType === "percentage"
                                  ? "مثال: 10"
                                  : "مثال: 50"
                              }
                              min="0"
                              step="0.01"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Rating */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        التقييم
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        step="0.1"
                        value={editingProduct?.rating || 5}
                        onChange={(e) =>
                          handleFormChange("rating", parseFloat(e.target.value))
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="5"
                      />
                    </div>

                    {/* Button Text */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        نص زر "عرض التفاصيل"
                      </label>
                      <input
                        type="text"
                        value={editingProduct?.cardButtonText || "عرض التفاصيل"}
                        onChange={(e) =>
                          handleFormChange("cardButtonText", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        placeholder="عرض التفاصيل"
                      />
                    </div>
                  </div>

                  {/* Short Description Section */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 mt-4">
                    <h3 className="text-md font-semibold mb-3 text-gray-700">
                      الوصف القصير (للبطاقة)
                    </h3>
                    <textarea
                      value={editingProduct?.shortDescription || ""}
                      onChange={(e) =>
                        handleFormChange("shortDescription", e.target.value)
                      }
                      rows="3"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                      placeholder="وصف قصير يظهر في بطاقة المنتج..."
                    />
                  </div>

                  {/* Custom Fields Section */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 mt-4">
                    <h3 className="text-md font-semibold mb-3 text-gray-700">
                      الحقول المخصصة
                    </h3>
                    <p className="text-xs text-gray-500 mb-3">
                      أضف حقول مخصصة ستظهر في بطاقة المنتج
                    </p>
                    {(editingProduct?.customFields || []).map(
                      (customField, index) => (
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
                                const newCustomFields = (
                                  editingProduct?.customFields || []
                                ).filter((_, i) => i !== index);
                                handleFormChange(
                                  "customFields",
                                  newCustomFields
                                );
                              }}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              حذف
                            </button>
                          </div>

                          <div className="space-y-2">
                            {/* Field Type */}
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">
                                نوع الحقل
                              </label>
                              <select
                                value={customField.type || "text"}
                                onChange={(e) => {
                                  const newCustomFields = [
                                    ...(editingProduct?.customFields || []),
                                  ];
                                  newCustomFields[index] = {
                                    ...customField,
                                    type: e.target.value,
                                    value:
                                      e.target.value === "checkbox" ? [] : "",
                                  };
                                  handleFormChange(
                                    "customFields",
                                    newCustomFields
                                  );
                                }}
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                              >
                                <option value="text">نص</option>
                                <option value="h1">عنوان رئيسي (H1)</option>
                                <option value="h2">عنوان فرعي (H2)</option>
                                <option value="h3">عنوان (H3)</option>
                                <option value="h4">عنوان (H4)</option>
                                <option value="tel">رقم الجوال</option>
                                <option value="email">البريد الإلكتروني</option>
                                <option value="date">تاريخ</option>
                                <option value="textarea">نص طويل</option>
                                <option value="select">قائمة منسدلة</option>
                                <option value="radio">
                                  اختيار واحد (راديو)
                                </option>
                                <option value="checkbox">
                                  قائمة اختيارات متعددة
                                </option>
                              </select>
                            </div>

                            {/* Field Value - Text, H1, H2, H3, H4, Tel, Email, Date */}
                            {(customField.type === "text" ||
                              customField.type === "h1" ||
                              customField.type === "h2" ||
                              customField.type === "h3" ||
                              customField.type === "h4" ||
                              customField.type === "tel" ||
                              customField.type === "email" ||
                              customField.type === "date") && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  القيمة
                                </label>
                                <input
                                  type={
                                    customField.type === "date"
                                      ? "date"
                                      : customField.type
                                  }
                                  value={customField.value || ""}
                                  onChange={(e) => {
                                    const newCustomFields = [
                                      ...(editingProduct?.customFields || []),
                                    ];
                                    newCustomFields[index] = {
                                      ...customField,
                                      value: e.target.value,
                                    };
                                    handleFormChange(
                                      "customFields",
                                      newCustomFields
                                    );
                                  }}
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  placeholder="أدخل القيمة"
                                />
                              </div>
                            )}

                            {/* Field Value - Textarea */}
                            {customField.type === "textarea" && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  القيمة
                                </label>
                                <textarea
                                  value={customField.value || ""}
                                  onChange={(e) => {
                                    const newCustomFields = [
                                      ...(editingProduct?.customFields || []),
                                    ];
                                    newCustomFields[index] = {
                                      ...customField,
                                      value: e.target.value,
                                    };
                                    handleFormChange(
                                      "customFields",
                                      newCustomFields
                                    );
                                  }}
                                  rows="2"
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  placeholder="أدخل القيمة"
                                />
                              </div>
                            )}

                            {/* Field Options - Select, Radio, Checkbox */}
                            {(customField.type === "select" ||
                              customField.type === "radio" ||
                              customField.type === "checkbox") && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  الخيارات (مفصولة بفواصل)
                                </label>
                                <input
                                  type="text"
                                  value={
                                    Array.isArray(customField.options)
                                      ? customField.options.join(", ")
                                      : ""
                                  }
                                  onChange={(e) => {
                                    const options = e.target.value
                                      .split(",")
                                      .map((opt) => opt.trim())
                                      .filter((opt) => opt);
                                    const newCustomFields = [
                                      ...(editingProduct?.customFields || []),
                                    ];
                                    newCustomFields[index] = {
                                      ...customField,
                                      options,
                                    };
                                    handleFormChange(
                                      "customFields",
                                      newCustomFields
                                    );
                                  }}
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  placeholder="خيار1, خيار2, خيار3"
                                />
                              </div>
                            )}

                            {/* Field Value - Select, Radio */}
                            {(customField.type === "select" ||
                              customField.type === "radio") &&
                              Array.isArray(customField.options) &&
                              customField.options.length > 0 && (
                                <div>
                                  <label className="block text-xs font-medium text-gray-600 mb-1">
                                    القيمة المحددة
                                  </label>
                                  <select
                                    value={customField.value || ""}
                                    onChange={(e) => {
                                      const newCustomFields = [
                                        ...(editingProduct?.customFields || []),
                                      ];
                                      newCustomFields[index] = {
                                        ...customField,
                                        value: e.target.value,
                                      };
                                      handleFormChange(
                                        "customFields",
                                        newCustomFields
                                      );
                                    }}
                                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  >
                                    <option value="">اختر القيمة</option>
                                    {customField.options.map(
                                      (opt, optIndex) => (
                                        <option key={optIndex} value={opt}>
                                          {opt}
                                        </option>
                                      )
                                    )}
                                  </select>
                                </div>
                              )}

                            {/* Field Value - Checkbox */}
                            {customField.type === "checkbox" &&
                              Array.isArray(customField.options) &&
                              customField.options.length > 0 && (
                                <div>
                                  <label className="block text-xs font-medium text-gray-600 mb-1">
                                    القيم المحددة (مفصولة بفواصل)
                                  </label>
                                  <input
                                    type="text"
                                    value={
                                      Array.isArray(customField.value)
                                        ? customField.value.join(", ")
                                        : ""
                                    }
                                    onChange={(e) => {
                                      const values = e.target.value
                                        .split(",")
                                        .map((v) => v.trim())
                                        .filter((v) => v);
                                      const newCustomFields = [
                                        ...(editingProduct?.customFields || []),
                                      ];
                                      newCustomFields[index] = {
                                        ...customField,
                                        value: values,
                                      };
                                      handleFormChange(
                                        "customFields",
                                        newCustomFields
                                      );
                                    }}
                                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                    placeholder="خيار1, خيار2"
                                  />
                                </div>
                              )}
                          </div>
                        </div>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const newCustomFields = [
                          ...(editingProduct?.customFields || []),
                          {
                            type: "text",
                            value: "",
                            options: [],
                          },
                        ];
                        handleFormChange("customFields", newCustomFields);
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
                      أضف أقسام ستظهر في بطاقة المنتج مع عنوان ومحتوى
                    </p>
                    {(editingProduct?.cardSections || []).map(
                      (section, index) => (
                        <div
                          key={section.id}
                          className="border border-gray-300 rounded-lg p-3 bg-white mb-3"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700">
                              قسم #{index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeCardSection(section.id)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              حذف
                            </button>
                          </div>

                          <div className="space-y-2">
                            {/* Section Title */}
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">
                                عنوان القسم
                              </label>
                              <input
                                type="text"
                                value={section.title || ""}
                                onChange={(e) =>
                                  updateCardSection(section.id, {
                                    title: e.target.value,
                                  })
                                }
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                placeholder="مثال: المميزات"
                              />
                            </div>

                            {/* Section Type */}
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">
                                نوع المحتوى
                              </label>
                              <select
                                value={section.type || "text"}
                                onChange={(e) => {
                                  const newType = e.target.value;
                                  updateCardSection(section.id, {
                                    type: newType,
                                    content: [
                                      "list",
                                      "select",
                                      "radio",
                                      "checkbox",
                                    ].includes(newType)
                                      ? ""
                                      : section.content,
                                    listItems:
                                      newType === "list"
                                        ? (section.listItems || []).map(
                                            (item) =>
                                              typeof item === "string"
                                                ? {
                                                    value: item,
                                                    label: item,
                                                    price: "",
                                                  }
                                                : item
                                          )
                                        : [],
                                    options: [
                                      "select",
                                      "radio",
                                      "checkbox",
                                    ].includes(newType)
                                      ? (section.options || []).map((opt) =>
                                          typeof opt === "string"
                                            ? {
                                                value: opt,
                                                label: opt,
                                                price: "",
                                              }
                                            : opt
                                        )
                                      : [],
                                    value: [
                                      "select",
                                      "radio",
                                      "checkbox",
                                    ].includes(newType)
                                      ? section.value ||
                                        (newType === "checkbox" ? [] : "")
                                      : section.content,
                                  });
                                }}
                                className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                              >
                                <option value="text">نص</option>
                                <option value="tel">رقم الجوال</option>
                                <option value="email">البريد الإلكتروني</option>
                                <option value="date">تاريخ</option>
                                <option value="textarea">نص طويل</option>
                                <option value="image">صورة</option>
                                <option value="radio">
                                  اختيار واحد (راديو)
                                </option>
                                <option value="select">قائمة منسدلة</option>
                                <option value="checkbox">
                                  قائمة اختيارات متعددة
                                </option>
                                <option value="list">قائمة</option>
                              </select>
                            </div>

                            {/* Text Content */}
                            {section.type === "text" && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  المحتوى
                                </label>
                                <textarea
                                  value={section.content || ""}
                                  onChange={(e) =>
                                    updateCardSection(section.id, {
                                      content: e.target.value,
                                    })
                                  }
                                  rows="2"
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  placeholder="أدخل النص هنا..."
                                />
                              </div>
                            )}

                            {/* Tel, Email, Date, Number Content */}
                            {(section.type === "tel" ||
                              section.type === "email" ||
                              section.type === "date" ||
                              section.type === "number") && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  القيمة
                                </label>
                                <input
                                  type={
                                    section.type === "date"
                                      ? "date"
                                      : section.type === "number"
                                      ? "number"
                                      : section.type
                                  }
                                  value={section.content || ""}
                                  onChange={(e) =>
                                    updateCardSection(section.id, {
                                      content: e.target.value,
                                    })
                                  }
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  placeholder={
                                    section.type === "tel"
                                      ? "+966501234567"
                                      : section.type === "email"
                                      ? "example@email.com"
                                      : section.type === "number"
                                      ? "123"
                                      : ""
                                  }
                                />
                              </div>
                            )}

                            {/* Textarea Content */}
                            {section.type === "textarea" && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  المحتوى
                                </label>
                                <textarea
                                  value={section.content || ""}
                                  onChange={(e) =>
                                    updateCardSection(section.id, {
                                      content: e.target.value,
                                    })
                                  }
                                  rows="3"
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                  placeholder="أدخل النص الطويل هنا..."
                                />
                              </div>
                            )}

                            {/* Image Content */}
                            {section.type === "image" && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                  الصورة
                                </label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const imageUrl =
                                        URL.createObjectURL(file);
                                      updateCardSection(section.id, {
                                        content: imageUrl,
                                        imageFile: file,
                                      });
                                    }
                                  }}
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                />
                                {section.content && (
                                  <div className="mt-2">
                                    <img
                                      src={section.content}
                                      alt="Preview"
                                      className="w-full h-32 object-cover rounded"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateCardSection(section.id, {
                                          content: "",
                                          imageFile: null,
                                        })
                                      }
                                      className="mt-1 text-red-600 text-xs hover:text-red-800"
                                    >
                                      حذف الصورة
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Select, Radio, Checkbox Content */}
                            {(section.type === "select" ||
                              section.type === "radio" ||
                              section.type === "checkbox") && (
                              <div className="space-y-2">
                                <div className="flex justify-between items-center mb-1">
                                  <label className="block text-xs font-medium text-gray-600">
                                    الخيارات
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      addCardSectionOption(section.id)
                                    }
                                    className="bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded text-xs hover:bg-[hsl(173,100%,35%)]"
                                  >
                                    + خيار جديد
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  {(Array.isArray(section.options)
                                    ? section.options.map((opt) =>
                                        typeof opt === "string"
                                          ? {
                                              id:
                                                Date.now().toString() +
                                                Math.random(),
                                              value: opt,
                                              label: opt,
                                              price: "",
                                            }
                                          : opt
                                      )
                                    : []
                                  ).map((option, optIndex) => (
                                    <div
                                      key={optIndex}
                                      className="flex gap-1 items-center border border-gray-300 rounded p-1 bg-white"
                                    >
                                      <div className="flex-1 flex items-center gap-1">
                                        <input
                                          type="text"
                                          value={option.label || ""}
                                          onChange={(e) => {
                                            const newLabel = e.target.value;
                                            updateCardSectionOption(
                                              section.id,
                                              optIndex,
                                              "label",
                                              newLabel
                                            );
                                            // Auto-set value to label if empty
                                            if (
                                              !option.value ||
                                              option.value === option.label
                                            ) {
                                              updateCardSectionOption(
                                                section.id,
                                                optIndex,
                                                "value",
                                                newLabel
                                              );
                                            }
                                          }}
                                          className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs"
                                          placeholder="النص المعروض"
                                        />
                                        {(section.type === "checkbox" ||
                                          section.type === "radio" ||
                                          section.type === "select") && (
                                          <input
                                            type="number"
                                            value={option.price || ""}
                                            onChange={(e) =>
                                              updateCardSectionOption(
                                                section.id,
                                                optIndex,
                                                "price",
                                                e.target.value
                                              )
                                            }
                                            className="w-20 border border-gray-300 rounded px-2 py-1 text-xs"
                                            placeholder="السعر"
                                            min="0"
                                            step="0.01"
                                          />
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          removeCardSectionOption(
                                            section.id,
                                            optIndex
                                          )
                                        }
                                        className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                  {(!Array.isArray(section.options) ||
                                    section.options.length === 0) && (
                                    <p className="text-xs text-gray-400 text-center py-1">
                                      لا توجد خيارات. اضغط "+ خيار جديد"
                                    </p>
                                  )}
                                </div>
                                {section.type === "select" &&
                                  Array.isArray(section.options) &&
                                  section.options.length > 0 && (
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        القيمة المحددة
                                      </label>
                                      <select
                                        value={section.value || ""}
                                        onChange={(e) =>
                                          updateCardSection(section.id, {
                                            value: e.target.value,
                                          })
                                        }
                                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                      >
                                        <option value="">اختر القيمة</option>
                                        {section.options
                                          .map((opt) =>
                                            typeof opt === "string"
                                              ? {
                                                  value: opt,
                                                  label: opt,
                                                  price: "",
                                                }
                                              : opt
                                          )
                                          .map((opt, optIndex) => (
                                            <option
                                              key={optIndex}
                                              value={opt.value}
                                            >
                                              {opt.label || opt.value}
                                              {opt.price &&
                                                String(opt.price).trim() !==
                                                  "" &&
                                                ` - ${opt.price} ريال`}
                                            </option>
                                          ))}
                                      </select>
                                    </div>
                                  )}
                                {section.type === "radio" &&
                                  Array.isArray(section.options) &&
                                  section.options.length > 0 && (
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        القيمة المحددة
                                      </label>
                                      <select
                                        value={section.value || ""}
                                        onChange={(e) =>
                                          updateCardSection(section.id, {
                                            value: e.target.value,
                                          })
                                        }
                                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                      >
                                        <option value="">اختر القيمة</option>
                                        {section.options
                                          .map((opt) =>
                                            typeof opt === "string"
                                              ? {
                                                  value: opt,
                                                  label: opt,
                                                  price: "",
                                                }
                                              : opt
                                          )
                                          .map((opt, optIndex) => (
                                            <option
                                              key={optIndex}
                                              value={opt.value}
                                            >
                                              {opt.label || opt.value}
                                            </option>
                                          ))}
                                      </select>
                                    </div>
                                  )}
                                {section.type === "checkbox" &&
                                  Array.isArray(section.options) &&
                                  section.options.length > 0 && (
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        القيم المحددة
                                      </label>
                                      <div className="space-y-1">
                                        {section.options
                                          .map((opt) =>
                                            typeof opt === "string"
                                              ? {
                                                  value: opt,
                                                  label: opt,
                                                  price: "",
                                                }
                                              : opt
                                          )
                                          .map((opt, optIndex) => {
                                            const selectedValues =
                                              Array.isArray(section.value)
                                                ? section.value
                                                : [];
                                            return (
                                              <label
                                                key={optIndex}
                                                className="flex items-center gap-2"
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={selectedValues.includes(
                                                    opt.value
                                                  )}
                                                  onChange={(e) => {
                                                    const currentValues =
                                                      Array.isArray(
                                                        section.value
                                                      )
                                                        ? section.value
                                                        : [];
                                                    const newValues = e.target
                                                      .checked
                                                      ? [
                                                          ...currentValues,
                                                          opt.value,
                                                        ]
                                                      : currentValues.filter(
                                                          (v) => v !== opt.value
                                                        );
                                                    updateCardSection(
                                                      section.id,
                                                      {
                                                        value: newValues,
                                                      }
                                                    );
                                                  }}
                                                />
                                                <span className="text-xs">
                                                  {opt.label || opt.value}
                                                  {opt.price &&
                                                    String(opt.price).trim() !==
                                                      "" && (
                                                      <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                                        {" "}
                                                        +{opt.price} ريال
                                                      </span>
                                                    )}
                                                </span>
                                              </label>
                                            );
                                          })}
                                      </div>
                                    </div>
                                  )}
                              </div>
                            )}

                            {/* List Content */}
                            {section.type === "list" && (
                              <div>
                                <div className="flex justify-between items-center mb-1">
                                  <label className="block text-xs font-medium text-gray-600">
                                    عناصر القائمة
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      addCardSectionListItem(section.id)
                                    }
                                    className="bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded text-xs hover:bg-[hsl(173,100%,35%)]"
                                  >
                                    + إضافة
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  {(() => {
                                    // First, ensure all items in section.listItems have IDs
                                    const normalizedListItems = (
                                      Array.isArray(section.listItems)
                                        ? section.listItems
                                        : []
                                    ).map((item, index) => {
                                      if (typeof item === "string") {
                                        return {
                                          id: `item-${section.id}-${index}`,
                                          value: item,
                                          label: item,
                                          price: "",
                                        };
                                      }
                                      return {
                                        ...item,
                                        id:
                                          item.id ||
                                          `item-${section.id}-${index}`,
                                      };
                                    });

                                    // Don't filter empty items in the input view - show all items including empty ones
                                    const processedItems =
                                      normalizedListItems.filter(
                                        (item) =>
                                          item !== null && item !== undefined
                                      );

                                    // Remove duplicates based on id first, then value+label combination
                                    const seen = new Set();
                                    const uniqueItems = processedItems.filter(
                                      (item) => {
                                        const key =
                                          item.id ||
                                          `${item.value || ""}-${
                                            item.label || ""
                                          }`;
                                        if (seen.has(key)) {
                                          return false;
                                        }
                                        seen.add(key);
                                        return true;
                                      }
                                    );

                                    return uniqueItems.length > 0 ? (
                                      uniqueItems.map((item, displayIndex) => (
                                        <div
                                          key={
                                            item.id ||
                                            `display-${section.id}-${displayIndex}`
                                          }
                                          className="flex gap-1 items-center border border-gray-300 rounded p-1 bg-white"
                                        >
                                          <input
                                            type="text"
                                            value={item.label || ""}
                                            onChange={(e) =>
                                              updateCardSectionListItem(
                                                section.id,
                                                item.id,
                                                "label",
                                                e.target.value
                                              )
                                            }
                                            className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs"
                                            placeholder="النص المعروض..."
                                          />
                                          <input
                                            type="number"
                                            value={item.price || ""}
                                            onChange={(e) =>
                                              updateCardSectionListItem(
                                                section.id,
                                                item.id,
                                                "price",
                                                e.target.value
                                              )
                                            }
                                            className="w-20 border border-gray-300 rounded px-2 py-1 text-xs"
                                            placeholder="السعر"
                                            min="0"
                                            step="0.01"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => {
                                              removeCardSectionListItem(
                                                section.id,
                                                item.id
                                              );
                                            }}
                                            className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                                          >
                                            ×
                                          </button>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-xs text-gray-400">
                                        لا توجد عناصر
                                      </p>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    )}

                    <button
                      type="button"
                      onClick={addCardSection}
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
                    {/* Product Card Preview */}
                    <div className="relative">
                      <img
                        src={
                          editingProduct?.images?.[0]?.url ||
                          "https://via.placeholder.com/400x300?text=صورة+المنتج"
                        }
                        alt={editingProduct?.name || "المنتج"}
                        className="w-full h-48 sm:h-56 md:h-64 object-cover"
                      />
                      {editingProduct?.badge && editingProduct?.showBadge && (
                        <span
                          className={`absolute top-2 right-2 px-3 py-1 rounded-full text-sm font-semibold ${
                            editingProduct.badgeType === "bestseller"
                              ? "bg-[hsl(173,100%,25%)] text-white"
                              : editingProduct.badgeType === "discount"
                              ? "bg-red-500 text-white"
                              : "bg-blue-500 text-white"
                          }`}
                        >
                          {editingProduct.badge}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)]">
                          {editingProduct?.name || "اسم المنتج"}
                        </h3>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span key={star} className="text-yellow-400">
                              ★
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {editingProduct?.shortDescription ||
                          editingProduct?.description ||
                          "وصف المنتج..."}
                      </p>

                      {/* Custom Fields Preview */}
                      {editingProduct?.customFields &&
                        editingProduct.customFields.length > 0 && (
                          <div className="mb-4 space-y-2">
                            {editingProduct.customFields.map((field, index) => {
                              if (!field.value) return null;

                              // Handle h1, h2, h3, and h4 types
                              if (field.type === "h1") {
                                return (
                                  <h1
                                    key={index}
                                    className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-2"
                                  >
                                    {field.value}
                                  </h1>
                                );
                              }

                              if (field.type === "h2") {
                                return (
                                  <h2
                                    key={index}
                                    className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-2"
                                  >
                                    {field.value}
                                  </h2>
                                );
                              }

                              if (field.type === "h3") {
                                return (
                                  <h3
                                    key={index}
                                    className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-2"
                                  >
                                    {field.value}
                                  </h3>
                                );
                              }

                              if (field.type === "h4") {
                                return (
                                  <h4
                                    key={index}
                                    className="text-base font-medium text-[hsl(173,100%,25%)] mb-2"
                                  >
                                    {field.value}
                                  </h4>
                                );
                              }

                              let displayValue = "";

                              if (
                                field.type === "checkbox" &&
                                Array.isArray(field.value)
                              ) {
                                displayValue =
                                  field.value.length > 0
                                    ? field.value.join(", ")
                                    : null;
                              } else if (
                                field.type === "select" ||
                                field.type === "radio"
                              ) {
                                displayValue = field.value || null;
                              } else if (field.type === "date" && field.value) {
                                displayValue = formatDateArabic(field.value);
                              } else if (
                                field.type === "textarea" &&
                                field.value
                              ) {
                                displayValue =
                                  field.value.length > 100
                                    ? `${field.value.substring(0, 100)}...`
                                    : field.value;
                              } else {
                                displayValue = field.value || null;
                              }

                              if (!displayValue) return null;

                              return (
                                <div
                                  key={index}
                                  className="text-xs text-gray-600"
                                >
                                  {displayValue}
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {/* Card Sections Preview */}
                      {editingProduct?.cardSections &&
                        editingProduct.cardSections.length > 0 && (
                          <div className="mb-4 space-y-3">
                            {editingProduct.cardSections.map(
                              (section, index) => {
                                if (!section.title) return null;

                                return (
                                  <div
                                    key={section.id || index}
                                    className="border-t border-gray-200 pt-3"
                                  >
                                    <h4 className="font-semibold mb-2 text-[hsl(173,100%,25%)] text-sm">
                                      {section.title}
                                    </h4>
                                    {section.type === "text" &&
                                      section.content && (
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
                                    {(section.type === "tel" ||
                                      section.type === "email" ||
                                      section.type === "number") &&
                                      section.content && (
                                        <p className="text-gray-600 text-xs">
                                          {section.content}
                                        </p>
                                      )}
                                    {section.type === "date" &&
                                      section.content && (
                                        <p className="text-gray-600 text-xs">
                                          {formatDateArabic(section.content)}
                                        </p>
                                      )}
                                    {section.type === "image" &&
                                      section.content && (
                                        <img
                                          src={section.content}
                                          alt={section.title}
                                          className="w-full h-24 object-cover rounded"
                                        />
                                      )}
                                    {(section.type === "select" ||
                                      section.type === "radio") && (
                                      <div className="text-gray-600 text-xs">
                                        {(() => {
                                          const options = Array.isArray(
                                            section.options
                                          )
                                            ? section.options
                                                .map((opt) =>
                                                  typeof opt === "string"
                                                    ? {
                                                        value: opt,
                                                        label: opt,
                                                        price: "",
                                                      }
                                                    : opt
                                                )
                                                .filter(
                                                  (opt) =>
                                                    opt &&
                                                    (opt.value || opt.label)
                                                )
                                            : [];

                                          if (options.length === 0) {
                                            return (
                                              <span className="text-gray-400">
                                                لا توجد خيارات
                                              </span>
                                            );
                                          }

                                          if (section.value) {
                                            const selectedOption = options.find(
                                              (opt) =>
                                                opt.value === section.value
                                            );
                                            if (selectedOption) {
                                              return (
                                                <span>
                                                  {selectedOption.label ||
                                                    selectedOption.value}
                                                  {selectedOption.price &&
                                                    String(
                                                      selectedOption.price
                                                    ).trim() !== "" && (
                                                      <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                                        {" "}
                                                        -{
                                                          selectedOption.price
                                                        }{" "}
                                                        ريال
                                                      </span>
                                                    )}
                                                </span>
                                              );
                                            }
                                            return section.value;
                                          }

                                          // Show all options if no value is selected
                                          return (
                                            <div className="space-y-1">
                                              {options.map((opt, optIndex) => (
                                                <div
                                                  key={optIndex}
                                                  className="flex items-center gap-1"
                                                >
                                                  <span className="w-2 h-2 rounded-full border border-gray-400 flex-shrink-0"></span>
                                                  <span>
                                                    {opt.label || opt.value}
                                                    {opt.price &&
                                                      String(
                                                        opt.price
                                                      ).trim() !== "" && (
                                                        <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                                          {" "}
                                                          -{opt.price} ريال
                                                        </span>
                                                      )}
                                                  </span>
                                                </div>
                                              ))}
                                            </div>
                                          );
                                        })()}
                                      </div>
                                    )}
                                    {section.type === "checkbox" && (
                                      <div className="space-y-1">
                                        {(() => {
                                          const options = Array.isArray(
                                            section.options
                                          )
                                            ? section.options
                                                .map((opt) =>
                                                  typeof opt === "string"
                                                    ? {
                                                        value: opt,
                                                        label: opt,
                                                        price: "",
                                                      }
                                                    : opt
                                                )
                                                .filter(
                                                  (opt) =>
                                                    opt &&
                                                    (opt.value || opt.label)
                                                )
                                            : [];

                                          if (options.length === 0) {
                                            return (
                                              <span className="text-gray-400 text-xs">
                                                لا توجد خيارات
                                              </span>
                                            );
                                          }

                                          const selectedValues = Array.isArray(
                                            section.value
                                          )
                                            ? section.value
                                            : [];

                                          if (selectedValues.length > 0) {
                                            return selectedValues.map(
                                              (val, valIndex) => {
                                                const opt = options.find(
                                                  (o) => o.value === val
                                                );
                                                if (opt) {
                                                  return (
                                                    <div
                                                      key={valIndex}
                                                      className="text-gray-600 text-xs flex items-center gap-1"
                                                    >
                                                      <span className="w-3 h-3 border border-gray-400 flex-shrink-0 flex items-center justify-center">
                                                        <span className="text-[hsl(173,100%,25%)] text-xs">
                                                          ✓
                                                        </span>
                                                      </span>
                                                      <span>
                                                        {opt.label || opt.value}
                                                        {opt.price &&
                                                          String(
                                                            opt.price
                                                          ).trim() !== "" && (
                                                            <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                                              {" "}
                                                              +{opt.price} ريال
                                                            </span>
                                                          )}
                                                      </span>
                                                    </div>
                                                  );
                                                }
                                                return (
                                                  <div
                                                    key={valIndex}
                                                    className="text-gray-600 text-xs"
                                                  >
                                                    {val}
                                                  </div>
                                                );
                                              }
                                            );
                                          }

                                          // Show all options if no values are selected
                                          return options.map(
                                            (opt, optIndex) => (
                                              <div
                                                key={optIndex}
                                                className="text-gray-600 text-xs flex items-center gap-1"
                                              >
                                                <span className="w-3 h-3 border border-gray-400 flex-shrink-0"></span>
                                                <span>
                                                  {opt.label || opt.value}
                                                  {opt.price &&
                                                    String(opt.price).trim() !==
                                                      "" && (
                                                      <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                                        {" "}
                                                        +{opt.price} ريال
                                                      </span>
                                                    )}
                                                </span>
                                              </div>
                                            )
                                          );
                                        })()}
                                      </div>
                                    )}
                                    {section.type === "list" &&
                                      section.listItems &&
                                      section.listItems.length > 0 && (
                                        <ul className="space-y-1">
                                          {(() => {
                                            // Filter out empty items and convert to objects
                                            const processedItems =
                                              section.listItems
                                                .map((item) => {
                                                  if (
                                                    typeof item === "string"
                                                  ) {
                                                    return item.trim() !== ""
                                                      ? {
                                                          value: item,
                                                          label: item,
                                                          price: "",
                                                        }
                                                      : null;
                                                  }
                                                  if (
                                                    item &&
                                                    typeof item === "object"
                                                  ) {
                                                    const hasLabel =
                                                      item.label &&
                                                      String(
                                                        item.label
                                                      ).trim() !== "";
                                                    const hasPrice =
                                                      item.price &&
                                                      String(
                                                        item.price
                                                      ).trim() !== "";
                                                    return hasLabel || hasPrice
                                                      ? {
                                                          value:
                                                            item.value || "",
                                                          label:
                                                            item.label || "",
                                                          price:
                                                            item.price || "",
                                                        }
                                                      : null;
                                                  }
                                                  return null;
                                                })
                                                .filter(
                                                  (item) => item !== null
                                                );

                                            if (processedItems.length === 0) {
                                              return (
                                                <li className="text-gray-400 text-xs">
                                                  لا توجد عناصر
                                                </li>
                                              );
                                            }

                                            return (
                                              <>
                                                {processedItems
                                                  .slice(0, 3)
                                                  .map((itemObj, itemIndex) => {
                                                    const label =
                                                      itemObj.label ||
                                                      itemObj.value ||
                                                      "عنصر بدون نص";
                                                    const price =
                                                      itemObj.price &&
                                                      String(
                                                        itemObj.price
                                                      ).trim() !== ""
                                                        ? itemObj.price
                                                        : null;
                                                    return (
                                                      <li
                                                        key={itemIndex}
                                                        className="text-gray-600 text-xs flex items-start gap-2"
                                                      >
                                                        <span className="text-[hsl(173,100%,25%)] mt-1">
                                                          •
                                                        </span>
                                                        <span>
                                                          {price
                                                            ? `${label}-${price} ريال`
                                                            : label}
                                                        </span>
                                                      </li>
                                                    );
                                                  })}
                                                {processedItems.length > 3 && (
                                                  <li className="text-gray-400 text-xs">
                                                    +{" "}
                                                    {processedItems.length - 3}{" "}
                                                    عنصر إضافي
                                                  </li>
                                                )}
                                              </>
                                            );
                                          })()}
                                        </ul>
                                      )}
                                    {section.showButton &&
                                      section.buttonText && (
                                        <button
                                          type="button"
                                          className="mt-2 bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-xs hover:bg-[hsl(173,100%,35%)] w-full"
                                        >
                                          {section.buttonText}
                                        </button>
                                      )}
                                  </div>
                                );
                              }
                            )}
                          </div>
                        )}

                      {/* Price and Button Section */}
                      <div className="flex flex-col gap-4 mt-4">
                        {/* Price Display */}
                        <div className="flex flex-col gap-2">
                          {(() => {
                            const basePrice = parseFloat(
                              editingProduct?.price || 0
                            );
                            let finalPrice = basePrice;

                            // Calculate discount if enabled
                            if (
                              editingProduct?.hasDiscount &&
                              editingProduct?.discountValue
                            ) {
                              const discountValue = parseFloat(
                                editingProduct.discountValue || 0
                              );
                              if (
                                editingProduct.discountType === "percentage"
                              ) {
                                // Percentage discount
                                finalPrice = Math.round(
                                  (basePrice * (100 - discountValue)) / 100
                                );
                              } else if (
                                editingProduct.discountType === "amount"
                              ) {
                                // Fixed amount discount
                                finalPrice = Math.max(
                                  0,
                                  basePrice - discountValue
                                );
                              }
                            }

                            const hasDiscount =
                              editingProduct?.hasDiscount &&
                              editingProduct?.discountValue &&
                              finalPrice < basePrice;

                            if (hasDiscount) {
                              return (
                                <div className="space-y-1">
                                  <div className="text-gray-500 line-through text-sm">
                                    {basePrice} ريال
                                  </div>
                                  <div className="text-[hsl(173,100%,25%)] font-bold text-xl">
                                    {finalPrice} ريال
                                  </div>
                                </div>
                              );
                            } else {
                              return (
                                <div className="text-[hsl(173,100%,25%)] font-bold text-xl">
                                  {basePrice} ريال
                                </div>
                              );
                            }
                          })()}
                        </div>
                        {/* Button Display */}
                        <button
                          type="button"
                          className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-md hover:bg-[hsl(173,100%,35%)] transition-all duration-300 text-center block w-full"
                        >
                          {editingProduct?.cardButtonText || "عرض التفاصيل"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Images */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                الصور
              </h2>
              <ImageUploader
                images={
                  Array.isArray(editingProduct?.images)
                    ? editingProduct.images
                    : []
                }
                onUpload={(e) => {
                  const files = Array.from(e.target.files);
                  const newImages = files.map((file) => ({
                    url: URL.createObjectURL(file),
                    name: file.name,
                    file: file,
                  }));
                  handleImageUpload([
                    ...(Array.isArray(editingProduct?.images)
                      ? editingProduct.images
                      : []),
                    ...newImages,
                  ]);
                }}
                onRemove={(index) => {
                  const currentImages = Array.isArray(editingProduct?.images)
                    ? editingProduct.images
                    : [];
                  const newImages = currentImages.filter((_, i) => i !== index);
                  handleImageUpload(newImages);
                }}
                onReorder={(fromIndex, toIndex) => {
                  const currentImages = Array.isArray(editingProduct?.images)
                    ? editingProduct.images
                    : [];
                  const newImages = [...currentImages];
                  const [movedImage] = newImages.splice(fromIndex, 1);
                  newImages.splice(toIndex, 0, movedImage);
                  handleImageUpload(newImages);
                }}
                uploading={false}
                multiple={true}
                label="اضغط لرفع صور الباقة"
                accept="image/*"
              />
            </div>

            {/* Custom Content Sections */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                أقسام المحتوى المخصصة
              </h2>
              <div className="bg-green-50 border-r-4 border-green-500 p-4 mb-4 rounded">
                <p className="text-green-800 font-medium mb-1">
                  📄 هذا القسم لإنشاء صفحة التفاصيل
                </p>
                <p className="text-green-700 text-sm">
                  الأقسام التي تضيفها هنا ستظهر في صفحة تفاصيل الباقة الكاملة
                  للمستخدمين (عند الضغط على "عرض التفاصيل"). يمكنك إضافة أقسام
                  نصية، قوائم، صور، أو محتوى مختلط.
                </p>
              </div>
              <p className="text-gray-600 mb-4">
                أضف أقسام مخصصة ستظهر في صفحة تفاصيل الباقة للمستخدمين. يمكنك
                إضافة قسم "وصف الباقة" أو أي أقسام أخرى تريدها.
              </p>

              <div className="space-y-6">
                {(editingProduct?.customContentSections || []).map(
                  (section) => (
                    <div
                      key={section.id}
                      className="border border-gray-200 rounded-lg p-6 bg-gray-50"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            عنوان القسم
                          </label>
                          <input
                            type="text"
                            value={section.title}
                            onChange={(e) =>
                              updateCustomContentSection(section.id, {
                                title: e.target.value,
                              })
                            }
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                            placeholder="مثال: معلومات إضافية"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            نوع المحتوى
                          </label>
                          <select
                            value={section.type || "text"}
                            onChange={(e) => {
                              const newType = e.target.value;
                              updateCustomContentSection(section.id, {
                                type: newType,
                                content: [
                                  "list",
                                  "select",
                                  "radio",
                                  "checkbox",
                                  "gallery",
                                  "testimonials",
                                ].includes(newType)
                                  ? ""
                                  : section.content,
                                listItems:
                                  newType === "list"
                                    ? (section.listItems || []).map((item) =>
                                        typeof item === "string"
                                          ? {
                                              value: item,
                                              label: item,
                                              price: "",
                                            }
                                          : item
                                      )
                                    : [],
                                options: [
                                  "select",
                                  "radio",
                                  "checkbox",
                                ].includes(newType)
                                  ? (section.options || []).map((opt) =>
                                      typeof opt === "string"
                                        ? { value: opt, label: opt }
                                        : opt
                                    )
                                  : [],
                                value: ["select", "radio", "checkbox"].includes(
                                  newType
                                )
                                  ? section.value || ""
                                  : section.content,
                                galleryImages:
                                  newType === "gallery"
                                    ? section.galleryImages || []
                                    : [],
                                testimonials:
                                  newType === "testimonials"
                                    ? section.testimonials || []
                                    : [],
                              });
                            }}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                          >
                            <option value="text">نص</option>
                            <option value="tel">رقم الجوال</option>
                            <option value="email">البريد الإلكتروني</option>
                            <option value="date">تاريخ</option>
                            <option value="textarea">نص طويل</option>
                            <option value="image">صورة</option>
                            <option value="radio">اختيار واحد (راديو)</option>
                            <option value="select">قائمة منسدلة</option>
                            <option value="checkbox">
                              قائمة اختيارات متعددة
                            </option>
                            <option value="list">قائمة</option>
                            <option value="gallery">معرض صور</option>
                            <option value="testimonials">شهادات العملاء</option>
                            {/* Keep old types for backward compatibility */}
                            <option value="html">نص HTML</option>

                            <option value="mixed">مختلط (نص + صور)</option>
                          </select>
                        </div>
                      </div>

                      {/* Text Content */}
                      {section.type === "text" && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            المحتوى
                          </label>
                          <textarea
                            value={section.content || ""}
                            onChange={(e) => {
                              updateCustomContentSection(section.id, {
                                content: e.target.value,
                              });
                            }}
                            rows="6"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                            placeholder="أدخل النص هنا..."
                          />
                        </div>
                      )}

                      {/* Tel, Email, Date Content */}
                      {(section.type === "tel" ||
                        section.type === "email" ||
                        section.type === "date") && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            القيمة
                          </label>
                          <input
                            type={
                              section.type === "date" ? "date" : section.type
                            }
                            value={section.content || ""}
                            onChange={(e) =>
                              updateCustomContentSection(section.id, {
                                content: e.target.value,
                              })
                            }
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                            placeholder={
                              section.type === "tel"
                                ? "+966501234567"
                                : section.type === "email"
                                ? "example@email.com"
                                : ""
                            }
                          />
                        </div>
                      )}

                      {/* Textarea Content */}
                      {section.type === "textarea" && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            المحتوى
                          </label>
                          <textarea
                            value={section.content || ""}
                            onChange={(e) =>
                              updateCustomContentSection(section.id, {
                                content: e.target.value,
                              })
                            }
                            rows="6"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                            placeholder="أدخل النص الطويل هنا..."
                          />
                        </div>
                      )}

                      {/* Image Content */}
                      {section.type === "image" && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            الصورة
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const imageUrl = URL.createObjectURL(file);
                                updateCustomContentSection(section.id, {
                                  content: imageUrl,
                                  imageFile: file,
                                });
                              }
                            }}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                          />
                          {section.content && (
                            <div className="mt-2">
                              <img
                                src={section.content}
                                alt="Preview"
                                className="w-full h-48 object-cover rounded"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateCustomContentSection(section.id, {
                                    content: "",
                                    imageFile: null,
                                  })
                                }
                                className="mt-2 text-red-600 text-sm hover:text-red-800"
                              >
                                حذف الصورة
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Select, Radio, Checkbox Content */}
                      {(section.type === "select" ||
                        section.type === "radio" ||
                        section.type === "checkbox") && (
                        <div className="mb-4 space-y-3">
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-gray-700">
                              الخيارات
                            </label>
                            <button
                              type="button"
                              onClick={() => addOption(section.id)}
                              className="bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-sm hover:bg-[hsl(173,100%,35%)]"
                            >
                              + خيار جديد
                            </button>
                          </div>
                          <div className="space-y-2">
                            {(Array.isArray(section.options)
                              ? section.options.map((opt) =>
                                  typeof opt === "string"
                                    ? { value: opt, label: opt }
                                    : opt
                                )
                              : []
                            ).map((option, optIndex) => (
                              <div
                                key={optIndex}
                                className="flex gap-2 items-center border border-gray-300 rounded p-2 bg-white"
                              >
                                <div className="flex-1 flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={option.label || ""}
                                    onChange={(e) => {
                                      const newLabel = e.target.value;
                                      updateOption(
                                        section.id,
                                        optIndex,
                                        "label",
                                        newLabel
                                      );
                                      // Auto-set value to label if empty
                                      if (
                                        !option.value ||
                                        option.value === option.label
                                      ) {
                                        updateOption(
                                          section.id,
                                          optIndex,
                                          "value",
                                          newLabel
                                        );
                                      }
                                    }}
                                    className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
                                    placeholder="النص المعروض (مثل: غرفة رباعية)"
                                  />
                                  {(section.type === "checkbox" ||
                                    section.type === "radio" ||
                                    section.type === "select") && (
                                    <input
                                      type="number"
                                      value={option.price || ""}
                                      onChange={(e) =>
                                        updateOption(
                                          section.id,
                                          optIndex,
                                          "price",
                                          e.target.value
                                        )
                                      }
                                      className="w-24 border border-gray-300 rounded px-2 py-1 text-sm"
                                      placeholder="السعر"
                                      min="0"
                                      step="0.01"
                                    />
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeOption(section.id, optIndex)
                                  }
                                  className="bg-red-500 text-white px-2 py-1 rounded text-sm hover:bg-red-600"
                                >
                                  حذف
                                </button>
                              </div>
                            ))}
                            {(!Array.isArray(section.options) ||
                              section.options.length === 0) && (
                              <p className="text-xs text-gray-400 text-center py-2">
                                لا توجد خيارات. اضغط "+ خيار جديد" لإضافة خيار
                              </p>
                            )}
                          </div>
                          {section.type === "select" &&
                            Array.isArray(section.options) &&
                            section.options.length > 0 && (
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  القيمة المحددة
                                </label>
                                <select
                                  value={section.value || ""}
                                  onChange={(e) =>
                                    updateCustomContentSection(section.id, {
                                      value: e.target.value,
                                    })
                                  }
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                >
                                  <option value="">اختر القيمة</option>
                                  {section.options
                                    .map((opt) =>
                                      typeof opt === "string"
                                        ? { value: opt, label: opt, price: "" }
                                        : opt
                                    )
                                    .map((opt, optIndex) => (
                                      <option key={optIndex} value={opt.value}>
                                        {opt.label || opt.value}
                                        {opt.price &&
                                          String(opt.price).trim() !== "" &&
                                          ` - ${opt.price} ريال`}
                                      </option>
                                    ))}
                                </select>
                              </div>
                            )}
                          {section.type === "radio" &&
                            Array.isArray(section.options) &&
                            section.options.length > 0 && (
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  القيمة المحددة
                                </label>
                                <select
                                  value={section.value || ""}
                                  onChange={(e) =>
                                    updateCustomContentSection(section.id, {
                                      value: e.target.value,
                                    })
                                  }
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                                >
                                  <option value="">اختر القيمة</option>
                                  {section.options
                                    .map((opt) =>
                                      typeof opt === "string"
                                        ? { value: opt, label: opt }
                                        : opt
                                    )
                                    .map((opt, optIndex) => (
                                      <option key={optIndex} value={opt.value}>
                                        {opt.label || opt.value}
                                      </option>
                                    ))}
                                </select>
                              </div>
                            )}
                          {section.type === "checkbox" &&
                            Array.isArray(section.options) &&
                            section.options.length > 0 && (
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  القيم المحددة
                                </label>
                                <div className="space-y-2">
                                  {section.options
                                    .map((opt) =>
                                      typeof opt === "string"
                                        ? { value: opt, label: opt }
                                        : opt
                                    )
                                    .map((opt, optIndex) => {
                                      const selectedValues = Array.isArray(
                                        section.value
                                      )
                                        ? section.value
                                        : [];
                                      return (
                                        <label
                                          key={optIndex}
                                          className="flex items-center gap-2"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={selectedValues.includes(
                                              opt.value
                                            )}
                                            onChange={(e) => {
                                              const currentValues =
                                                Array.isArray(section.value)
                                                  ? section.value
                                                  : [];
                                              const newValues = e.target.checked
                                                ? [...currentValues, opt.value]
                                                : currentValues.filter(
                                                    (v) => v !== opt.value
                                                  );
                                              updateCustomContentSection(
                                                section.id,
                                                {
                                                  value: newValues,
                                                }
                                              );
                                            }}
                                          />
                                          <span>{opt.label || opt.value}</span>
                                        </label>
                                      );
                                    })}
                                </div>
                              </div>
                            )}
                        </div>
                      )}

                      {/* List Content */}
                      {section.type === "list" && (
                        <div className="mb-4">
                          <div className="flex justify-between items-center mb-2">
                            <label className="text-sm font-medium text-gray-700">
                              عناصر القائمة
                            </label>
                            <button
                              type="button"
                              onClick={() => addListItem(section.id)}
                              className="bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-sm hover:bg-[hsl(173,100%,35%)]"
                            >
                              + خيار جديد
                            </button>
                          </div>
                          <div className="space-y-2">
                            {(() => {
                              // Debug: Log original listItems

                              // First, ensure all items in section.listItems have IDs
                              const normalizedListItems = (
                                Array.isArray(section.listItems)
                                  ? section.listItems
                                  : []
                              ).map((item, index) => {
                                if (typeof item === "string") {
                                  return {
                                    id: `item-${section.id}-${index}`,
                                    value: item,
                                    label: item,
                                    price: "",
                                  };
                                }
                                return {
                                  ...item,
                                  id: item.id || `item-${section.id}-${index}`,
                                };
                              });

                              // Update section.listItems in state if they don't have IDs
                              // Only update if IDs are missing
                              const needsUpdate = normalizedListItems.some(
                                (item) => !item.id
                              );
                              if (needsUpdate) {
                                setTimeout(() => {
                                  updateCustomContentSection(section.id, {
                                    listItems: normalizedListItems,
                                  });
                                }, 0);
                              }

                              // Don't filter empty items in the input view - show all items including empty ones
                              // This allows users to add new empty items and fill them
                              const processedItems = normalizedListItems.filter(
                                (item) => item !== null && item !== undefined
                              );

                              // Remove duplicates based on id first, then value+label combination
                              const seen = new Set();
                              const uniqueItems = processedItems.filter(
                                (item) => {
                                  // Use id as primary key, fallback to value+label
                                  const key =
                                    item.id ||
                                    `${item.value || ""}-${item.label || ""}`;
                                  if (seen.has(key)) {
                                    return false; // Duplicate found
                                  }
                                  seen.add(key);
                                  return true;
                                }
                              );

                              return uniqueItems.length > 0
                                ? uniqueItems.map((item, displayIndex) => (
                                    <div
                                      key={
                                        item.id ||
                                        `display-${section.id}-${displayIndex}`
                                      }
                                      className="flex gap-2 items-center border border-gray-300 rounded p-2 bg-white"
                                    >
                                      <input
                                        type="text"
                                        value={item.label || ""}
                                        onChange={(e) =>
                                          updateListItem(
                                            section.id,
                                            item.id,
                                            "label",
                                            e.target.value
                                          )
                                        }
                                        className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
                                        placeholder="النص المعروض (مثل: غرفة رباعية)"
                                      />
                                      <input
                                        type="number"
                                        value={item.price || ""}
                                        onChange={(e) =>
                                          updateListItem(
                                            section.id,
                                            item.id,
                                            "price",
                                            e.target.value
                                          )
                                        }
                                        className="w-24 border border-gray-300 rounded px-2 py-1 text-sm"
                                        placeholder="السعر"
                                        min="0"
                                        step="0.01"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          removeListItem(section.id, item.id);
                                        }}
                                        className="bg-red-500 text-white px-2 py-1 rounded text-sm hover:bg-red-600"
                                      >
                                        حذف
                                      </button>
                                    </div>
                                  ))
                                : null;
                            })()}
                            {(!Array.isArray(section.listItems) ||
                              section.listItems.length === 0) && (
                              <p className="text-xs text-gray-400 text-center py-2">
                                لا توجد عناصر. اضغط "+ خيار جديد" لإضافة عنصر
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Gallery Content */}
                      {section.type === "gallery" && (
                        <div className="mb-4">
                          <div className="flex justify-between items-center mb-2">
                            <label className="text-sm font-medium text-gray-700">
                              صور المعرض
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => {
                                const files = Array.from(e.target.files || []);
                                if (files.length > 0) {
                                  const newImages = files.map((file) => ({
                                    url: URL.createObjectURL(file),
                                    file: file,
                                  }));
                                  const currentImages =
                                    section.galleryImages || [];
                                  updateCustomContentSection(section.id, {
                                    galleryImages: [
                                      ...currentImages,
                                      ...newImages,
                                    ],
                                  });
                                }
                              }}
                              className="hidden"
                              id={`gallery-upload-${section.id}`}
                            />
                            <label
                              htmlFor={`gallery-upload-${section.id}`}
                              className="bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-sm hover:bg-[hsl(173,100%,35%)] cursor-pointer"
                            >
                              + إضافة صور
                            </label>
                          </div>
                          <div className="grid grid-cols-3 gap-2 mt-2">
                            {(section.galleryImages || []).map(
                              (image, imgIndex) => (
                                <div key={imgIndex} className="relative">
                                  <img
                                    src={image.url}
                                    alt={`Gallery ${imgIndex + 1}`}
                                    className="w-full h-24 object-cover rounded"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newImages = (
                                        section.galleryImages || []
                                      ).filter((_, i) => i !== imgIndex);
                                      updateCustomContentSection(section.id, {
                                        galleryImages: newImages,
                                      });
                                    }}
                                    className="absolute top-1 left-1 bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                                  >
                                    حذف
                                  </button>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* Testimonials Content */}
                      {section.type === "testimonials" && (
                        <div className="mb-4">
                          <div className="flex justify-between items-center mb-2">
                            <label className="text-sm font-medium text-gray-700">
                              شهادات العملاء
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const currentTestimonials =
                                  section.testimonials || [];
                                updateCustomContentSection(section.id, {
                                  testimonials: [
                                    ...currentTestimonials,
                                    {
                                      id: Date.now().toString(),
                                      name: "",
                                      image: null,
                                      imageFile: null,
                                      text: "",
                                      rating: 5,
                                    },
                                  ],
                                });
                              }}
                              className="bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-sm hover:bg-[hsl(173,100%,35%)]"
                            >
                              + إضافة شهادة
                            </button>
                          </div>
                          <div className="space-y-4">
                            {(section.testimonials || []).map(
                              (testimonial, testIndex) => (
                                <div
                                  key={testimonial.id || testIndex}
                                  className="border border-gray-300 rounded-lg p-4 bg-gray-50"
                                >
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-medium text-gray-700">
                                      شهادة #{testIndex + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newTestimonials = (
                                          section.testimonials || []
                                        ).filter((_, i) => i !== testIndex);
                                        updateCustomContentSection(section.id, {
                                          testimonials: newTestimonials,
                                        });
                                      }}
                                      className="text-red-600 hover:text-red-800 text-sm"
                                    >
                                      حذف
                                    </button>
                                  </div>
                                  <div className="space-y-3">
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        اسم العميل
                                      </label>
                                      <input
                                        type="text"
                                        value={testimonial.name || ""}
                                        onChange={(e) => {
                                          const newTestimonials = [
                                            ...(section.testimonials || []),
                                          ];
                                          newTestimonials[testIndex] = {
                                            ...testimonial,
                                            name: e.target.value,
                                          };
                                          updateCustomContentSection(
                                            section.id,
                                            {
                                              testimonials: newTestimonials,
                                            }
                                          );
                                        }}
                                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                                        placeholder="اسم العميل"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        صورة العميل
                                      </label>
                                      <ImageUploader
                                        images={
                                          testimonial.image
                                            ? [
                                                {
                                                  url: testimonial.image,
                                                  file: testimonial.imageFile,
                                                },
                                              ]
                                            : []
                                        }
                                        onUpload={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            const imageUrl =
                                              URL.createObjectURL(file);
                                            const newTestimonials = [
                                              ...(section.testimonials || []),
                                            ];
                                            newTestimonials[testIndex] = {
                                              ...testimonial,
                                              image: imageUrl,
                                              imageFile: file,
                                            };
                                            updateCustomContentSection(
                                              section.id,
                                              {
                                                testimonials: newTestimonials,
                                              }
                                            );
                                          }
                                        }}
                                        onRemove={() => {
                                          const newTestimonials = [
                                            ...(section.testimonials || []),
                                          ];
                                          newTestimonials[testIndex] = {
                                            ...testimonial,
                                            image: null,
                                            imageFile: null,
                                          };
                                          updateCustomContentSection(
                                            section.id,
                                            {
                                              testimonials: newTestimonials,
                                            }
                                          );
                                        }}
                                        multiple={false}
                                        label="اضغط لرفع صورة العميل"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        نص الشهادة
                                      </label>
                                      <textarea
                                        value={testimonial.text || ""}
                                        onChange={(e) => {
                                          const newTestimonials = [
                                            ...(section.testimonials || []),
                                          ];
                                          newTestimonials[testIndex] = {
                                            ...testimonial,
                                            text: e.target.value,
                                          };
                                          updateCustomContentSection(
                                            section.id,
                                            {
                                              testimonials: newTestimonials,
                                            }
                                          );
                                        }}
                                        rows="3"
                                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                                        placeholder="نص الشهادة..."
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-medium text-gray-600 mb-1">
                                        التقييم (1-5)
                                      </label>
                                      <input
                                        type="number"
                                        min="1"
                                        max="5"
                                        value={testimonial.rating || 5}
                                        onChange={(e) => {
                                          const newTestimonials = [
                                            ...(section.testimonials || []),
                                          ];
                                          newTestimonials[testIndex] = {
                                            ...testimonial,
                                            rating:
                                              parseInt(e.target.value) || 5,
                                          };
                                          updateCustomContentSection(
                                            section.id,
                                            {
                                              testimonials: newTestimonials,
                                            }
                                          );
                                        }}
                                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* Keep support for old types (html, images, mixed) for backward compatibility */}
                      {(section.type === "text" || section.type === "html") &&
                        section.type === "html" && (
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              المحتوى (HTML)
                            </label>
                            <textarea
                              value={section.content || ""}
                              onChange={(e) =>
                                updateCustomContentSection(section.id, {
                                  content: e.target.value,
                                })
                              }
                              rows="6"
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                              placeholder="أدخل HTML هنا..."
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              يمكنك استخدام HTML tags مثل &lt;p&gt;,
                              &lt;strong&gt;, &lt;em&gt;, &lt;br&gt;, إلخ
                            </p>
                          </div>
                        )}

                      {(section.type === "images" ||
                        section.type === "mixed") && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            الصور
                          </label>
                          <ImageUploader
                            images={
                              Array.isArray(section.images)
                                ? section.images
                                : []
                            }
                            onUpload={(e) => {
                              const files = Array.from(e.target.files);
                              const newImages = files.map((file) => ({
                                url: URL.createObjectURL(file),
                                name: file.name,
                                file: file,
                              }));
                              handleContentSectionImageUpload(section.id, [
                                ...(Array.isArray(section.images)
                                  ? section.images
                                  : []),
                                ...newImages,
                              ]);
                            }}
                            onRemove={(index) => {
                              const currentImages = Array.isArray(
                                section.images
                              )
                                ? section.images
                                : [];
                              const newImages = currentImages.filter(
                                (_, i) => i !== index
                              );
                              handleContentSectionImageUpload(
                                section.id,
                                newImages
                              );
                            }}
                            onReorder={(fromIndex, toIndex) => {
                              const currentImages = Array.isArray(
                                section.images
                              )
                                ? section.images
                                : [];
                              const newImages = [...currentImages];
                              const [movedImage] = newImages.splice(
                                fromIndex,
                                1
                              );
                              newImages.splice(toIndex, 0, movedImage);
                              handleContentSectionImageUpload(
                                section.id,
                                newImages
                              );
                            }}
                            uploading={false}
                            multiple={true}
                            label="اضغط لرفع صور للقسم"
                            accept="image/*"
                          />
                        </div>
                      )}

                      {section.type === "mixed" && (
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            النص
                          </label>
                          <textarea
                            value={section.content || ""}
                            onChange={(e) =>
                              updateCustomContentSection(section.id, {
                                content: e.target.value,
                              })
                            }
                            rows="4"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                            placeholder="أدخل النص هنا..."
                          />
                        </div>
                      )}

                      {/* Preview */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          معاينة القسم
                        </label>
                        <div className="bg-white p-4 rounded border">
                          {renderContentSectionPreview(section)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCustomContentSection(section.id)}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 text-sm"
                      >
                        حذف القسم
                      </button>
                    </div>
                  )
                )}

                <button
                  type="button"
                  onClick={addCustomContentSection}
                  className="bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,35%)]"
                >
                  + إضافة قسم محتوى مخصص
                </button>
              </div>
            </div>

            {/* Badge */}
            <div>
              <h2 className="text-xl font-semibold mb-4 text-gray-800">
                الشارة
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingProduct?.showBadge || false}
                      onChange={(e) =>
                        handleFormChange("showBadge", e.target.checked)
                      }
                    />
                    <span>إظهار الشارة</span>
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    نص الشارة
                  </label>
                  <input
                    type="text"
                    value={editingProduct?.badge || ""}
                    onChange={(e) => handleFormChange("badge", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                    placeholder="مثال: الأكثر مبيعاً"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    نوع الشارة
                  </label>
                  <select
                    value={editingProduct?.badgeType || "bestseller"}
                    onChange={(e) =>
                      handleFormChange("badgeType", e.target.value)
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  >
                    <option value="bestseller">الأكثر مبيعاً</option>
                    <option value="discount">خصم</option>
                    <option value="new">جديد</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end gap-4">
              <button
                onClick={handleSaveProduct}
                disabled={loading}
                className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,35%)] disabled:opacity-50"
              >
                {loading ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
                {success}
              </div>
            )}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)]">
            إدارة باقات الحج
          </h1>
          <div className="flex items-center gap-4">
            <label className="text-lg font-semibold text-gray-700">
              اختر الفئة:
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="border border-gray-300 rounded-lg px-4 py-2 text-lg font-medium focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddProduct}
              className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-6 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)]"
            >
              + إضافة باقة حج جديدة
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">جاري التحميل...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-lg shadow-md overflow-hidden"
              >
                <img
                  src={
                    product.images?.[0]?.url ||
                    "https://via.placeholder.com/300x200"
                  }
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
                <div className="p-4">
                  <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-2">
                    {product.name}
                  </h3>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                    {product.shortDescription || product.description}
                  </p>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xl font-bold text-[hsl(173,100%,25%)]">
                      {product.price} ريال
                    </span>
                    {product.badge && product.showBadge && (
                      <span className="bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded text-xs">
                        {product.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditProduct(product)}
                      className="flex-1 cursor-pointer bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 text-sm"
                    >
                      تعديل
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(product.id)}
                      className="flex-1 cursor-pointer bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 text-sm"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mt-4">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mt-4">
            {success}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminAlhaj;
