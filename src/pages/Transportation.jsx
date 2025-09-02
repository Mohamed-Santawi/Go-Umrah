import { motion } from "framer-motion";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";

const Transportation = () => {
  const fadeInUp = {
    initial: { opacity: 0, y: 100 },
    whileInView: { opacity: 1, y: 50 },
    viewport: { once: true },
    transition: { duration: 0.8 },
  };

  return (
    <div dir="rtl">
      <Header />
      <main className="bg-gray-50 py-20 px-4">
        <div className="container mx-auto">
          <motion.div className="text-center mb-16" {...fadeInUp}>
            <h1
              className="text-4xl md:text-5xl font-extrabold relative mb-6"
              style={{ color: "hsl(173,100%,25%)" }}
            >
              خدمات النقل
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h1>
            <p className="text-lg text-gray-500 mt-4 max-w-3xl mx-auto">
              نوفر لكم حلول نقل متكاملة ومريحة لتسهيل تنقلاتكم خلال رحلتكم، سواء
              بين المدن أو داخلها، لضمان وصولكم إلى وجهاتكم بيسر وأمان.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12 max-w-4xl mx-auto">
            <motion.div {...fadeInUp}>
              <Link to="/transportation/land">
                <div
                  className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4"
                  style={{ borderColor: "hsl(173,100%,25%)" }}
                >
                  {/* Rest of the land transport card content remains the same */}
                  <div
                    className="p-4 rounded-full mb-6"
                    style={{ backgroundColor: "hsl(173,100%,10%)" }}
                  >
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
                      className="h-10 w-10 text-white"
                    >
                      <path d="M8 6v6"></path>
                      <path d="M15 6v6"></path>
                      <path d="M2 12h19.6"></path>
                      <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"></path>
                      <circle cx="7" cy="18" r="2"></circle>
                      <path d="M9 18h5"></path>
                      <circle cx="16" cy="18" r="2"></circle>
                    </svg>
                  </div>
                  <h3
                    className="text-2xl font-bold mb-3"
                    style={{ color: "hsl(173,100%,25%)" }}
                  >
                    النقل البري
                  </h3>
                  <p className="text-gray-600 flex-grow mb-6">
                    أسطول من السيارات الخاصة والحافلات الحديثة والمكيفة لخدمتكم
                    في التنقل من المطار للفنادق وبين المشاعر المقدسة بكل راحة
                    وخصوصية.
                  </p>
                  <span
                    className="inline-flex items-center px-4 py-2 rounded-full text-white transition-all duration-300 hover:scale-105"
                    style={{
                      backgroundColor: "hsl(173,100%,25%)",
                    }}
                  >
                    اكتشف الخدمات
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
                      className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1"
                    >
                      <path d="m12 19-7-7 7-7"></path>
                      <path d="M19 12H5"></path>
                    </svg>
                  </span>
                </div>
              </Link>
            </motion.div>

            <motion.div {...fadeInUp}>
              <Link to="/transportation/haramain-train">
                <div
                  className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4"
                  style={{ borderColor: "hsl(173,100%,25%)" }}
                >
                  {/* Rest of the train card content remains the same */}
                  <div
                    className="p-4 rounded-full mb-6"
                    style={{ backgroundColor: "hsl(173,100%,10%)" }}
                  >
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
                      className="h-10 w-10 text-white"
                    >
                      <rect width="16" height="16" x="4" y="3" rx="2"></rect>
                      <path d="M4 11h16"></path>
                      <path d="M12 3v8"></path>
                      <path d="m8 19-2 3"></path>
                      <path d="m18 22-2-3"></path>
                      <path d="M8 15h0"></path>
                      <path d="M16 15h0"></path>
                    </svg>
                  </div>
                  <h3
                    className="text-2xl font-bold mb-3"
                    style={{ color: "hsl(173,100%,25%)" }}
                  >
                    قطار الحرمين
                  </h3>
                  <p className="text-gray-600 flex-grow mb-6">
                    تجربة سفر عصرية وسريعة بين مكة المكرمة والمدينة المنورة.
                    احجزوا تذاكركم بسهولة وانعموا برحلة هادئة ومريحة.
                  </p>
                  <span
                    className="inline-flex items-center px-4 py-2 rounded-full text-white transition-all duration-300 hover:scale-105"
                    style={{
                      backgroundColor: "hsl(173,100%,25%)",
                    }}
                  >
                    اكتشف الخدمات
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
                      className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1"
                    >
                      <path d="m12 19-7-7 7-7"></path>
                      <path d="M19 12H5"></path>
                    </svg>
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Transportation;
