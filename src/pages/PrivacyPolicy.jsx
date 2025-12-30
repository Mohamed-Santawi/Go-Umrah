import React from "react";
import Header from "../components/Header";

import ScrollFadeSection, { ScrollFadeItem } from "../components/ScrollFadeSection";

const PrivacyPolicy = () => {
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
                  سياسة الخصوصية
                </h1>
              </div>

              <p className="text-lg text-[hsl(173,87%,18%)] leading-relaxed mb-6 text-center max-w-3xl mx-auto font-cairo">
                خصوصيتك تهمنا. تلتزم "جو عمرة" بحماية واحترام خصوصيتك فيما يتعلق بأي معلومات قد نجمعها منك عبر منصتنا.
              </p>

              <ScrollFadeSection>
                <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-200/50">
                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      1. المعلومات التي نجمعها
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        نحن نجمع المعلومات الضرورية فقط لتقديم خدماتنا لك. يتم جمعها بوسائل عادلة وقانونية وبموافقتك الكاملة. تشمل هذه المعلومات: الاسم البريد الإلكتروني رقم الهاتف تفاصيل جواز السفر الجنسية ومعلومات الدفع الآمنة.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      2. كيف نستخدم معلوماتك
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        نستخدم معلوماتك لغرض: معالجة حجوزات العمرة والحج والطيران والفنادق تقديم خدمات التأشيرات التواصل معك بخصوص حجوزاتك واستفساراتك تحسين خدماتنا والامتثال للمتطلبات القانونية.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      3. أمن البيانات
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        نحن ملتزمون بحماية أمن معلوماتك. نستخدم أحدث تقنيات التشفير والإجراءات الأمنية لحماية بياناتك من أي وصول أو استخدام غير مصرح به.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      4. ملفات تعريف الارتباط (الكوكيز)
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        نستخدم ملفات تعريف الارتباط لتحسين تجربتك وتخصيص المحتوى. يمكنك التحكم في هذه الملفات من خلال إعدادات متصفحك مع العلم أن تعطيلها قد يؤثر على بعض وظائف المنصة.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      5. مشاركة البيانات مع أطراف ثالثة
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        لا نبيع أو نتاجر بمعلوماتك الشخصية. قد نشاركها فقط مع شركائنا الموثوقين (مثل شركات الطيران والفنادق) لإتمام حجوزاتك مع التزامهم الكامل بالحفاظ على سريتها.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      6. حقوقك
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        لديك الحق الكامل في الوصول إلى معلوماتك الشخصية تصحيحها أو طلب حذفها. لممارسة هذه الحقوق يرجى التواصل معنا عبر قنوات الدعم المتاحة.
                      </p>
                    </div>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      7. التغييرات على هذه السياسة
                    </h2>
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo">
                      <p>
                        قد نقوم بتحديث سياسة الخصوصية من وقت لآخر. سنقوم بإعلامك بأي تغييرات عن طريق نشر السياسة الجديدة على هذه الصفحة.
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

export default PrivacyPolicy;

