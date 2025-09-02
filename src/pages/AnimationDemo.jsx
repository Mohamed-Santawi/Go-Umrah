import React from 'react';
import { motion } from 'framer-motion';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ScrollFadeSection, { ScrollFadeItem } from '../components/ScrollFadeSection';
import { scrollAnimationVariants, staggerContainerVariants, fadeInVariants, scaleVariants } from '../utils/useScrollAnimation';
import ProductCard from '../components/ProductCard';
import HotelCard from '../components/HotelCard';

const AnimationDemo = () => {
  // Sample data for demo cards
  const sampleProduct = {
    image: 'https://via.placeholder.com/400x300',
    title: 'باقة عمرة مميزة',
    description: 'باقة عمرة شاملة لمدة 7 أيام مع إقامة فاخرة',
    price: 5000,
    rating: 4.5,
    badge: 'الأكثر مبيعاً',
    badgeType: 'bestseller',
  };

  const sampleHotel = {
    id: '1',
    name: 'فندق الحرم',
    imageUrl: 'https://via.placeholder.com/400x300',
    rating: 4.8,
    location: 'مكة المكرمة - بجوار الحرم',
    description: 'فندق فاخر يبعد دقائق عن الحرم المكي الشريف',
    price: 1200,
    distanceToHaram: '0.5',
    amenities: ['واي فاي', 'موقف سيارات', 'مسبح', 'مطعم'],
  };

  // Animation variants for different sections
  const titleVariants = {
    hidden: { opacity: 0, y: -50 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' } },
  };

  const boxVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } },
    hover: { scale: 1.05, boxShadow: '0px 10px 20px rgba(0,0,0,0.1)' },
  };

  return (
    <>
      <Header />
      <main className="py-20 px-4 bg-gray-50 min-h-screen">
        <ScrollFadeSection className="container mx-auto text-center mb-16">
          <motion.h1 
            className="text-4xl md:text-5xl font-bold text-[hsl(173,100%,25%)] mb-6"
            variants={titleVariants}
          >
            عرض تأثيرات الحركة
          </motion.h1>
          <motion.p 
            className="text-xl text-gray-600 max-w-3xl mx-auto"
            variants={scrollAnimationVariants}
            custom={0.2}
          >
            هذه الصفحة تعرض مختلف تأثيرات الحركة المستخدمة في الموقع
          </motion.p>
        </ScrollFadeSection>

        {/* Basic Fade In Section */}
        <section className="mb-20">
          <ScrollFadeSection className="container mx-auto">
            <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-8 text-center">
              تأثير الظهور البسيط
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map((item, idx) => (
                <ScrollFadeItem 
                  key={idx}
                  className="bg-white p-8 rounded-lg shadow-md text-center"
                  custom={idx * 0.15}
                >
                  <div className="w-16 h-16 bg-[hsl(173,100%,25%)] rounded-full flex items-center justify-center text-white text-2xl mx-auto mb-4">
                    {item}
                  </div>
                  <h3 className="text-xl font-semibold mb-2">عنصر {item}</h3>
                  <p className="text-gray-600">هذا العنصر يظهر بتأثير بسيط عند التمرير</p>
                </ScrollFadeItem>
              ))}
            </div>
          </ScrollFadeSection>
        </section>

        {/* Staggered Animation Section */}
        <section className="mb-20">
          <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-8 text-center">
            تأثير الظهور المتتابع
          </h2>
          <ScrollFadeSection 
            className="container mx-auto grid grid-cols-1 md:grid-cols-4 gap-6"
            staggerChildren={true}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item, idx) => (
              <ScrollFadeItem 
                key={idx}
                className="bg-white p-6 rounded-lg shadow-md flex items-center justify-center h-32"
              >
                <span className="text-2xl font-bold text-[hsl(173,100%,25%)]">عنصر {item}</span>
              </ScrollFadeItem>
            ))}
          </ScrollFadeSection>
        </section>

        {/* Interactive Animations */}
        <section className="mb-20">
          <ScrollFadeSection className="container mx-auto">
            <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-8 text-center">
              تأثيرات تفاعلية
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map((item, idx) => (
                <motion.div
                  key={idx}
                  className="bg-white p-8 rounded-lg shadow-md text-center cursor-pointer"
                  variants={boxVariants}
                  initial="hidden"
                  whileInView="visible"
                  whileHover="hover"
                  viewport={{ once: true, amount: 0.2 }}
                >
                  <h3 className="text-xl font-semibold mb-4">حرك المؤشر فوق هذا العنصر</h3>
                  <p className="text-gray-600">هذا العنصر يتفاعل عند تحريك المؤشر فوقه</p>
                </motion.div>
              ))}
            </div>
          </ScrollFadeSection>
        </section>

        {/* Product Cards Section */}
        <section className="mb-20">
          <ScrollFadeSection className="container mx-auto">
            <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-8 text-center">
              بطاقات المنتجات
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[...Array(3)].map((_, idx) => (
                <ProductCard 
                  key={idx} 
                  {...sampleProduct} 
                  title={`${sampleProduct.title} ${idx + 1}`}
                />
              ))}
            </div>
          </ScrollFadeSection>
        </section>

        {/* Hotel Cards Section */}
        <section className="mb-20">
          <ScrollFadeSection className="container mx-auto">
            <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-8 text-center">
              بطاقات الفنادق
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[...Array(2)].map((_, idx) => (
                <HotelCard 
                  key={idx} 
                  hotel={{...sampleHotel, name: `${sampleHotel.name} ${idx + 1}`}} 
                  nights={3}
                />
              ))}
            </div>
          </ScrollFadeSection>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default AnimationDemo;