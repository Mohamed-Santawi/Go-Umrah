import React from "react";
import Header from "../components/Header";

import ScrollFadeSection, { ScrollFadeItem } from "../components/ScrollFadeSection";

const AboutUs = () => {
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
          <div className="relative container mx-auto px-4 py-20 min-h-screen">
            <ScrollFadeSection className="text-center mb-16">
              <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 font-cairo">
                من نحن
              </h1>
              <p className="text-2xl text-[hsl(45,85%,60%)] mb-8 font-cairo">
                منصة جو عمرة - بوابتكم الروحانية نحو الكعبة المشرفة
              </p>
              <p className="text-lg text-white/90 max-w-4xl mx-auto leading-relaxed font-cairo">
                نحن منصة رقمية متطورة تهدف إلى تسهيل وتنظيم رحلات الحج والعمرة للمسلمين من جميع أنحاء العالم.
                نجمع بين التكنولوجيا الحديثة والخبرة العميقة في خدمة ضيوف الرحمن.
              </p>
            </ScrollFadeSection>

            {/* Vision & Mission */}
            <ScrollFadeSection
              className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-20"
              staggerChildren={true}
            >
              <ScrollFadeItem className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl">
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
                  className="h-12 w-12 text-[hsl(173,87%,18%)] mb-4"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
                <h2 className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                  رؤيتنا
                </h2>
                <p className="text-gray-700 leading-relaxed font-cairo">
                  أن نكون المنصة الرائدة عالمياً في تنظيم رحلات الحج والعمرة، ونساهم في تحقيق حلم كل مسلم
                  بأداء هذه الفريضة المقدسة بأفضل الطرق وأيسرها.
                </p>
              </ScrollFadeItem>

              <ScrollFadeItem className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl">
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
                  className="h-12 w-12 text-[hsl(173,87%,18%)] mb-4"
                >
                  <circle cx="12" cy="12" r="10"></circle>
                  <circle cx="12" cy="12" r="6"></circle>
                  <circle cx="12" cy="12" r="2"></circle>
                </svg>
                <h2 className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                  رسالتنا
                </h2>
                <p className="text-gray-700 leading-relaxed font-cairo">
                  نسعى لتقديم خدمات متكاملة وموثوقة تشمل جميع جوانب رحلة الحج والعمرة، من التخطيط والحجز
                  إلى الإرشاد والمتابعة، مع ضمان أعلى معايير الجودة والأمان.
                </p>
              </ScrollFadeItem>
            </ScrollFadeSection>

            {/* Core Values */}
            <ScrollFadeSection className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl mb-20">
              <h2 className="text-4xl font-bold text-[hsl(173,87%,18%)] text-center mb-12 font-cairo">
                قيمنا الأساسية
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                <ScrollFadeItem className="text-center">
                  <div className="bg-[hsl(173,87%,18%)]/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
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
                      className="h-8 w-8 text-[hsl(173,87%,18%)]"
                    >
                      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2 font-cairo">الإخلاص</h3>
                  <p className="text-gray-600 text-sm font-cairo">نعمل بإخلاص وتفانٍ لخدمة ضيوف الرحمن</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="text-center">
                  <div className="bg-[hsl(173,87%,18%)]/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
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
                      className="h-8 w-8 text-[hsl(173,87%,18%)]"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2 font-cairo">الثقة والأمان</h3>
                  <p className="text-gray-600 text-sm font-cairo">نضمن أعلى معايير الأمان والموثوقية في جميع خدماتنا</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="text-center">
                  <div className="bg-[hsl(173,87%,18%)]/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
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
                      className="h-8 w-8 text-[hsl(173,87%,18%)]"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2 font-cairo">التميز في الخدمة</h3>
                  <p className="text-gray-600 text-sm font-cairo">نسعى دائماً لتقديم تجربة استثنائية لعملائنا</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="text-center">
                  <div className="bg-[hsl(173,87%,18%)]/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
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
                      className="h-8 w-8 text-[hsl(173,87%,18%)]"
                    >
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="2" x2="22" y1="12" y2="12"></line>
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2 font-cairo">الشمولية</h3>
                  <p className="text-gray-600 text-sm font-cairo">نخدم المسلمين من جميع أنحاء العالم بلا استثناء</p>
                </ScrollFadeItem>
              </div>
            </ScrollFadeSection>

            {/* Services */}
            <ScrollFadeSection className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl mb-20">
              <h2 className="text-4xl font-bold text-[hsl(173,87%,18%)] text-center mb-4 font-cairo">
                خدماتنا الشاملة
              </h2>
              <p className="text-gray-600 text-center mb-12 font-cairo">
                نقدم مجموعة متكاملة من الخدمات لضمان رحلة مباركة ومريحة
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <ScrollFadeItem className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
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
                    className="h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 font-cairo">باقات العمرة والحج</h3>
                  <p className="text-gray-600 text-sm font-cairo">باقات متنوعة تناسب جميع الميزانيات والاحتياجات</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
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
                    className="h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 font-cairo">حجز الطيران والفنادق</h3>
                  <p className="text-gray-600 text-sm font-cairo">أفضل الأسعار والخيارات للطيران والإقامة</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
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
                    className="h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                  >
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 font-cairo">النقل والمواصلات</h3>
                  <p className="text-gray-600 text-sm font-cairo">خدمات نقل آمنة ومريحة بين المشاعر المقدسة</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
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
                    className="h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="6"></circle>
                    <circle cx="12" cy="12" r="2"></circle>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 font-cairo">التأشيرات والوثائق</h3>
                  <p className="text-gray-600 text-sm font-cairo">مساعدة كاملة في إجراءات التأشيرات والوثائق المطلوبة</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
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
                    className="h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                  >
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 font-cairo">الإرشاد الديني</h3>
                  <p className="text-gray-600 text-sm font-cairo">مرشدون متخصصون لمساعدتكم في أداء المناسك</p>
                </ScrollFadeItem>

                <ScrollFadeItem className="bg-gray-50 p-6 rounded-xl hover:shadow-lg transition-shadow">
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
                    className="h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                  >
                    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path>
                    <path d="M9 18h6"></path>
                    <path d="M10 22h4"></path>
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 font-cairo">الدعم على مدار الساعة</h3>
                  <p className="text-gray-600 text-sm font-cairo">فريق دعم متاح 24/7 لمساعدتكم في أي وقت</p>
                </ScrollFadeItem>
              </div>
            </ScrollFadeSection>

            {/* Technology & Achievements */}
            <ScrollFadeSection className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-20">
              <ScrollFadeItem className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl">
                <h2 className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-6 font-cairo">
                  التكنولوجيا المتقدمة
                </h2>
                <p className="text-gray-700 mb-6 font-cairo">
                  نستخدم أحدث التقنيات لضمان تجربة سلسة وآمنة:
                </p>
                <ul className="space-y-3">
                  <li className="flex items-center text-gray-700 font-cairo">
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
                      className="h-5 w-5 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    منصة حجز إلكترونية متطورة
                  </li>
                  <li className="flex items-center text-gray-700 font-cairo">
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
                      className="h-5 w-5 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    تطبيق جوال سهل الاستخدام
                  </li>
                  <li className="flex items-center text-gray-700 font-cairo">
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
                      className="h-5 w-5 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    نظام دفع آمن ومتعدد الخيارات
                  </li>
                  <li className="flex items-center text-gray-700 font-cairo">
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
                      className="h-5 w-5 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    تتبع الرحلات والحجوزات في الوقت الفعلي
                  </li>
                  <li className="flex items-center text-gray-700 font-cairo">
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
                      className="h-5 w-5 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    دعم متعدد اللغات
                  </li>
                  <li className="flex items-center text-gray-700 font-cairo">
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
                      className="h-5 w-5 text-green-500 mr-3 rtl:ml-3 rtl:mr-0 flex-shrink-0"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    ذكاء اصطناعي لتحسين التوصيات
                  </li>
                </ul>
              </ScrollFadeItem>

              <ScrollFadeItem className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl">
                <h2 className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-8 text-center font-cairo">
                  إنجازاتنا بالأرقام
                </h2>
                <div className="grid grid-cols-2 gap-6">
                  <ScrollFadeItem className="text-center">
                    <div className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">500,000+</div>
                    <div className="text-gray-600 text-sm font-cairo">حاج ومعتمر سعيد</div>
                  </ScrollFadeItem>
                  <ScrollFadeItem className="text-center">
                    <div className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">50+</div>
                    <div className="text-gray-600 text-sm font-cairo">دولة نخدمها</div>
                  </ScrollFadeItem>
                  <ScrollFadeItem className="text-center">
                    <div className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">1000+</div>
                    <div className="text-gray-600 text-sm font-cairo">شريك موثوق</div>
                  </ScrollFadeItem>
                  <ScrollFadeItem className="text-center">
                    <div className="text-3xl font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">99.8%</div>
                    <div className="text-gray-600 text-sm font-cairo">معدل رضا العملاء</div>
                  </ScrollFadeItem>
                </div>
              </ScrollFadeItem>
            </ScrollFadeSection>

            {/* Team Section */}
            <ScrollFadeSection className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl mb-20">
              <h2 className="text-3xl font-bold text-[hsl(173,87%,18%)] text-center mb-6 font-cairo">
                فريقنا المتخصص
              </h2>
              <p className="text-gray-700 text-center leading-relaxed font-cairo">
                يضم فريقنا خبراء في السياحة الدينية، التكنولوجيا، وخدمة العملاء، جميعهم ملتزمون بتقديم أفضل خدمة ممكنة لضيوف الرحمن.
              </p>
            </ScrollFadeSection>

            {/* Contact CTA */}
            <ScrollFadeSection className="bg-[hsl(173,87%,18%)]/90 backdrop-blur-sm p-8 rounded-2xl shadow-2xl text-center">
              <h2 className="text-3xl font-bold text-white mb-6 font-cairo">
                تواصل معنا
              </h2>
              <p className="text-white/90 text-lg leading-relaxed font-cairo">
                نحن هنا لخدمتكم ومساعدتكم في تحقيق حلم الحج والعمرة. تواصلوا معنا في أي وقت.
              </p>
            </ScrollFadeSection>
          </div>
        </div>
      </main>

    </div>
  );
};

export default AboutUs;

