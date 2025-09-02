import React, { useState, useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import transImage1 from "../assets/transportation/trans1.png";
import transImage2 from "../assets/transportation/trans2.png";
import transImage3 from "../assets/transportation/trans3.png";
import { db } from "../firebase/config";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { getTransportationOptions } from "../services/transportationOptionsApi";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  name: "",
  email: "",
  countryCode: "+966",
  phone: "",
  serviceType: "",
  vehicleType: "",
  passengers: "",
  pickupDate: "",
  pickupTime: "",
  pickupLocation: "",
  dropoffLocation: "",
  from: "",
  to: "",
  notes: "",
};

const serviceTypes = [
  { value: "", label: "اختر نوع الخدمة" },
  { value: "airport-pickup", label: "استقبال من المطار" },
  { value: "airport-dropoff", label: "توصيل إلى المطار" },
  { value: "haramain-transfer", label: "التنقل بين الحرمين" },
  { value: "attractions-tour", label: "جولات المزارات" },
  { value: "group-transfer", label: "نقل المجموعات" },
  { value: "vip-service", label: "خدمة VIP" },
  { value: "car-rental", label: "تأجير سيارات" },
];

const fallbackVehicleTypes = [
  { value: "", label: "اختر نوع المركبة" },
  { value: "sedan", label: "سيارة سيدان" },
  { value: "suv", label: "سيارة SUV" },
  { value: "van", label: "حافلة صغيرة" },
  { value: "bus", label: "حافلة متوسطة" },
  { value: "luxury", label: "سيارة فاخرة" },
  { value: "coach", label: "حافلة كبيرة" },
];

const TransportationLand = () => {
  const { currentUser } = useAuth();
  // Country codes for phone numbers
  const countryCodes = [
    { code: "+966", country: "السعودية", flag: "🇸🇦" },
    { code: "+962", country: "الأردن", flag: "🇯🇴" },
    { code: "+971", country: "الإمارات", flag: "🇦🇪" },
    { code: "+965", country: "الكويت", flag: "🇰🇼" },
    { code: "+973", country: "البحرين", flag: "🇧🇭" },
    { code: "+968", country: "عمان", flag: "🇴🇲" },
    { code: "+974", country: "قطر", flag: "🇶🇦" },
    { code: "+20", country: "مصر", flag: "🇪🇬" },
    { code: "+212", country: "المغرب", flag: "🇲🇦" },
    { code: "+216", country: "تونس", flag: "🇹🇳" },
    { code: "+213", country: "الجزائر", flag: "🇩🇿" },
    { code: "+002", country: "أخرى", flag: "🌍" },
  ];
  const services = [
    {
      title: "نقل من المطار",
      description: "خدمة نقل مريحة من المطار إلى الفندق مع سائقين محترفين",
      icon: "fas fa-plane-arrival",
    },
    {
      title: "نقل داخلي",
      description: "تنقلات داخلية مريحة بين المواقع المقدسة",
      icon: "fas fa-car",
    },
    {
      title: "رحلات يومية",
      description: "رحلات منظمة إلى المواقع المقدسة والمزارات",
      icon: "fas fa-route",
    },
    {
      title: "سائق خاص",
      description: "خدمة سائق خاص مع مركبات فاخرة",
      icon: "fas fa-user-tie",
    },
  ];

  const vehicles = [
    {
      type: "سيارات فاخرة",
      description: "سيارات حديثة ومريحة للعائلات الصغيرة",
      capacity: "4 أشخاص",
      features: ["تكييف", "وسائد مريحة", "مساحة للأمتعة"],
      image: transImage1,
    },
    {
      type: "فانات",
      description: "فانات مريحة للعائلات المتوسطة",
      capacity: "8-12 شخص",
      features: ["تكييف", "مساحة واسعة", "تلفاز", "مقاعد مريحة"],
      image: transImage2,
    },
    {
      type: "باصات",
      description: "باصات حديثة للجماعات الكبيرة",
      capacity: "30-45 شخص",
      features: ["تكييف مركزي", "حمام", "تلفاز", "مقاعد مريحة"],
      image: transImage3,
    },
  ];

  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [options, setOptions] = useState({ locations: [], carTypes: [] });

  useEffect(() => {
    getTransportationOptions().then((data) => {
      setOptions({
        locations: data.locations || [],
        carTypes: data.carTypes || [],
      });
    });
  }, []);

  // Populate form with current user data if available
  useEffect(() => {
    if (currentUser) {
      const fullPhone = currentUser.phoneNumber || currentUser.phone || "";
      let detectedCode = "+966";
      let detectedNumber = "";

      if (fullPhone) {
        const cleanedFull = String(fullPhone).replace(/\s+/g, "");
        const match = countryCodes.find((c) => cleanedFull.startsWith(c.code));
        if (match) {
          detectedCode = match.code;
          detectedNumber = cleanedFull
            .slice(match.code.length)
            .replace(/\D/g, "");
        } else if (fullPhone.includes(" ")) {
          const parts = fullPhone.split(" ");
          if (countryCodes.some((c) => c.code === parts[0])) {
            detectedCode = parts[0];
            detectedNumber = parts.slice(1).join("").replace(/\D/g, "");
          } else {
            detectedNumber = fullPhone.replace(/\D/g, "");
          }
        } else {
          detectedNumber = fullPhone.replace(/\D/g, "");
        }
      }

      setForm((prev) => ({
        ...prev,
        name: currentUser.displayName || prev.name,
        email: currentUser.email || prev.email,
        countryCode: prev.countryCode || detectedCode,
        phone: prev.phone || detectedNumber,
      }));
    }
  }, [currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      // Validate required fields
      if (
        !form.name ||
        !form.email ||
        !form.phone ||
        !form.serviceType ||
        !form.vehicleType ||
        !form.passengers ||
        !form.pickupDate ||
        !form.pickupTime
      ) {
        setError("يرجى ملء جميع الحقول المطلوبة");
        setSubmitting(false);
        return;
      }

      // Validate phone number (at least 8 digits)
      const phoneDigitsOnly = String(form.phone).replace(/\D/g, "");
      if (phoneDigitsOnly.length < 8) {
        setError("يرجى إدخال رقم هاتف صحيح");
        setSubmitting(false);
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(form.email)) {
        setError("يرجى إدخال بريد إلكتروني صحيح");
        setSubmitting(false);
        return;
      }

      // Normalize phone: country code + digits only (no spaces)
      const normalizedFullPhone = `${
        form.countryCode || "+966"
      }${phoneDigitsOnly}`;

      const bookingData = {
        ...form,
        createdAt: Timestamp.now(),
        orderStatus: "pending",
        paymentStatus: "unpaid",
        // Ensure all string fields are trimmed
        name: form.name.trim(),
        email: form.email.trim(),
        phone: normalizedFullPhone,
        serviceType: form.serviceType.trim(),
        vehicleType: form.vehicleType.trim(),
        passengers: form.passengers.toString(),
        pickupDate: form.pickupDate,
        pickupTime: form.pickupTime,
        from: form.from?.trim() || "",
        to: form.to?.trim() || "",
        notes: form.notes?.trim() || "",
        // Add user profile data for admin access
        userId: currentUser?.uid || null,
        customerName: form.name.trim(),
        customerEmail: form.email.trim(),
        customerPhone: normalizedFullPhone,
      };

      console.log("Submitting transportation booking:", bookingData);

      await addDoc(collection(db, "transportationBookings"), bookingData);
      setSuccess("تم إرسال طلبك بنجاح! سنقوم بالتواصل معك قريباً.");
      setForm(initialForm);
    } catch (error) {
      console.error("Error submitting transportation booking:", error);
      setError(
        "حدث خطأ أثناء إرسال الطلب. يرجى المحاولة مرة أخرى أو التواصل معنا."
      );
    }
    setSubmitting(false);
  };

  const fadeInUp = {
    initial: { opacity: 0, y: 100 },
    whileInView: { opacity: 1, y: 50 },
    viewport: { once: true },
    transition: { duration: 0.8 },
  };
  return (
    <>
      <Header />
      <main className="bg-gray-50 mt-8">
        <div
          className="container mx-auto px-4 max-w-3xl py-20"
          variants={fadeInUp}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true }}
        >
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold mb-2 text-[hsl(173,100%,25%)]">
                احجز خدمة النقل الآن
              </h2>
              <p className="text-gray-500">
                املأ النموذج التالي لحجز خدمة النقل المناسبة لك
              </p>
            </div>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block mb-1 font-medium">الاسم الكامل</label>
                  <input
                    type="text"
                    name="name"
                    className="w-full p-3 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2"
                    placeholder="أدخل الاسم الكامل"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    name="email"
                    className="w-full p-3 border border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 rounded-lg"
                    placeholder="أدخل البريد الإلكتروني"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">رقم الهاتف</label>
                  <div className="flex">
                    <select
                      value={form.countryCode}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          countryCode: e.target.value,
                        }))
                      }
                      className="px-3 py-3 border border-gray-300 rounded-r-lg border-r-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 bg-gray-50"
                    >
                      {countryCodes.map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.flag} {country.code}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      name="phone"
                      inputMode="numeric"
                      className="w-full p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border border-gray-300 rounded-l-lg"
                      placeholder="أدخل رقم الهاتف"
                      value={form.phone}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        handleChange({
                          target: { name: "phone", value: digitsOnly },
                        });
                      }}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block mb-1 font-medium">نوع الخدمة</label>
                  <select
                    name="serviceType"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    value={form.serviceType}
                    onChange={handleChange}
                    required
                  >
                    {serviceTypes.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">نوع المركبة</label>
                  <select
                    name="vehicleType"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    value={form.vehicleType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">اختر نوع المركبة</option>
                    {options.carTypes.length > 0
                      ? options.carTypes.map((v) => (
                          <option key={v.label} value={v.label}>
                            {v.label}{" "}
                            {v.capacity ? `(${v.capacity} أفراد)` : ""}
                          </option>
                        ))
                      : fallbackVehicleTypes.map((v) => (
                          <option key={v.value} value={v.value}>
                            {v.label}
                          </option>
                        ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">عدد الركاب</label>
                  <input
                    type="number"
                    name="passengers"
                    className="w-full p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border border-gray-300 rounded-lg"
                    placeholder="أدخل عدد الركاب"
                    min={1}
                    value={form.passengers}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">تاريخ الرحلة</label>
                  <input
                    type="date"
                    name="pickupDate"
                    className="w-full p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border border-gray-300 rounded-lg"
                    min="2025-06-28"
                    value={form.pickupDate}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">وقت الرحلة</label>
                  <input
                    type="time"
                    name="pickupTime"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    value={form.pickupTime}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">من</label>
                  <select
                    name="from"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    value={form.from}
                    onChange={handleChange}
                  >
                    <option value="">اختر الوجهة</option>
                    {options.locations.map((loc, idx) => (
                      <option key={idx} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">إلى</label>
                  <select
                    name="to"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    value={form.to}
                    onChange={handleChange}
                  >
                    <option value="">اختر الوجهة</option>
                    {options.locations.map((loc, idx) => (
                      <option key={idx} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                {/* <div>
                  <label className="block mb-1 font-medium">
                    مكان الانطلاق
                  </label>
                  <input
                    type="text"
                    name="pickupLocation"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    placeholder="أدخل مكان الانطلاق"
                    value={form.pickupLocation}
                    onChange={handleChange}
                    required
                  />
                </div> */}
                {/* <div>
                  <label className="block mb-1 font-medium">مكان الوصول</label>
                  <input
                    type="text"
                    name="dropoffLocation"
                    className="w-full p-3 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border-gray-300 rounded-lg"
                    placeholder="أدخل مكان الوصول"
                    value={form.dropoffLocation}
                    onChange={handleChange}
                    required
                  />
                </div> */}
              </div>
              <div>
                <label className="block mb-1 font-medium">ملاحظات إضافية</label>
                <textarea
                  name="notes"
                  className="w-full p-3 border border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 rounded-lg min-h-[80px]"
                  placeholder="أدخل أي ملاحظات إضافية"
                  value={form.notes}
                  onChange={handleChange}
                  rows={3}
                />
              </div>
              {error && <div className="text-red-600 text-center">{error}</div>}
              {success && (
                <div className="text-green-600 text-center">{success}</div>
              )}
              <div className="text-center">
                <button
                  type="submit"
                  className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-[hsl(173,100%,20%)] transition-colors"
                  disabled={submitting}
                >
                  {submitting ? "جاري الإرسال..." : "تأكيد الحجز"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Vehicles Section */}
        <div
          className="py-12 sm:py-16"
          variants={fadeInUp}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true }}
        >
          <div className="container mx-auto px-4 mb-8">
            <h2 className="text-4xl font-bold text-center mb-2 text-[hsl(173,100%,25%)] relative">
              أسطولنا
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {vehicles.map((vehicle, index) => (
                <div
                  key={index}
                  variants={fadeInUp}
                  className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all duration-300"
                >
                  <img
                    src={vehicle.image}
                    alt={vehicle.type}
                    className="w-full h-85 sm:h-90 object-cover"
                  />
                  <div className="p-4 sm:p-6">
                    <h3 className="text-lg sm:text-xl text-[hsl(173,100%,25%)] font-bold mb-2">
                      {vehicle.type}
                    </h3>
                    <p className="text-sm sm:text-base text-gray-500 mb-3 sm:mb-4">
                      {vehicle.description}
                    </p>
                    <p className="text-[hsl(173,100%,25%)] font-semibold mb-3 sm:mb-4 text-sm sm:text-base">
                      السعة: {vehicle.capacity}
                    </p>
                    <ul className="space-y-1 sm:space-y-2">
                      {vehicle.features.map((feature, idx) => (
                        <li
                          key={idx}
                          className="flex items-center text-gray-500 text-sm sm:text-base"
                        >
                          <i className="fas fa-check text-[hsl(173,100%,25%)] ml-2"></i>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* Services Section */}
        <div
          className="py-12 sm:py-16 bg-gray-50"
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 2.5,
            ease: [0.43, 0.13, 0.23, 0.96],
          }}
        >
          <div className="container mx-auto px-4">
            <h2 className="text-4xl font-bold text-center mb-12 text-[hsl(173,100%,25%)] relative">
              خدماتنا
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
              {services.map((service, index) => (
                <div
                  key={index}
                  variants={fadeInUp}
                  className="bg-white p-4 sm:p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300"
                >
                  <div className="text-[hsl(173,100%,25%)] text-2xl sm:text-3xl mb-3 sm:mb-4">
                    <i className={service.icon}></i>
                  </div>
                  <h3 className="text-lg text-[hsl(173,100%,25%)] sm:text-xl font-bold mb-2">
                    {service.title}
                  </h3>
                  <p className="text-sm sm:text-base text-gray-500">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* Features Section */}
        <div
          className="py-12 sm:py-16 bg-gray-50"
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 2.5,
            ease: [0.43, 0.13, 0.23, 0.96],
          }}
        >
          <div className="container mx-auto px-4 mb-12">
            <h2 className="text-4xl font-bold text-center mb-2 text-[hsl(173,100%,25%)] relative">
              مميزاتنا
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
              <div
                variants={fadeInUp}
                initial="initial"
                whileInView="whileInView"
                viewport={{ once: true }}
                transition={{
                  duration: 1.5,
                  ease: [0.43, 0.13, 0.23, 0.96],
                }}
                className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
              >
                <div className="text-[hsl(173,100%,25%)] text-2xl sm:text-3xl mb-3 sm:mb-4">
                  <i className="fas fa-shield-alt"></i>
                </div>
                <h3 className="text-lg sm:text-xl text-[hsl(173,100%,25%)] font-bold mb-2">
                  سائقين محترفين
                </h3>
                <p className="text-sm sm:text-base text-gray-500">
                  سائقين ذوي خبرة عالية ومعرفة جيدة بالطرق والمواقع المقدسة
                </p>
              </div>
              <div
                variants={fadeInUp}
                initial="initial"
                whileInView="whileInView"
                viewport={{ once: true }}
                transition={{
                  duration: 1.5,
                  ease: [0.43, 0.13, 0.23, 0.96],
                }}
                className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
              >
                <div className="text-[hsl(173,100%,25%)] text-2xl sm:text-3xl mb-3 sm:mb-4">
                  <i className="fas fa-clock"></i>
                </div>
                <h3 className="text-lg sm:text-xl text-[hsl(173,100%,25%)] font-bold mb-2">
                  خدمة 24/7
                </h3>
                <p className="text-sm sm:text-base text-gray-500">
                  خدمة متواصلة على مدار الساعة لضمان راحة وسلامة ضيوفنا
                </p>
              </div>
              <div
                variants={fadeInUp}
                initial="initial"
                whileInView="whileInView"
                viewport={{ once: true }}
                transition={{
                  duration: 1.5,
                  ease: [0.43, 0.13, 0.23, 0.96],
                }}
                className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
              >
                <div className="text-[hsl(173,100%,25%)] text-2xl sm:text-3xl mb-3 sm:mb-4">
                  <i className="fas fa-hand-holding-usd"></i>
                </div>
                <h3 className="text-lg sm:text-xl text-[hsl(173,100%,25%)] font-bold mb-2">
                  أسعار تنافسية
                </h3>
                <p className="text-sm sm:text-base text-gray-500">
                  أسعار مناسبة مع ضمان أفضل جودة للخدمة
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default TransportationLand;
