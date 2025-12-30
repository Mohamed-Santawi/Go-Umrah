import React from "react";
import Header from "../components/Header";

import ScrollFadeSection, { ScrollFadeItem } from "../components/ScrollFadeSection";

const TermsAndConditions = () => {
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
                    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-[hsl(173,87%,18%)] text-center font-cairo">
                  الشروط والأحكام
                </h1>
              </div>

              <p className="text-lg text-[hsl(173,87%,18%)] leading-relaxed mb-6 text-center max-w-3xl mx-auto font-cairo">
                يرجى قراءة هذه الشروط والأحكام بعناية قبل استخدام خدمات منصة "جو عمرة".
              </p>

              <ScrollFadeSection>
                <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-200/50">
                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      1. القبول بالشروط
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        باستخدامك لمنصة "جو عمرة" فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق عليها يرجى عدم استخدام المنصة.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      2. حقوق الملكية الفكرية
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        جميع المحتويات على هذه المنصة بما في ذلك النصوص والشعارات والتصاميم هي ملك لـ "جو عمرة" ومحمية بموجب قوانين الملكية الفكرية.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      3. الحجوزات والمدفوعات
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        جميع الحجوزات تخضع لمدى التوفر. الأسعار قابلة للتغيير وقد تتطلب دفعا كاملا لتأكيد الحجز. طرق الدفع المتاحة سيتم تحديدها أثناء عملية الحجز.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      4. مسؤوليات المستخدم
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        أنت مسؤول عن دقة وصحة جميع المعلومات التي تقدمها وعن امتلاكك لجواز سفر ساري المفعول والتأشيرات اللازمة لرحلتك.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      5. تحديد المسؤولية
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        تسعى "جو عمرة" لتقديم معلومات دقيقة لكنها لا تتحمل المسؤولية عن أي أخطاء أو سهو من قبل مزودي الخدمات (شركات الطيران الفنادق إلخ). مسؤوليتنا تقتصر على ما هو منصوص عليه قانونا.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      6. القانون الحاكم
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        تخضع هذه الشروط وتفسر وفقا لقوانين المملكة العربية السعودية. أي نزاعات تخضع للاختصاص القضائي الحصري لمحاكم المملكة.
                      </p>
                    </div>
                  </ScrollFadeItem>
                </div>
              </ScrollFadeSection>
            </ScrollFadeSection>
          </div>
        </div>
      </main>

    </div>
  );
};

export default TermsAndConditions;

