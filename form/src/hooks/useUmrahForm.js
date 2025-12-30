import { useState, useMemo } from 'react';

const generateRequestId = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `GU-${year}${month}${day}-${randomPart}`;
};

const encode = (data) => {
  return Object.keys(data)
    .map(key => encodeURIComponent(key) + "=" + encodeURIComponent(data[key]))
    .join("&");
}

const initialFormData = {
  fullName: '',
  phoneNumber: '',
  email: '',
  travelDate: '',
  programDuration: '',
  makkahPeriod: '',
  madinahPeriod: '',
  adults: 1,
  children: 0,
  infants: 0,
  services: {
    visa: false,
    flights: false,
    makkahHotel: false,
    madinahHotel: false,
    internalTransfers: false,
    haramainTrain: false,
    otherServices: false,
  },
  otherServicesText: '',
  hotelTypes: {
    economy: false,
    premium: false,
    luxury: false,
    haramView: false,
    otherHotels: false,
  },
  otherHotelsText: '',
  notes: ''
};

export const useUmrahForm = (toast, serviceOptions, hotelTypeOptions) => {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRequestId, setSubmittedRequestId] = useState(null);

  const progress = useMemo(() => {
    let filledFields = 0;
    const totalFields = 7; // Main fields to check for progress

    if (formData.fullName) filledFields++;
    if (formData.phoneNumber) filledFields++;
    if (formData.email) filledFields++;
    if (formData.travelDate) filledFields++;
    if (formData.programDuration) filledFields++;
    if (Object.values(formData.services).some(v => v)) filledFields++;
    if (Object.values(formData.hotelTypes).some(v => v)) filledFields++;
    
    return (filledFields / totalFields) * 100;
  }, [formData]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) newErrors.fullName = 'الاسم الكامل مطلوب';
    
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'رقم الجوال مطلوب';
    } else if (!/^[+]?[\d\s-()]{10,}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'رقم الجوال غير صحيح';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'البريد الإلكتروني مطلوب';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'البريد الإلكتروني غير صحيح';
    }

    if (!formData.travelDate) newErrors.travelDate = 'تاريخ السفر مطلوب';
    if (!formData.programDuration.trim()) newErrors.programDuration = 'مدة البرنامج مطلوبة';

    if (Object.values(formData.services).every(v => v === false)) {
        newErrors.services = 'الرجاء اختيار خدمة واحدة على الأقل';
    }
    if (Object.values(formData.hotelTypes).every(v => v === false)) {
        newErrors.hotelTypes = 'الرجاء اختيار نوع فندق واحد على الأقل';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleCheckboxChange = (group, name) => {
    setFormData(prev => ({
      ...prev,
      [group]: {
        ...prev[group],
        [name]: !prev[group][name]
      }
    }));
     if (errors[group]) {
      setErrors(prev => ({ ...prev, [group]: '' }));
    }
  };

  const handleCounterChange = (name, value) => {
    let newValue = Math.max(0, value);
    if(name === 'adults') {
        newValue = Math.max(1, value);
    }
    setFormData(prev => ({ ...prev, [name]: newValue }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast({
        title: "بيانات غير مكتملة",
        description: "يرجى مراجعة الحقول المطلوبة وتعبئتها.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    const newRequestId = generateRequestId();
    
    const servicesList = Object.keys(formData.services)
      .filter(key => formData.services[key])
      .map(key => serviceOptions.find(opt => opt.id === key)?.label)
      .join(', ');

    const hotelTypesList = Object.keys(formData.hotelTypes)
      .filter(key => formData.hotelTypes[key])
      .map(key => hotelTypeOptions.find(opt => opt.id === key)?.label)
      .join(', ');

    const submissionData = {
      'form-name': 'umrah-registration',
      requestId: newRequestId,
      fullName: formData.fullName,
      phoneNumber: formData.phoneNumber,
      email: formData.email,
      travelDate: formData.travelDate,
      programDuration: formData.programDuration,
      makkahPeriod: formData.makkahPeriod,
      madinahPeriod: formData.madinahPeriod,
      adults: formData.adults,
      children: formData.children,
      infants: formData.infants,
      services: servicesList,
      otherServicesText: formData.otherServicesText,
      hotelTypes: hotelTypesList,
      otherHotelsText: formData.otherHotelsText,
      notes: formData.notes,
    };

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encode(submissionData)
      });

      if (response.ok) {
        setSubmittedRequestId(newRequestId);
      } else {
        throw new Error('فشل في الإرسال');
      }
    } catch (error) {

      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء إرسال الطلب، الرجاء المحاولة مرة أخرى.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    formData,
    errors,
    isSubmitting,
    submittedRequestId,
    setSubmittedRequestId,
    handleInputChange,
    handleCheckboxChange,
    handleCounterChange,
    handleSubmit,
    progress
  };
};