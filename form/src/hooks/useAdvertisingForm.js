import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "react-i18next";
import { submitAdvertisingRequest } from "../services/firebaseService";

const initialFormData = {
  country: "",
  companyName: "",
  shortName: "",
  commercialNumber: "",
  licenseNumber: "",
  licenseExpiry: "",
  headquarters: "",
  branches: [],
  contactPerson: "",
  jobTitle: "",
  contactPhone: "",
  officialEmail: "",
  website: "",
  facebook: "",
  twitter: "",
  instagram: "",
  whatsapp: "",
  commercialLicenseFile: null,
  tourismLicenseFile: null,
  additionalDocsFile: null,
  services: {
    hajj: false,
    umrah: false,
    hotels: false,
    transport: false,
    visas: false,
    tours: false,
    flights: false,
    other: false,
  },
  campaignDuration: "",
  adObjective: "",
  declarations: {
    declaration1: false,
    declaration2: false,
    declaration3: false,
    declaration4: false,
  },
  showSecondaryContact: false,
  contactPerson2: "",
  jobTitle2: "",
  contactPhone2: "",
  officialEmail2: "",
};

const requiredFields = [
  "country",
  "companyName",
  "commercialNumber",
  "licenseNumber",
  "licenseExpiry",
  "headquarters",
  "contactPerson",
  "contactPhone",
  "officialEmail",
  "commercialLicenseFile",
  "tourismLicenseFile",
  "services",
  "campaignDuration",
  "adObjective",
  "declarations",
];

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = (error) => reject(error);
  });

export const useAdvertisingForm = () => {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const calculateProgress = () => {
      let completedFields = 0;

      requiredFields.forEach((field) => {
        if (field === "services") {
          if (Object.values(formData.services).some((v) => v)) {
            completedFields++;
          }
        } else if (field === "declarations") {
          if (Object.values(formData.declarations).every((v) => v)) {
            completedFields++;
          }
        } else if (formData[field]) {
          completedFields++;
        }
      });

      const totalFields = requiredFields.length;
      setProgress((completedFields / totalFields) * 100);
    };

    calculateProgress();
  }, [formData]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.country) newErrors.country = t("errorRequired");
    if (!formData.companyName) newErrors.companyName = t("errorRequired");
    if (!formData.commercialNumber)
      newErrors.commercialNumber = t("errorRequired");
    if (!formData.licenseNumber) newErrors.licenseNumber = t("errorRequired");
    if (!formData.licenseExpiry) newErrors.licenseExpiry = t("errorRequired");
    if (!formData.headquarters) newErrors.headquarters = t("errorRequired");
    if (!formData.contactPerson) newErrors.contactPerson = t("errorRequired");
    if (!formData.contactPhone) newErrors.contactPhone = t("errorRequired");
    if (!formData.officialEmail || !/\S+@\S+\.\S+/.test(formData.officialEmail))
      newErrors.officialEmail = t("errorInvalidEmail");
    if (!formData.commercialLicenseFile)
      newErrors.commercialLicenseFile = t("errorRequired");
    if (!formData.tourismLicenseFile)
      newErrors.tourismLicenseFile = t("errorRequired");
    if (!Object.values(formData.services).some((v) => v))
      newErrors.services = t("errorSelectService");
    if (!formData.campaignDuration)
      newErrors.campaignDuration = t("errorRequired");
    if (!formData.adObjective) newErrors.adObjective = t("errorRequired");
    if (!Object.values(formData.declarations).every((v) => v))
      newErrors.declarations = t("errorDeclarations");

    // Social media validation - only validate if field has content
    const domainRegex =
      /^(www\.)?[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*(\/[^\s]*)?$/;

    if (formData.facebook && !domainRegex.test(formData.facebook)) {
      newErrors.facebook = t("errorInvalidDomain");
    }
    if (formData.twitter && !domainRegex.test(formData.twitter)) {
      newErrors.twitter = t("errorInvalidDomain");
    }
    if (formData.instagram && !domainRegex.test(formData.instagram)) {
      newErrors.instagram = t("errorInvalidDomain");
    }
    if (formData.whatsapp && !domainRegex.test(formData.whatsapp)) {
      newErrors.whatsapp = t("errorInvalidDomain");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleCheckboxChange = (group, name) => {
    setFormData((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [name]: !prev[group][name],
      },
    }));
    if (errors[group]) {
      setErrors((prev) => ({ ...prev, [group]: "" }));
    }
  };

  const toggleSecondaryContact = () => {
    setFormData((prev) => ({
      ...prev,
      showSecondaryContact: !prev.showSecondaryContact,
    }));
  };

  const handleSelectChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setFormData((prev) => ({ ...prev, [name]: files[0] || null }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleBranchesChange = (newBranches) => {
    setFormData((prev) => ({ ...prev, branches: newBranches }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast({
        variant: "destructive",
        title: t("errorToastTitle"),
        description: t("errorToastDescription"),
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const newRequestId = `GU-${Date.now().toString().slice(-6)}`;
      setRequestId(newRequestId);

      // Prepare form data with request ID
      const formDataWithId = {
        ...formData,
        requestId: newRequestId,
        language: i18n.language, // Save the current language
      };

      // Submit to Firebase first
      try {
        const firebaseResult = await submitAdvertisingRequest(formDataWithId);

        // Show success message
        setIsSuccess(true);
        toast({
          variant: "success",
          title: " تم إرسال الطلب بنجاح!",
          description: `تم إرسال طلب الإعلان بنجاح\\nرقم الطلب: ${newRequestId}\\nسنراجع طلبك وسنتواصل معك قريباً`,
          duration: 10000,
        });
      } catch (firebaseError) {

        // Try email submission as fallback
        try {
          const attachments = [];
          if (formData.commercialLicenseFile) {
            attachments.push({
              filename: formData.commercialLicenseFile.name,
              content: await fileToBase64(formData.commercialLicenseFile),
            });
          }
          if (formData.tourismLicenseFile) {
            attachments.push({
              filename: formData.tourismLicenseFile.name,
              content: await fileToBase64(formData.tourismLicenseFile),
            });
          }
          if (formData.additionalDocsFile) {
            attachments.push({
              filename: formData.additionalDocsFile.name,
              content: await fileToBase64(formData.additionalDocsFile),
            });
          }

          const payload = {
            ...formData,
            requestId: newRequestId,
            commercialLicenseFile: undefined,
            tourismLicenseFile: undefined,
            additionalDocsFile: undefined,
            attachments,
          };

          const translations = i18n.getResourceBundle(
            i18n.language,
            "translation"
          );

          // Send email notification (only in production or if Netlify function is available)
          const response = await fetch("/.netlify/functions/send-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ formData: payload, translations }),
          });

          if (!response.ok) {
            throw new Error(`Server error: ${response.statusText}`);
          }

          setIsSuccess(true);
          toast({
            variant: "success",
            title: " تم إرسال الطلب بنجاح!",
            description: `تم إرسال طلب الإعلان بنجاح\\nرقم الطلب: ${newRequestId}\\nسنراجع طلبك وسنتواصل معك قريباً`,
            duration: 10000,
          });
        } catch (emailError) {

          // If both Firebase and email fail, show error
          toast({
            variant: "destructive",
            title: t("errorSubmitTitle"),
            description: t("errorSubmitDescription"),
          });
        }
      }
    } catch (error) {

      toast({
        variant: "destructive",
        title: t("errorSubmitTitle"),
        description: t("errorSubmitDescription"),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeSuccessDialog = () => {
    setIsSuccess(false);
    setFormData(initialFormData);
    setProgress(0);
  };

  return {
    formData,
    errors,
    isSubmitting,
    isSuccess,
    requestId,
    progress,
    handleInputChange,
    handleCheckboxChange,
    handleSelectChange,
    handleFileChange,
    handleBranchesChange,
    toggleSecondaryContact,
    handleSubmit,
    closeSuccessDialog,
  };
};
