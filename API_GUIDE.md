# 🏨 دليل الحصول على APIs مجانية للفنادق

## 🎯 أفضل الخيارات المجانية (مُجربة ومضمونة)

### 1. ⭐ RapidAPI (الأسهل والأفضل للمبتدئين)

#### **المميزات:**

- 🆓 **مجاني**: 100 طلب شهرياً
- 🏨 **فنادق متعددة**: Booking.com, Hotels.com, Agoda
- 📊 **بيانات غنية**: أسعار، صور، تقييمات، مرافق
- 🌍 **تغطية عالمية**: يشمل السعودية ومكة والمدينة

#### **خطوات الحصول على المفتاح:**

```bash
الخطوة 1: التسجيل
🔗 https://rapidapi.com/
- اضغط "Sign Up"
- استخدم Gmail أو GitHub للتسجيل السريع

الخطوة 2: البحث عن API الفنادق
- في البحث اكتب: "Booking.com"
- اختر "Booking.com API"
- أو ابحث عن "Hotels.com API"

الخطوة 3: الاشتراك المجاني
- اضغط "Subscribe"
- اختر "Free Plan" (100 requests/month)
- اضغط "Subscribe" مرة أخرى

الخطوة 4: نسخ المفتاح
- اذهب إلى "Dashboard"
- انسخ "X-RapidAPI-Key"
```

#### **إضافة المفتاح لمشروعك:**

```env
REACT_APP_RAPIDAPI_KEY=your_copied_key_here
```

---

### 2. 🚀 Amadeus Travel API (للمطورين المتقدمين)

#### **المميزات:**

- 🆓 **مجاني**: 1000 طلب شهرياً (أكثر سخاء)
- 🏢 **رسمي**: API رسمي من Amadeus
- 📈 **احترافي**: بيانات دقيقة ومحدثة
- 🔐 **موثوق**: مستخدم من قبل شركات السفر الكبرى

#### **خطوات الحصول على المفتاح:**

```bash
الخطوة 1: التسجيل
🔗 https://developers.amadeus.com/
- اضغط "Register"
- املأ البيانات الأساسية

الخطوة 2: إنشاء تطبيق
- اذهب إلى "My Apps"
- اضغط "Create New App"
- اسم التطبيق: "Go Umrah Hotels"
- الوصف: "Hotel search for Umrah travelers"

الخطوة 3: الحصول على المفاتيح
- انسخ "Client ID"
- انسخ "Client Secret"

الخطوة 4: الحصول على Access Token
- استخدم Postman أو curl لطلب Token
```

#### **إضافة المفاتيح:**

```env
REACT_APP_AMADEUS_CLIENT_ID=your_client_id
REACT_APP_AMADEUS_CLIENT_SECRET=your_client_secret
```

---

### 3. 🏪 Travel Payouts API (أسعار رائعة)

#### **المميزات:**

- 🆓 **مجاني تماماً**: بدون حدود صارمة
- 💰 **أسعار تنافسية**: مقارنة أسعار من مواقع متعددة
- 🔄 **تحديث مستمر**: أسعار حديثة

#### **خطوات الحصول على المفتاح:**

```bash
الخطوة 1: التسجيل
🔗 https://www.travelpayouts.com/
- اضغط "Sign Up"
- اختر "I am a Developer"

الخطوة 2: إنشاء مشروع
- اذهب إلى "API"
- اضغط "Get API Token"
- املأ بيانات المشروع

الخطوة 3: نسخ Token
- انسخ "API Token"
```

---

## 🛠️ إعداد المفاتيح في مشروعك

### خطوة 1: تحديث ملف .env

```env
# RapidAPI (الأسهل - ابدأ بهذا)
REACT_APP_RAPIDAPI_KEY=your_rapidapi_key_here

# Amadeus (للمحترفين)
REACT_APP_AMADEUS_CLIENT_ID=your_amadeus_client_id
REACT_APP_AMADEUS_CLIENT_SECRET=your_amadeus_secret

# Travel Payouts (إضافي)
REACT_APP_TRAVEL_PAYOUTS_TOKEN=your_travel_token
```

### خطوة 2: إعادة تشغيل التطبيق

```bash
# أوقف التطبيق بـ Ctrl+C
# ثم شغله مرة أخرى
npm start
```

---

## 🎯 توصيتي الشخصية

### للبداية السريعة: **RapidAPI**

- الأسهل في الإعداد
- يعمل فوراً
- 100 طلب كافية للتجربة

### للاستخدام الجدي: **Amadeus**

- 1000 طلب شهرياً
- بيانات أكثر دقة
- مناسب للإنتاج

---

## 🔧 مثال تطبيقي: RapidAPI (Booking.com)

### 1. سجل في RapidAPI

```
🔗 https://rapidapi.com/DataCrawler/api/booking-com15
```

### 2. اشترك في الخطة المجانية

- 100 requests/month مجاناً
- بيانات كاملة عن الفنادق

### 3. انسخ المفتاح وضعه في .env

```env
REACT_APP_RAPIDAPI_KEY=1234567890abcdef
```

### 4. اختبر النتيجة

- اذهب للموقع
- اختر التواريخ
- اضغط "بحث"
- ستحصل على نتائج حقيقية! 🎉

---

## ❓ المساعدة عند المشاكل

### مشكلة: "Unauthorized"

- تأكد من نسخ المفتاح صحيحاً
- تأكد من وضعه في ملف .env
- أعد تشغيل التطبيق

### مشكلة: "Quota exceeded"

- تجاوزت حد الطلبات الشهرية
- انتظر الشهر القادم أو ترقّى للخطة المدفوعة

### مشكلة: "API not responding"

- تحقق من الاتصال بالإنترنت
- جرب API آخر

---

## 🚀 بعد النجاح

عندما تحصل على النتائج الحقيقية:

- احفظ المفاتيح في مكان آمن
- فكر في ترقية الخطة للإنتاج
- أضف المزيد من APIs للتنوع

**نصيحة ذهبية**: ابدأ بـ RapidAPI لأنه الأسهل، ثم أضف Amadeus لاحقاً لمزيد من الطلبات! 🌟
