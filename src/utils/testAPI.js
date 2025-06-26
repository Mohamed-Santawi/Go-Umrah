// 🔥 اختبار سريع لـ RapidAPI - Booking.com

// هذا مثال لاختبار API خارج React (يمكن تشغيله في Console)

const testBookingAPI = async () => {
  // استبدل هذا بمفتاحك الحقيقي
  const rapidApiKey = 'YOUR_RAPIDAPI_KEY_HERE';
  
  if (rapidApiKey === 'YOUR_RAPIDAPI_KEY_HERE') {
    console.log('❌ يرجى إضافة مفتاح API الحقيقي');
    return;
  }

  const searchParams = new URLSearchParams({
    query: 'Mecca, Saudi Arabia',
    checkin_date: '2025-07-01',
    checkout_date: '2025-07-05',
    adults_number: '2',
    room_number: '1',
    locale: 'ar',
    currency: 'SAR'
  });

  try {
    console.log('🔍 جاري البحث عن فنادق في مكة...');
    
    const response = await fetch(
      `https://booking-com.p.rapidapi.com/v1/hotels/search?${searchParams}`,
      {
        method: 'GET',
        headers: {
          'X-RapidAPI-Key': rapidApiKey,
          'X-RapidAPI-Host': 'booking-com.p.rapidapi.com'
        }
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    console.log('✅ نجح الاتصال!');
    console.log(`📊 تم العثور على ${data.result?.length || 0} فندق`);
    
    if (data.result && data.result.length > 0) {
      console.log('🏨 أول 3 فنادق:');
      data.result.slice(0, 3).forEach((hotel, index) => {
        console.log(`${index + 1}. ${hotel.hotel_name}`);
        console.log(`   💰 السعر: ${hotel.min_total_price} ${hotel.currency}`);
        console.log(`   ⭐ التقييم: ${hotel.review_score}/10`);
        console.log('   ---');
      });
    }
    
    return data;
    
  } catch (error) {
    console.error('❌ خطأ في الاتصال:', error.message);
    
    if (error.message.includes('401')) {
      console.log('🔑 تحقق من مفتاح API - قد يكون خاطئ');
    } else if (error.message.includes('429')) {
      console.log('⏳ تجاوزت حد الطلبات - انتظر قليلاً');
    } else if (error.message.includes('403')) {
      console.log('🚫 مفتاح API غير مفعل أو منتهي الصلاحية');
    }
    
    return null;
  }
};

// لتشغيل الاختبار:
// testBookingAPI();

export default testBookingAPI;

/*
🔥 كيفية الاستخدام:

1. احصل على مفتاح RapidAPI:
   - اذهب إلى: https://rapidapi.com/DataCrawler/api/booking-com15
   - سجل مجاناً
   - اشترك في Free Plan
   - انسخ X-RapidAPI-Key

2. استبدل YOUR_RAPIDAPI_KEY_HERE بمفتاحك

3. افتح Console في المتصفح واكتب:
   testBookingAPI()

4. إذا نجح، ستحصل على قائمة بالفنادق!

✅ إذا رأيت "نجح الاتصال!" فالـ API يعمل
❌ إذا رأيت خطأ، راجع التعليمات أعلاه
*/
