import React, { useState } from "react";
import Header from "../components/Header";

import ScrollFadeSection, { ScrollFadeItem } from "../components/ScrollFadeSection";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";

const Complains = () => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    bookingRef: '',
    complaintType: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('');

    try {
      // Add complaint to Firebase
      const complaintData = {
        ...formData,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, "complaints"), complaintData);

      setSubmitStatus('success');
      // Reset form
      setFormData({
        name: '',
        phone: '',
        email: '',
        bookingRef: '',
        complaintType: '',
        subject: '',
        message: ''
      });
    } catch (error) {

      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="pt-10 bg-gray-50/50">
        <div className="relative">
          {/* Hero Background */}
          <div className="absolute inset-0">
            <img
              alt="منظر جوي للكعبة المشرفة والمسجد الحرام"
              className="w-full h-full object-cover"
              src="https://images.unsplash.com/photo-1618672445860-e98bc47fb30e"
            />
            <div className="absolute inset-0 bg-black/60"></div>
          </div>

          {/* Hero Content */}
          <div className="relative container mx-auto px-4 py-12 min-h-[calc(100vh-4rem)] text-right">
            <ScrollFadeSection className="bg-white/90 backdrop-blur-sm shadow-2xl rounded-2xl p-6 md:p-10 border border-white/20">
              <div className="mb-6 flex flex-col items-center justify-center">
                <div className="p-3 bg-[hsl(173,87%,18%)]/10 rounded-full mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-10 w-10 text-[hsl(173,87%,18%)]"
                  >
                    <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"></path>
                  </svg>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-[hsl(173,87%,18%)] text-center font-cairo">
                  الشكاوى والاقتراحات
                </h1>
              </div>

              <p className="text-lg text-[hsl(173,87%,18%)] leading-relaxed mb-6 text-center max-w-3xl mx-auto font-cairo">
                نرحب بملاحظاتكم التي تساعدنا على تحسين خدماتنا. صوتك مسموع ومقدر لدينا.
              </p>

              {/* Status Messages */}
              {submitStatus === 'success' && (
                <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg text-center font-cairo">
                  تم إرسال طلبك بنجاح! سنتواصل معك قريبا.
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg text-center font-cairo">
                  حدث خطأ في إرسال طلبك. يرجى المحاولة مرة أخرى.
                </div>
              )}

              <ScrollFadeSection>
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 max-w-6xl mx-auto">
                  <div className="lg:col-span-3 bg-white p-8 rounded-2xl shadow-lg border border-gray-200/60">
                    <h2 className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-6 text-center font-cairo">
                      نموذج تقديم شكوى أو اقتراح
                    </h2>

                    <form className="space-y-6" onSubmit={handleSubmit}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="name">
                            الاسم الكامل
                          </label>
                          <input
                            type="text"
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                        <div>
                          <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="phone">
                            رقم الجوال
                          </label>
                          <input
                            type="tel"
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="email">
                          البريد الإلكتروني
                        </label>
                        <input
                          type="email"
                          className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                          id="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="bookingRef">
                            الرقم المرجعي للحجز (اختياري)
                          </label>
                          <input
                            type="text"
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                            id="bookingRef"
                            name="bookingRef"
                            value={formData.bookingRef}
                            onChange={handleInputChange}
                          />
                        </div>
                        <div>
                          <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="complaintType">
                            نوع الطلب
                          </label>
                          <select
                            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                            id="complaintType"
                            name="complaintType"
                            value={formData.complaintType}
                            onChange={handleInputChange}
                            required
                          >
                            <option value="">اختر نوع الطلب</option>
                            <option value="شكوى">شكوى</option>
                            <option value="اقتراح">اقتراح</option>
                            <option value="استفسار">استفسار</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="subject">
                          الموضوع
                        </label>
                        <input
                          type="text"
                          className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleInputChange}
                          required
                        />
                      </div>

                      <div>
                        <label className="text-sm leading-none font-semibold font-cairo text-[hsl(173,87%,18%)]" htmlFor="message">
                          تفاصيل الرسالة
                        </label>
                        <textarea
                          className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 mt-2 font-cairo"
                          id="message"
                          name="message"
                          value={formData.message}
                          onChange={handleInputChange}
                          rows="5"
                          required
                        ></textarea>
                      </div>

                      <button
                        className="inline-flex cursor-pointer items-center justify-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,87%,18%)] focus-visible:ring-offset-2 bg-[hsl(173,87%,18%)] text-white hover:bg-[hsl(173,87%,25%)] h-11 rounded-md px-8 w-full font-cairo disabled:opacity-50 disabled:cursor-not-allowed"
                        type="submit"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            جاري الإرسال...
                          </>
                        ) : (
                          <>
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="24"
                              height="24"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="ml-2 rtl:ml-2 h-4 w-4"
                            >
                              <path d="m22 2-7 20-4-9-9-4Z"></path>
                              <path d="M22 2 11 13"></path>
                            </svg>
                            إرسال
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-2 bg-[hsl(173,87%,18%)]/5 p-8 rounded-2xl border border-[hsl(173,87%,18%)]/20">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-6 text-center font-cairo">
                      ماذا يحدث بعد الإرسال
                    </h2>
                    <p className="text-[hsl(173,87%,18%)] mb-6 text-center font-cairo">
                      نتعامل مع جميع الملاحظات بجدية تامة وفقا للخطوات التالية:
                    </p>
                    <ul className="space-y-4">
                      <li className="flex items-start p-4 bg-white rounded-lg shadow-sm">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0 mt-1"
                        >
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                          <polyline points="22 4 12 14.01 9 11.01"></polyline>
                        </svg>
                        <span className="text-[hsl(173,87%,18%)] mr-2 font-cairo">استلام الطلب وإرسال تأكيد فوري.</span>
                      </li>
                      <li className="flex items-start p-4 bg-white rounded-lg shadow-sm">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0 mt-1"
                        >
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                          <polyline points="22 4 12 14.01 9 11.01"></polyline>
                        </svg>
                        <span className="text-[hsl(173,87%,18%)] mr-2 font-cairo">دراسة الطلب من قبل الفريق المختص.</span>
                      </li>
                      <li className="flex items-start p-4 bg-white rounded-lg shadow-sm">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0 mt-1"
                        >
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                          <polyline points="22 4 12 14.01 9 11.01"></polyline>
                        </svg>
                        <span className="text-[hsl(173,87%,18%)] mr-2 font-cairo">التواصل معكم خلال 48 ساعة عمل.</span>
                      </li>
                      <li className="flex items-start p-4 bg-white rounded-lg shadow-sm">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0 mt-1"
                        >
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                          <polyline points="22 4 12 14.01 9 11.01"></polyline>
                        </svg>
                        <span className="text-[hsl(173,87%,18%)] mr-2 font-cairo">العمل على إيجاد حل ومتابعة رضاكم.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </ScrollFadeSection>
            </ScrollFadeSection>
          </div>
        </div>
      </main>

    </div>
  );
};

export default Complains;

