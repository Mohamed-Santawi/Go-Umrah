// import React, { useEffect, useState } from "react";
// import Header from "../components/Header";

// import { Link } from "react-router-dom";
// import {
//   FaBolt,
//   FaCheckCircle,
//   FaHeadset,
//   FaFileAlt,
//   FaHandHoldingUsd,
//   FaShieldAlt,
//   FaPassport,
//   FaImage,
//   FaPlaneDeparture,
//   FaHotel,
//   FaFileMedical,
//   FaInfoCircle,
// } from "react-icons/fa";
// import ScrollFadeSection, {
//   ScrollFadeItem,
// } from "../components/ScrollFadeSection";
// import Hero from "../components/Hero";
// import { db } from "../firebase/config";
// import { collection, getDocs } from "firebase/firestore";
// import AdminVisaFormFields from "./AdminVisaFormFields"; // If you have a form component, import it or implement the form logic here
// import VisaApplicationForm from "../components/VisaApplicationForm";

// const Visas = () => {
//   const [visaTypes, setVisaTypes] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     const fetchVisas = async () => {
//       setLoading(true);
//       setError("");
//       try {
//         const querySnapshot = await getDocs(collection(db, "visas"));
//         const visasData = querySnapshot.docs.map((doc) => ({
//           id: doc.id,
//           ...doc.data(),
//         }));
//         setVisaTypes(visasData.sort((a, b) => (a.order || 0) - (b.order || 0)));
//       } catch (error) {
//         setError("فشل في تحميل أنواع التأشيرات.");
//         ;
//       }
//       setLoading(false);
//     };
//     fetchVisas();
//   }, []);

//   const features = [
//     {
//       icon: <FaBolt className="text-4xl" />,
//       title: "سرعة الإنجاز",
//       description: "استخراج التأشيرات في أسرع وقت ممكن",
//     },
//     {
//       icon: <FaCheckCircle className="text-4xl" />,
//       title: "ضمان القبول",
//       description: "نضمن لكم قبول طلب التأشيرة أو استرداد الرسوم",
//     },
//     {
//       icon: <FaHeadset className="text-4xl" />,
//       title: "دعم على مدار الساعة",
//       description: "فريق دعم متخصص لمساعدتكم في جميع الاستفسارات",
//     },
//     {
//       icon: <FaFileAlt className="text-4xl" />,
//       title: "متابعة الطلب",
//       description: "إمكانية متابعة حالة طلب التأشيرة بشكل مباشر",
//     },
//     {
//       icon: <FaHandHoldingUsd className="text-4xl" />,
//       title: "أسعار تنافسية",
//       description: "أسعار مناسبة لجميع الميزانيات مع خدمة ممتازة",
//     },
//     {
//       icon: <FaShieldAlt className="text-4xl" />,
//       title: "خصوصية وأمان",
//       description: "نضمن خصوصية وأمان بياناتكم الشخصية",
//     },
//   ];

//   const requirements = [
//     {
//       icon: <FaPassport />,
//       text: "جواز سفر ساري المفعول لمدة لا تقل عن 6 أشهر",
//     },
//     {
//       icon: <FaImage />,
//       text: "صورة شخصية بخلفية بيضاء",
//     },
//     {
//       icon: <FaPlaneDeparture />,
//       text: "تذاكر السفر ذهاباً وإياباً",
//     },
//     {
//       icon: <FaHotel />,
//       text: "حجز الفندق المؤكد",
//     },
//     {
//       icon: <FaFileMedical />,
//       text: "شهادة التطعيم ضد الأمراض المعدية",
//     },
//   ];

//   return (
//     <div className="min-h-screen bg-gray-50">
//       <Header />
//       {/* Hero removed */}
//       {/* Visa Types Section */}
//       <section className="py-16">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <ScrollFadeSection>
//             <div className="text-center mt-12 mb-12">
//               <h2 className="text-4xl font-bold text-[hsl(173,100%,25%)] relative mb-4">
//                 أنواع التأشيرات
//                 <span className="absolute bottom-[-12px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
//               </h2>
//               <p className="text-xl text-gray-500">
//                 نقدم لكم خدمات استخراج مختلف أنواع التأشيرات
//               </p>
//             </div>
//           </ScrollFadeSection>

//           {loading ? (
//             <div className="text-center text-gray-500">جاري التحميل...</div>
//           ) : error ? (
//             <div className="text-center text-red-600">{error}</div>
//           ) : visaTypes.length === 0 ? (
//             <div className="text-center text-gray-500">
//               لا توجد أنواع تأشيرات متاحة حالياً.
//             </div>
//           ) : (
//             <ScrollFadeSection staggerChildren delay={0.2}>
//               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
//                 {visaTypes.map((visa, index) => (
//                   <ScrollFadeItem key={visa.id} delay={index * 0.1}>
//                     <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 h-full">
//                       <img
//                         src={
//                           visa.imageUrl || "https://via.placeholder.com/400x200"
//                         }
//                         alt={visa.title}
//                         className="w-full h-48 object-cover"
//                       />
//                       <div className="p-6">
//                         <h3 className="text-xl font-semibold text-gray-900 mb-3">
//                           {visa.title}
//                         </h3>
//                         <p className="text-gray-600 mb-4">{visa.description}</p>
//                         <div className="flex flex-col gap-3 items-center">
//                           {visa.detailsLink && visa.detailsLink.trim() && (
//                             <Link
//                               to={visa.detailsLink}
//                               target="_blank"
//                               rel="noopener noreferrer"
//                               className="text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,20%)] font-semibold text-center underline block w-full"
//                             >
//                               تفاصيل أكثر
//                             </Link>
//                           )}
//                           {visa.applyLink && visa.applyLink.trim() && (
//                             <Link
//                               to={visa.applyLink}
//                               target="_blank"
//                               rel="noopener noreferrer"
//                               className="cursor-pointer bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 text-center block w-full"
//                             >
//                               تقديم طلب {visa.title}
//                             </Link>
//                           )}
//                         </div>
//                       </div>
//                     </div>
//                   </ScrollFadeItem>
//                 ))}
//               </div>
//             </ScrollFadeSection>
//           )}
//         </div>
//         {/* Remove the old bottom button */}
//       </section>

//       {/* Features Section */}
//       <section className="py-16 bg-white">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <ScrollFadeSection>
//             <div className="text-center mb-12">
//               <h2 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4">
//                 لماذا تختار خدمات تأشيرات جو عمرة؟
//               </h2>
//               <p className="text-xl text-gray-500">
//                 نقدم لكم خدمات متميزة لاستخراج التأشيرات
//               </p>
//             </div>
//           </ScrollFadeSection>

//           <ScrollFadeSection staggerChildren delay={0.3}>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
//               {features.map((feature, index) => (
//                 <ScrollFadeItem key={index} delay={index * 0.1}>
//                   <div className="text-center p-6 bg-gray-50 rounded-lg hover:shadow-lg transition-shadow duration-300 h-full">
//                     <div className="text-[hsl(173,100%,25%)] mb-4 flex justify-center">
//                       {feature.icon}
//                     </div>
//                     <h3 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-2">
//                       {feature.title}
//                     </h3>
//                     <p className="text-gray-500">{feature.description}</p>
//                   </div>
//                 </ScrollFadeItem>
//               ))}
//             </div>
//           </ScrollFadeSection>
//         </div>
//       </section>

//       {/* Requirements Section */}
//       <section className="py-16">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <ScrollFadeSection>
//             <div className="text-center mb-12">
//               <h2 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4">
//                 متطلبات التأشيرة
//               </h2>
//               <p className="text-xl text-gray-500">
//                 المستندات المطلوبة للحصول على التأشيرة
//               </p>
//             </div>
//           </ScrollFadeSection>

//           <ScrollFadeSection delay={0.3}>
//             <div className="max-w-3xl mx-auto">
//               <div className="bg-white rounded-lg shadow-lg p-8">
//                 <ScrollFadeSection delay={0.1}>
//                   <h4 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-6">
//                     المستندات الأساسية المطلوبة:
//                   </h4>
//                 </ScrollFadeSection>

//                 <ScrollFadeSection staggerChildren delay={0.4}>
//                   <ul className="space-y-4">
//                     {requirements.map((req, index) => (
//                       <ScrollFadeItem key={index} delay={index * 0.1}>
//                         <li className="flex items-center text-gray-700">
//                           <span className="text-[hsl(173,100%,25%)] ml-3">
//                             {req.icon}
//                           </span>
//                           {req.text}
//                         </li>
//                       </ScrollFadeItem>
//                     ))}
//                   </ul>
//                 </ScrollFadeSection>

//                 <ScrollFadeSection delay={0.6}>
//                   <div className="mt-6 p-4 bg-blue-50 rounded-lg flex items-start">
//                     <FaInfoCircle className="text-blue-500 mt-1 ml-2" />
//                     <p className="text-blue-700">
//                       قد تختلف المتطلبات حسب نوع التأشيرة وجنسية المتقدم. يرجى
//                       مراجعة صفحة التفاصيل الخاصة بكل نوع من أنواع التأشيرات.
//                     </p>
//                   </div>
//                 </ScrollFadeSection>
//               </div>
//             </div>
//           </ScrollFadeSection>
//         </div>
//       </section>
//     </div>
//   );
// };

// export default Visas;
import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import { Link } from "react-router-dom";
import {
  FaBolt,
  FaCheckCircle,
  FaHeadset,
  FaFileAlt,
  FaHandHoldingUsd,
  FaShieldAlt,
  FaPassport,
  FaImage,
  FaPlaneDeparture,
  FaHotel,
  FaFileMedical,
  FaInfoCircle,
} from "react-icons/fa";
import ScrollFadeSection, {
  ScrollFadeItem,
} from "../components/ScrollFadeSection";
import Hero from "../components/Hero";
import { db } from "../firebase/config";
import { collection, getDocs } from "firebase/firestore";
import AdminVisaFormFields from "./AdminVisaFormFields"; // If you have a form component, import it or implement the form logic here
import VisaApplicationForm from "../components/VisaApplicationForm";

const Visas = () => {
  const [visaTypes, setVisaTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFormModal, setShowFormModal] = useState(false);
  const [selectedVisaTitle, setSelectedVisaTitle] = useState("");

  useEffect(() => {
    const fetchVisas = async () => {
      setLoading(true);
      setError("");
      try {
        const querySnapshot = await getDocs(collection(db, "visas"));
        const visasData = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setVisaTypes(visasData.sort((a, b) => (a.order || 0) - (b.order || 0)));

        visasData.forEach((visa) => {

        });
      } catch (error) {
        setError("فشل في تحميل أنواع التأشيرات.");

      }
      setLoading(false);
    };
    fetchVisas();
  }, []);

  const features = [
    {
      icon: <FaBolt className="text-4xl" />,
      title: "سرعة الإنجاز",
      description: "استخراج التأشيرات في أسرع وقت ممكن",
    },
    {
      icon: <FaCheckCircle className="text-4xl" />,
      title: "ضمان القبول",
      description: "نضمن لكم قبول طلب التأشيرة أو استرداد الرسوم",
    },
    {
      icon: <FaHeadset className="text-4xl" />,
      title: "دعم على مدار الساعة",
      description: "فريق دعم متخصص لمساعدتكم في جميع الاستفسارات",
    },
    {
      icon: <FaFileAlt className="text-4xl" />,
      title: "متابعة الطلب",
      description: "إمكانية متابعة حالة طلب التأشيرة بشكل مباشر",
    },
    {
      icon: <FaHandHoldingUsd className="text-4xl" />,
      title: "أسعار تنافسية",
      description: "أسعار مناسبة لجميع الميزانيات مع خدمة ممتازة",
    },
    {
      icon: <FaShieldAlt className="text-4xl" />,
      title: "خصوصية وأمان",
      description: "نضمن خصوصية وأمان بياناتكم الشخصية",
    },
  ];

  const requirements = [
    {
      icon: <FaPassport />,
      text: "جواز سفر ساري المفعول لمدة لا تقل عن 6 أشهر",
    },
    {
      icon: <FaImage />,
      text: "صورة شخصية بخلفية بيضاء",
    },
    {
      icon: <FaPlaneDeparture />,
      text: "تذاكر السفر ذهاباً وإياباً",
    },
    {
      icon: <FaHotel />,
      text: "حجز الفندق المؤكد",
    },
    {
      icon: <FaFileMedical />,
      text: "شهادة التطعيم ضد الأمراض المعدية",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      {/* Hero removed */}
      {/* Visa Types Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollFadeSection>
            <div className="text-center mt-12 mb-12">
              <h2 className="text-4xl font-bold text-[hsl(173,100%,25%)] relative mb-4">
                أنواع التأشيرات
                <span className="absolute bottom-[-12px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
              </h2>
              <p className="text-xl text-gray-500">
                نقدم لكم خدمات استخراج مختلف أنواع التأشيرات
              </p>
            </div>
          </ScrollFadeSection>

          {loading ? (
            <div className="text-center text-gray-500">جاري التحميل...</div>
          ) : error ? (
            <div className="text-center text-red-600">{error}</div>
          ) : visaTypes.length === 0 ? (
            <div className="text-center text-gray-500">
              لا توجد أنواع تأشيرات متاحة حالياً.
            </div>
          ) : (
            <ScrollFadeSection staggerChildren delay={0.2}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {visaTypes.map((visa, index) => (
                  <ScrollFadeItem key={visa.id} delay={index * 0.1}>
                    <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 h-full">
                      <img
                        src={
                          visa.imageUrl ||
                          `https://via.placeholder.com/${
                            visa.imageWidth || 400
                          }x${visa.imageHeight || 200}`
                        }
                        alt={visa.title}
                        className="w-full object-cover"
                        style={{
                          height: `${visa.imageHeight || 200}px`,
                          maxHeight: `${visa.imageHeight || 200}px`,
                          minHeight: `${visa.imageHeight || 200}px`,
                        }}
                      />
                      <div className="p-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-3">
                          {visa.title}
                        </h3>
                        <p className="text-gray-600 mb-4">{visa.description}</p>

                        {/* Custom Fields */}
                        {visa.customFields &&
                          visa.customFields.length > 0 && (
                            <div className="mb-4 space-y-2">
                              {visa.customFields.map((field, index) => {
                                if (!field.value) return null;
                                return (
                                  <div
                                    key={index}
                                    className="text-sm text-gray-600"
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

                        {/* Card Sections */}
                        {visa.cardSections &&
                          visa.cardSections.length > 0 && (
                            <div className="mb-4 space-y-3">
                              {visa.cardSections.map((section, index) => {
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
                                        <p className="text-gray-600 text-sm line-clamp-2">
                                          {section.content}
                                        </p>
                                      )}
                                    {section.type === "textarea" &&
                                      section.content && (
                                        <p className="text-gray-600 text-sm line-clamp-2">
                                          {section.content}
                                        </p>
                                      )}
                                    {section.type === "list" &&
                                      Array.isArray(section.items) &&
                                      section.items.length > 0 && (
                                        <ul className="text-gray-600 text-sm list-disc list-inside space-y-1">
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

                        <div className="flex flex-col gap-3">
                          {visa.detailsLink && (
                            <Link
                              to={visa.detailsLink}
                              className="text-[hsl(173,100%,25%)] text-center hover:text-[hsl(173,100%,20%)] font-semibold"
                            >
                              المزيد من التفاصيل
                            </Link>
                          )}
                          {visa.applyLink && visa.applyLink.trim() ? (
                            <a
                              href={visa.applyLink.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block cursor-pointer bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 text-center"
                            >
                              تقديم طلب {visa.title}
                            </a>
                          ) : (
                            <button
                              className="inline-block cursor-pointer bg-[hsl(173,100%,25%)] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors duration-300"
                              onClick={() => {
                                setSelectedVisaTitle(visa.title);
                                setShowFormModal(true);
                              }}
                            >
                              تقديم طلب {visa.title}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </ScrollFadeItem>
                ))}
              </div>
            </ScrollFadeSection>
          )}
        </div>
        {/* Remove the old bottom button */}
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollFadeSection>
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4">
                لماذا تختار خدمات تأشيرات جو عمرة؟
              </h2>
              <p className="text-xl text-gray-500">
                نقدم لكم خدمات متميزة لاستخراج التأشيرات
              </p>
            </div>
          </ScrollFadeSection>

          <ScrollFadeSection staggerChildren delay={0.3}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <ScrollFadeItem key={index} delay={index * 0.1}>
                  <div className="text-center p-6 bg-gray-50 rounded-lg hover:shadow-lg transition-shadow duration-300 h-full">
                    <div className="text-[hsl(173,100%,25%)] mb-4 flex justify-center">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-gray-500">{feature.description}</p>
                  </div>
                </ScrollFadeItem>
              ))}
            </div>
          </ScrollFadeSection>
        </div>
      </section>

      {/* Requirements Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollFadeSection>
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-4">
                متطلبات التأشيرة
              </h2>
              <p className="text-xl text-gray-500">
                المستندات المطلوبة للحصول على التأشيرة
              </p>
            </div>
          </ScrollFadeSection>

          <ScrollFadeSection delay={0.3}>
            <div className="max-w-3xl mx-auto">
              <div className="bg-white rounded-lg shadow-lg p-8">
                <ScrollFadeSection delay={0.1}>
                  <h4 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-6">
                    المستندات الأساسية المطلوبة:
                  </h4>
                </ScrollFadeSection>

                <ScrollFadeSection staggerChildren delay={0.4}>
                  <ul className="space-y-4">
                    {requirements.map((req, index) => (
                      <ScrollFadeItem key={index} delay={index * 0.1}>
                        <li className="flex items-center text-gray-700">
                          <span className="text-[hsl(173,100%,25%)] ml-3">
                            {req.icon}
                          </span>
                          {req.text}
                        </li>
                      </ScrollFadeItem>
                    ))}
                  </ul>
                </ScrollFadeSection>

                <ScrollFadeSection delay={0.6}>
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg flex items-start">
                    <FaInfoCircle className="text-blue-500 mt-1 ml-2" />
                    <p className="text-blue-700">
                      قد تختلف المتطلبات حسب نوع التأشيرة وجنسية المتقدم. يرجى
                      مراجعة صفحة التفاصيل الخاصة بكل نوع من أنواع التأشيرات.
                    </p>
                  </div>
                </ScrollFadeSection>
              </div>
            </div>
          </ScrollFadeSection>
        </div>
      </section>

      {/* Modal for Visa Application Form */}
      {showFormModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                طلب {selectedVisaTitle}
              </h2>
              <button
                className="text-gray-500 hover:text-gray-700 text-2xl cursor-pointer"
                onClick={() => setShowFormModal(false)}
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <VisaApplicationForm
                visaTitle={selectedVisaTitle}
                onClose={() => setShowFormModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Visas;
