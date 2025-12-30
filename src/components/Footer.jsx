import React from "react";
import { Link } from "react-router-dom";
import logo from "../assets/footerLogo.png";
const Footer = () => {
  return (
    <footer className="bg-[hsl(173,87%,18%)] text-white">
      <div className="max-w-screen-xl mx-auto px-2 sm:px-4 lg:px-0 pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 text-center md:text-start">
          <div className="lg:col-span-2">
            <div className="flex flex-col gap-8">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-center md:justify-start">
                <div className="flex items-center justify-center md:justify-start mb-4">
                  <img
                    alt="جو عمرة - Go Umrah Logo"
                    className="h-20 w-auto"
                    src={logo}
                  />
                </div>
                <p className="text-white mt-4 max-w-sm  mx-auto md:mx-0 font-cairo">
                  في جو عمرة، نصمم لك تجربة إيمانية متكاملة وسلسة. اكتشف باقات
                  العمرة والحج، احجز طيرانك وفنادقك، ودعنا نهتم بكل التفاصيل
                  لتتفرغ لعبادتك. لأن خدمتك شرف لنا وثواب.
                </p>
              </div>
              <div className="mt-6 flex justify-center md:justify-center items-center flex-wrap gap-4 rounded">
                {/* Social Links */}
                <Link
                  to="https://facebook.com/GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-[#1877F2] transition-colors duration-300"
                  aria-label="Facebook"
                >
                  {/* Facebook SVG */}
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
                    className="w-7 h-7"
                  >
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                  </svg>
                </Link>
                <Link
                  to="https://twitter.com/GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-[#1DA1F2] transition-colors duration-300"
                  aria-label="Twitter"
                >
                  {/* Twitter SVG */}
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
                    className="w-7 h-7"
                  >
                    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
                  </svg>
                </Link>
                <Link
                  to="https://instagram.com/GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-[#E4405F] transition-colors duration-300"
                  aria-label="Instagram"
                >
                  {/* Instagram SVG */}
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
                    className="w-7 h-7"
                  >
                    <rect
                      width="20"
                      height="20"
                      x="2"
                      y="2"
                      rx="5"
                      ry="5"
                    ></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line>
                  </svg>
                </Link>
                <Link
                  to="https://linkedin.com/company/GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-[#0A66C2] transition-colors duration-300"
                  aria-label="LinkedIn"
                >
                  {/* LinkedIn SVG */}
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
                    className="w-7 h-7"
                  >
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                    <rect width="4" height="12" x="2" y="9"></rect>
                    <circle cx="4" cy="4" r="2"></circle>
                  </svg>
                </Link>
                <Link
                  to="https://youtube.com/GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-[#FF0000] transition-colors duration-300"
                  aria-label="YouTube"
                >
                  {/* YouTube SVG */}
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
                    className="w-7 h-7"
                  >
                    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"></path>
                    <path d="m10 15 5-3-5-3z"></path>
                  </svg>
                </Link>
                <Link
                  to="https://wa.me/966557123435"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="	text-white hover:text-[#25D366] transition-colors duration-300"
                  aria-label="WhatsApp"
                >
                  {/* WhatsApp SVG */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 32 32"
                    className="w-7 h-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M16 3C9.4 3 4 8.4 4 15c0 2.4.7 4.7 2 6.7L5 29l7.6-2c2 1.1 4.3 1.6 6.4 1.6 6.6 0 12-5.4 12-12S22.6 3 16 3z" />
                    <path d="M21.2 19.4c-.3-.2-1.7-.9-2-.9-.2 0-.4 0-.5.2s-.6.8-.8 1c-.1.1-.2.2-.4.1-.6-.3-2.4-1.1-3.4-2.9-.3-.5.3-.5.6-1 .1-.1.1-.2.1-.3v-.2c0-.1 0-.3-.1-.4-.1-.2-.5-1.2-.7-1.7-.2-.5-.4-.4-.6-.4h-.5c-.1 0-.3 0-.5.2-.2.2-.7.7-.7 1.7 0 1 .7 1.9.8 2.1.1.2 1.4 2.4 3.6 3.4.5.2.9.4 1.3.5.5.1.9.1 1.3.1.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.2-1.1-.1-.1-.2-.2-.5-.3z" />
                  </svg>
                </Link>
                <Link
                  to="https://snapchat.com/add/GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="	text-white hover:text-[#FFFC00] transition-colors duration-300"
                  aria-label="Snapchat"
                >
                  {/* Snapchat SVG */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 32 32"
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M16 3c-4 0-7 3-7 7v2c0 1-1 2-2 2-.6 0-1 .4-1 1s.4 1 1 1c.8 0 1.5.7 1.5 1.5S7.8 19 7 19c-.6 0-1 .4-1 1s.4 1 1 1c1 0 2 .5 2.5 1.5.6 1.1 1.7 2 3.1 2.4.6.2.9.7.9 1.3V28c0 .6.4 1 1 1h3c.6 0 1-.4 1-1v-2.8c0-.6.4-1.1.9-1.3 1.4-.4 2.5-1.3 3.1-2.4.5-1 1.5-1.5 2.5-1.5.6 0 1-.4 1-1s-.4-1-1-1c-.8 0-1.5-.7-1.5-1.5S24.2 14 25 14c.6 0 1-.4 1-1s-.4-1-1-1c-1 0-2-1-2-2V10c0-4-3-7-7-7z" />
                  </svg>
                </Link>
                <Link
                  to="https://tiktok.com/@GoUmrahOfficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-[#69C9D0] transition-colors duration-300"
                  aria-label="TikTok"
                >
                  {/* TikTok SVG */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 32 32"
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M19 4c0 3 2.7 6 6 6" />
                    <path d="M19 4v14.5a4.5 4.5 0 1 1-4.5-4.5H16" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>

          {/* Column 2: Services - Compact with 2 sections */}
          <div className="w-full">
            <p className="text-xl w-full font-bold text-center text-[hsl(45,85%,60%)] mb-4 font-cairo">
              خدماتنا
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 justify-center items-center">
              {/* Left Services */}
              <ul className="space-y-3 text-base pr-12 md:pr-0">
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/umrah"
                  >
                    باقات العمرة
                  </Link>
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/alhaj"
                  >
                    باقات الحج
                  </Link>
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/flights"
                  >
                    الطيران
                  </Link>
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/makkah-hotels"
                  >
                    الفنادق
                  </Link>
                </li>
              </ul>
              {/* Right Services */}
              <ul className="space-y-3 text-base pr-8 md:pr-0">
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/visas"
                  >
                    التأشيرات
                  </Link>
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/transportation"
                  >
                    النقل
                  </Link>
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/attractions"
                  >
                    السياحة
                  </Link>
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-[hsl(45,85%,60%)] rounded-full ml-2"></span>
                  <Link
                    className="text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                    to="/store"
                  >
                    المتجر
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          {/* Info */}
          <div>
            <p className="text-lg font-bold text-[hsl(45,85%,60%)] mb-4 font-cairo">
              معلومات
            </p>
            <ul className="space-y-3">
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/about-us"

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
                    className="w-5 h-5 ml-2 mr-2 font-bold rtl:ml-3 text-[hsl(45_85%_60%)]"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M12 16v-4"></path>
                    <path d="M12 8h.01"></path>
                  </svg>
                  من نحن
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/faq"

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
                    className="w-5 h-5 mr-2 rtl:ml-2 ml-2 font-bold text-[hsl(45_85%_60%)]"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                    <path d="M12 17h.01"></path>
                  </svg>
                  الأسئلة الشائعة
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/licenses"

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
                    className="w-5 h-5 text-[hsl(45_85%_60%)] ml-2 mr-2 rtl:ml-2"
                  >
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
                  </svg>
                  التراخيص الرسمية
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/complains"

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
                    className="w-5 h-5 text-[hsl(45_85%_60%)] ml-2 mr-2 rtl:ml-2"
                  >
                    <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"></path>
                  </svg>
                  الشكاوى والاقتراحات
                </Link>
              </li>
            </ul>
          </div>
          {/* Legal */}
          <div>
            <p className="text-lg font-bold text-[hsl(45,85%,60%)] mb-4 font-cairo">
              قانوني
            </p>
            <ul className="space-y-3">
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/privacy-policy"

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
                    className="w-5 h-5 text-[hsl(45_85%_60%)] ml-2 mr-2 rtl:ml-2"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
                    <path d="m9 12 2 2 4-4"></path>
                  </svg>
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/terms-and-conditions"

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
                    className="w-5 h-5 text-[hsl(45_85%_60%)] ml-2 mr-2 rtl:ml-2"
                  >
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" x2="8" y1="13" y2="13"></line>
                    <line x1="16" x2="8" y1="17" y2="17"></line>
                    <line x1="10" x2="8" y1="9" y2="9"></line>
                  </svg>
                  الشروط والأحكام
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-center md:justify-start text-white hover:text-[hsl(45,85%,60%)] transition-colors font-cairo"
                  to="/cancellation"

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
                    className="w-5 h-5 text-[hsl(45_85%_60%)] ml-2 mr-2 rtl:ml-2"
                  >
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                    <path d="M12 9v4"></path>
                    <path d="M12 17h.01"></path>
                  </svg>
                  سياسة الإلغاء
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-white py-12">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row justify-center items-center gap-12 flex-wrap">
            <div className="flex flex-col items-center gap-3 text-center">
              <Link
                to="https://www.mt.gov.sa"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <img
                  className="h-[80px] w-auto max-w-[200px] object-contain"
                  alt="Saudi Ministry of Tourism Logo"
                  src="https://storage.googleapis.com/hostinger-horizons-assets-prod/1f03af3e-d937-4eb4-92d4-52bc2833e0f1/12c25fa4ba3a6e16d7744820fd722da5.jpg"
                />
              </Link>
              <p className="text-sm text-gray-700 max-w-xs leading-relaxed font-cairo">
                وكيل سفر وسياحة: 73104943
              </p>
            </div>
            <div className="flex flex-col items-center gap-3 text-center">
              <Link
                to="https://eauthenticate.saudibusiness.gov.sa/certificate-details/0000166799"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <img
                  src="https://storage.googleapis.com/hostinger-horizons-assets-prod/1f03af3e-d937-4eb4-92d4-52bc2833e0f1/8ee808d0b50af5c70e3d4fe99d28e1a5.png"
                  className="h-[80px] w-auto max-w-[200px] object-contain"
                  alt="Saudi Business Center Logo"
                />
              </Link>
              <p className="text-sm text-gray-700 max-w-xs leading-relaxed font-cairo">
                توثيق التجارة الالكترونية: 30637
              </p>
            </div>
            <div className="flex flex-col items-center gap-3 text-center">
              <Link
                to="https://www.media.gov.sa"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <img
                  src="https://storage.googleapis.com/hostinger-horizons-assets-prod/1f03af3e-d937-4eb4-92d4-52bc2833e0f1/3c905d3889ee9ada59af73cf2c7a97bf.png"
                  className="h-[80px] w-auto max-w-[200px] object-contain"
                  alt="Saudi Ministry of Media Logo"
                />
              </Link>
              <p className="text-sm text-gray-700 max-w-xs leading-relaxed font-cairo">
                ترخيص إعلامي: 150283
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-800">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
          <p className="text-white font-cairo">
            © 2025 جو عمرة. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
