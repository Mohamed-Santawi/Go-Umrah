import React from "react";
import Header from "../components/Header";

import ScrollFadeSection, {
  ScrollFadeItem,
} from "../components/ScrollFadeSection";

const Cancellation = () => {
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
                  سياسة الاستبدال والاسترجاع – منصة جو عمرة
                </h1>
              </div>

              <p className="text-lg text-[hsl(173,87%,18%)] leading-relaxed mb-6 text-center max-w-3xl mx-auto font-cairo">
                تحرص منصة جو عمرة على تقديم خدماتها بأعلى معايير الجودة لضمان
                راحة ورضا ضيوف الرحمن. في حال رغبتك في تعديل أو إلغاء أي خدمة أو
                منتج قمت بحجزه عبر منصتنا، فإننا نوفر لك سياسة استبدال واسترجاع
                واضحة وفقًا للشروط التالية:
              </p>

              <ScrollFadeSection>
                <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-200/50">
                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      أولًا: سياسة الإلغاء والاسترجاع
                    </h2>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      1. إلغاء رحلات العمرة:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          قبل بدء إجراءات الحجز: يمكن للمستخدم إلغاء رحلة العمرة
                          واسترداد كامل المبلغ في حال عدم البدء في إجراءات حجز
                          الخدمات المرتبطة بالرحلة (مثل التأشيرة، المواصلات،
                          الفنادق، أو المزارات).
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          بعد بدء إجراءات الحجز: في حال تم البدء في إجراءات حجز
                          الخدمات، فإن الاسترداد سيكون جزئيًا وفقًا للحجوزات
                          التي تم تأكيدها والرسوم التي لا يمكن استرجاعها من
                          مقدمي الخدمات.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          بعد تأكيد جميع الحجوزات: إذا تم تأكيد جميع الخدمات،
                          فقد لا يكون الاسترداد ممكنًا، ويخضع ذلك لسياسات مقدمي
                          الخدمات مثل شركات الطيران، الفنادق، والمواصلات.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          الإلغاء بسبب ظروف طارئة: في الحالات الطارئة مثل الظروف
                          الصحية أو القهرية، يمكن تقديم طلب استثناء وسيتم النظر
                          فيه وفقًا للمستندات الداعمة وسياسات الاسترداد لكل
                          خدمة.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      2. إلغاء خدمات المواصلات:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن إلغاء حجز المواصلات قبل 24 ساعة من موعد الخدمة
                          لاسترداد كامل المبلغ.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          في حال عدم الحضور في الوقت المحدد، لن يكون هناك
                          استرداد.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      3. إلغاء حجوزات الفنادق:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          تخضع عمليات الإلغاء لشروط الفندق المحجوز، وقد تختلف
                          سياسة الاسترجاع من فندق لآخر.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          في حالة التأكيد النهائي للحجز، لن يكون الاسترداد
                          متاحًا، وسيتم تطبيق سياسة عدم الاسترجاع وفقًا لشروط
                          الفندق.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      4. إلغاء التأشيرات:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          لا يمكن استرداد رسوم التأشيرة بعد إصدارها، حيث تخضع
                          للوائح الجهات المختصة.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          في حال رفض طلب التأشيرة من قبل الجهات الرسمية، قد يتم
                          تطبيق سياسة استرداد جزئية وفقًا للشروط المحددة.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          إذا تم البدء في إجراءات التأشيرة ولم تكتمل بسبب خطأ من
                          العميل، فقد لا يكون الاسترداد ممكنًا.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          تأشيرات العروض الخاصة والتأشيرات غير القابلة للاسترداد
                          لا يمكن إلغاؤها أو استرجاع قيمتها.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      5. إلغاء المزارات والجولات السياحية:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن إلغاء حجوزات المزارات قبل 48 ساعة للحصول على
                          استرداد كامل.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>في حالة عدم الحضور، لن يتم استرداد أي مبلغ.</span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      6. إلغاء واسترجاع مشتريات متجر جو عمرة:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن إلغاء الطلب قبل تجهيزه وشحنه مع استرداد كامل
                          المبلغ.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن استرجاع المنتجات خلال 7 أيام من تاريخ الاستلام،
                          بشرط أن يكون المنتج غير مستخدم وفي عبوته الأصلية، مع
                          الفاتورة الأصلية.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          المنتجات الشخصية أو المخصصة لا يمكن استرجاعها، ويستثنى
                          من ذلك المنتجات المعيبة أو التي تحتوي على خطأ في
                          الطلب.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يتم رد المبلغ عبر نفس وسيلة الدفع خلال 5 إلى 10 أيام
                          عمل.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      ثانيًا: سياسة التعديل والاستبدال
                    </h2>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      1. تعديل رحلات العمرة:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن التعديل فقط في حالة عدم البدء في حجز خدمات
                          الرحلة، وذلك وفقًا لتوفر الرحلات الجديدة.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      2. تعديل خدمات المواصلات:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن تعديل موعد المواصلات قبل 24 ساعة من موعد الرحلة،
                          حسب التوفر.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      3. تعديل حجوزات الفنادق:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يخضع تعديل الحجوزات لشروط الفندق، وقد يتم تطبيق رسوم
                          إضافية أو فرق في السعر حسب توفر الغرف الجديدة.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h3 className="text-xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      4. تعديل المزارات والجولات السياحية:
                    </h3>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن تعديل موعد الجولة قبل 24 ساعة دون رسوم إضافية،
                          وفقًا لتوفر الخدمة.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      ثالثًا: كيفية طلب الإلغاء أو التعديل
                    </h2>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يمكن تقديم طلب الإلغاء أو التعديل عبر حساب المستخدم في
                          المنصة أو من خلال خدمة العملاء.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>ستتم مراجعة الطلب والرد عليه خلال 24 ساعة.</span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          يتم استرداد المبالغ المستحقة عبر نفس وسيلة الدفع خلال
                          5 إلى 10 أيام عمل وفقًا لسياسة البنك أو مزود خدمة
                          الدفع.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      رابعًا: الحالات التي لا يشملها الاسترجاع أو الاستبدال
                    </h2>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          أي خدمات أو منتجات تم استخدامها جزئيًا أو كليًا.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>تأخر العميل عن موعد الخدمة دون إشعار مسبق.</span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          الحجوزات والمشتريات التي تحتوي على عروض خاصة غير قابلة
                          للاسترجاع أو الاستبدال.
                        </span>
                      </li>
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          الإلغاء الناتج عن ظروف خارجة عن إرادتنا، مثل القرارات
                          الحكومية أو الكوارث الطبيعية.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <h2 className="text-2xl font-bold text-[hsl(173,87%,18%)] mb-4 font-cairo">
                      خامسًا: استثناءات خاصة
                    </h2>
                    <ul className="mt-4 space-y-3 pr-5">
                      <li className="flex items-start text-[hsl(173,87%,18%)] font-cairo">
                        <span className="text-[hsl(173,87%,18%)] font-bold mr-3 rtl:ml-3">
                          -
                        </span>
                        <span>
                          في بعض الحالات الطارئة، مثل الحالات الطبية الطارئة أو
                          الظروف القهرية، يمكن مراجعة طلبات الاسترجاع أو التعديل
                          وفقًا لتقدير إدارة جو عمرة، مع تقديم المستندات
                          الداعمة.
                        </span>
                      </li>
                    </ul>
                  </ScrollFadeItem>

                  <ScrollFadeItem className="mb-8">
                    <div className="text-[hsl(173,87%,18%)] leading-relaxed space-y-4 font-cairo text-center">
                      <p className="text-lg font-semibold">
                        نحن في جو عمرة نحرص على تقديم تجربة مريحة ومرنة لضيوف
                        الرحمن، ونسعى دائمًا لتوفير أفضل الحلول لضمان رضاكم
                        وراحتكم.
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

export default Cancellation;
