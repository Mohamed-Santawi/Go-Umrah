import React, { useState } from "react";
import Header from "../components/Header";

import ScrollFadeSection, { ScrollFadeItem } from "../components/ScrollFadeSection";

const Faq = () => {
  const [openItems, setOpenItems] = useState([2]); // Third item (index 2) is open by default

  const toggleItem = (index) => {
    setOpenItems(prev => 
      prev.includes(index) 
        ? prev.filter(item => item !== index)
        : [...prev, index]
    );
  };

  const faqData = [
    {
      question: "ما هي منصة \"جو عمرة\"؟",
      answer: "منصة \"جو عمرة\" هي منصة رقمية متطورة تهدف إلى تسهيل وتنظيم رحلات الحج والعمرة للمسلمين من جميع أنحاء العالم. نجمع بين التكنولوجيا الحديثة والخبرة العميقة في خدمة ضيوف الرحمن."
    },
    {
      question: "هل بياناتي الشخصية ومعلومات الدفع آمنة؟",
      answer: "نعم، نحن نضمن أعلى معايير الأمان والموثوقية. جميع بياناتك الشخصية ومعلومات الدفع محمية بتقنيات التشفير المتقدمة ونلتزم بأعلى معايير الأمان الرقمي."
    },
    {
      question: "كيف يمكنني حجز باقة عمرة أو حج؟",
      answer: "الأمر بسيط جداً. تصفح الباقات المتاحة، اختر ما يناسبك، ثم اتبع خطوات الحجز السهلة لإتمام طلبك. فريق دعمنا جاهز لمساعدتك في أي وقت."
    },
    {
      question: "هل يمكنني تخصيص باقة لتناسب احتياجاتي؟",
      answer: "بالطبع! نحن نقدم باقات مرنة قابلة للتخصيص. يمكنك تعديل الخدمات، الفنادق، ووسائل النقل لتناسب ميزانيتك واحتياجاتك الخاصة."
    },
    {
      question: "هل تقدمون خدمات استخراج التأشيرات؟",
      answer: "نعم، نقدم خدمة شاملة لاستخراج التأشيرات. فريقنا المتخصص يساعدك في جميع الإجراءات المطلوبة ويضمن الحصول على التأشيرة في الوقت المناسب."
    },
    {
      question: "ماذا أفعل إذا واجهت مشكلة أثناء رحلتي؟",
      answer: "فريق الدعم لدينا متاح على مدار الساعة لمساعدتك. يمكنك التواصل معنا عبر الهاتف، الواتساب، أو البريد الإلكتروني وسنقوم بحل أي مشكلة تواجهها فوراً."
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="pt-20 bg-gray-50/50">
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
                  الأسئلة الشائعة
                </h1>
              </div>
              
              <p className="text-lg text-gray-700 leading-relaxed mb-6 text-center max-w-3xl mx-auto font-cairo">
                تجد هنا إجابات للأسئلة الأكثر شيوعاً حول خدماتنا ومنصتنا.
              </p>

              <ScrollFadeSection className="max-w-4xl mx-auto">
                <div className="space-y-4">
                  {faqData.map((item, index) => (
                    <ScrollFadeItem key={index} className="w-full bg-white p-4 sm:p-8 rounded-xl shadow-lg border border-gray-200/50">
                      <div className="border-b">
                        <h3 className="flex">
                          <button
                            type="button"
                            onClick={() => toggleItem(index)}
                            className="flex flex-1 items-center justify-between py-4 hover:underline text-lg text-right font-semibold hover:text-[hsl(173,87%,18%)] transition-colors font-cairo"
                          >
                            {item.question}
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
                              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                                openItems.includes(index) ? 'rotate-180' : ''
                              }`}
                            >
                              <path d="m6 9 6 6 6-6"></path>
                            </svg>
                          </button>
                        </h3>
                        <div 
                          className={`overflow-hidden text-sm transition-all duration-300 ${
                            openItems.includes(index) 
                              ? 'max-h-96 opacity-100' 
                              : 'max-h-0 opacity-0'
                          }`}
                        >
                          <div className="pb-4 text-gray-600 leading-relaxed pt-2 font-cairo">
                            {item.answer}
                          </div>
                        </div>
                      </div>
                    </ScrollFadeItem>
                  ))}
                </div>

                <ScrollFadeItem className="mt-12 text-center bg-[hsl(173,87%,18%)]/5 p-6 rounded-lg border border-dashed">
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
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                    <path d="M12 17h.01"></path>
                  </svg>
                  <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-2 font-cairo">
                    لا تزال لديك أسئلة؟
                  </h3>
                  <p className="text-gray-700 font-cairo">
                    لا تتردد في التواصل مع فريق الدعم لدينا. نحن هنا لمساعدتك على مدار الساعة.
                  </p>
                </ScrollFadeItem>
              </ScrollFadeSection>
            </ScrollFadeSection>
          </div>
        </div>
      </main>

      
    </div>
  );
};

export default Faq;

