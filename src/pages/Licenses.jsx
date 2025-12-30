import React from "react";
import Header from "../components/Header";

import ScrollFadeSection, {
  ScrollFadeItem,
} from "../components/ScrollFadeSection";

const Licenses = () => {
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
          <div className="relative container mx-auto px-4 py-10 min-h-screen">
            <ScrollFadeSection className="bg-white/90 backdrop-blur-sm shadow-2xl rounded-2xl p-6 md:p-10 border border-white/20">
              <div className="mb-8 flex flex-col items-center justify-center">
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
                    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-[hsl(173,87%,18%)] text-center font-cairo">
                  التراخيص الرسمية
                </h1>
              </div>

              <p className="text-lg text-[hsl(173,87%,18%)] leading-relaxed mb-8 text-center max-w-3xl mx-auto font-cairo">
                تعمل بشفافية كاملة وتحت مظلة التراخيص الرسمية لضمان حقوق عملائنا
                وتقديم خدمات موثوقة وآمنة.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {/* Card 1: شهادة توثيق تجارة إلكترونية */}
                <ScrollFadeItem className="bg-[hsl(173,87%,18%)]/5 p-6 rounded-xl shadow-sm border border-[hsl(173,87%,18%)]/10">
                  <div className="flex flex-col items-center text-center">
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
                        className="h-8 w-8 text-[hsl(173,87%,18%)]"
                      >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
                        <path d="m9 12 2 2 4-4"></path>
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                      شهادة توثيق تجارة إلكترونية
                    </h3>
                    <p className="text-sm text-gray-600 mb-4 font-cairo">
                      المركز السعودي للأعمال
                    </p>
                    <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg px-4 py-2">
                      <span className="text-xl font-bold text-gray-800">
                      0000166799
                      </span>
                    </div>
                  </div>
                </ScrollFadeItem>

                {/* Card 2: ترخيص خدمات السفر والسياحة */}
                <ScrollFadeItem className="bg-[hsl(173,87%,18%)]/5 p-6 rounded-xl shadow-sm border border-[hsl(173,87%,18%)]/10">
                  <div className="flex flex-col items-center text-center">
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
                        className="h-8 w-8 text-[hsl(173,87%,18%)]"
                      >
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                        <polyline points="9,22 9,12 15,12 15,22"></polyline>
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                      ترخيص خدمات السفر والسياحة
                    </h3>
                    <p className="text-sm text-gray-600 mb-4 font-cairo">
                      وزارة السياحة السعودية
                    </p>
                    <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg px-4 py-2">
                      <span className="text-xl font-bold text-gray-800">
                        73104943
                      </span>
                    </div>
                  </div>
                </ScrollFadeItem>

                {/* Card 3: سجل تجاري */}
                <ScrollFadeItem className="bg-[hsl(173,87%,18%)]/5 p-6 rounded-xl shadow-sm border border-[hsl(173,87%,18%)]/10">
                  <div className="flex flex-col items-center text-center">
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
                        className="h-8 w-8 text-[hsl(173,87%,18%)]"
                      >
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                        <polyline points="9,22 9,12 15,12 15,22"></polyline>
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                      سجل تجاري
                    </h3>
                    <p className="text-sm text-gray-600 mb-4 font-cairo">
                      وزارة التجارة السعودية
                    </p>
                    <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg px-4 py-2">
                      <span className="text-xl font-bold text-gray-800">
                        4650260256
                      </span>
                    </div>
                  </div>
                </ScrollFadeItem>

                {/* Card 4: الرقم الضريبي (VAT) */}
                <ScrollFadeItem className="bg-[hsl(173,87%,18%)]/5 p-6 rounded-xl shadow-sm border border-[hsl(173,87%,18%)]/10">
                  <div className="flex flex-col items-center text-center">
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
                        className="h-8 w-8 text-[hsl(173,87%,18%)]"
                      >
                        <line x1="12" y1="1" x2="12" y2="23"></line>
                        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                      الرقم الضريبي (VAT)
                    </h3>
                    <p className="text-sm text-gray-600 mb-4 font-cairo">
                      هيئة الزكاة والضريبة والجمارك
                    </p>
                    <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg px-4 py-2">
                      <span className="text-xl font-bold text-gray-800">
                        311722780600003
                      </span>
                    </div>
                  </div>
                </ScrollFadeItem>

                {/* Card 5: شهادة معروف الإلكترونية */}
                <ScrollFadeItem className="bg-[hsl(173,87%,18%)]/5 p-6 rounded-xl shadow-sm border border-[hsl(173,87%,18%)]/10">
                  <div className="flex flex-col items-center text-center">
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
                        className="h-8 w-8 text-[hsl(173,87%,18%)]"
                      >
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                      شهادة معروف الإلكترونية
                    </h3>
                    <p className="text-sm text-gray-600 mb-4 font-cairo">
                      وزارة الموارد البشرية والتنمية الاجتماعية
                    </p>
                    <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg px-4 py-2">
                      <span className="text-xl font-bold text-gray-800">
                        343974
                      </span>
                    </div>
                  </div>
                </ScrollFadeItem>

                {/* Card 6: ترخيص إعلامي */}
                <ScrollFadeItem className="bg-[hsl(173,87%,18%)]/5 p-6 rounded-xl shadow-sm border border-[hsl(173,87%,18%)]/10">
                  <div className="flex flex-col items-center text-center">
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
                        className="h-8 w-8 text-[hsl(173,87%,18%)]"
                      >
                        <rect
                          x="2"
                          y="3"
                          width="20"
                          height="14"
                          rx="2"
                          ry="2"
                        ></rect>
                        <line x1="8" y1="21" x2="16" y2="21"></line>
                        <line x1="12" y1="17" x2="12" y2="21"></line>
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                      ترخيص إعلامي
                    </h3>
                    <p className="text-sm text-gray-600 mb-4 font-cairo">
                      الهيئة العامة للإعلام المرئي والمسموع
                    </p>
                    <div className="bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg px-4 py-2">
                      <span className="text-xl font-bold text-gray-800">
                        150283
                      </span>
                    </div>
                  </div>
                </ScrollFadeItem>
              </div>

              <ScrollFadeItem className="mt-8 text-center bg-[hsl(173,87%,18%)]/5 p-6 rounded-lg border border-dashed">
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
                  className="mx-auto h-10 w-10 text-[hsl(173,87%,18%)] mb-4"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
                  <path d="m9 12 2 2 4-4"></path>
                </svg>
                <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                  موثوقية وضمان
                </h3>
                <p className="text-[hsl(173,87%,18%)] font-cairo">
                  جميع تراخيصنا ووثائقنا الرسمية متاحة للتحقق من صحتها عبر
                  الجهات الحكومية المختصة.
                </p>
              </ScrollFadeItem>
            </ScrollFadeSection>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Licenses;
