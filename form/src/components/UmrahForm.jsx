import React from 'react';
import { motion } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { useUmrahForm } from '@/hooks/useUmrahForm';

import FormHeader from '@/components/form/FormHeader';
import FormSection from '@/components/form/FormSection';
import FormField from '@/components/form/FormField';
import CounterInput from '@/components/form/CounterInput';
import CheckboxGroup from '@/components/form/CheckboxGroup';
import NotesTextarea from '@/components/form/NotesTextarea';
import SubmitButton from '@/components/form/SubmitButton';
import ProgressBar from '@/components/form/ProgressBar';

import { User, Phone, Mail, Calendar, Users, Briefcase, Hotel, MessageSquare, Clock, Moon, Sun } from 'lucide-react';

const serviceOptions = [
  { id: 'visa', label: 'تأشيرة وباركود وتنقل واحد' },
  { id: 'flights', label: 'حجز طيران' },
  { id: 'makkahHotel', label: 'فندق مكة المكرمة' },
  { id: 'madinahHotel', label: 'فندق المدينة المنورة' },
  { id: 'internalTransfers', label: 'التنقلات الداخلية' },
  { id: 'haramainTrain', label: 'قطار الحرمين' },
  { id: 'otherServices', label: 'خدمات أخرى' },
];

const hotelTypeOptions = [
  { id: 'economy', label: 'فنادق اقتصادية (3 نجوم)' },
  { id: 'premium', label: 'فنادق مميزة (4 نجوم)' },
  { id: 'luxury', label: 'فنادق فاخرة (5 نجوم)' },
  { id: 'haramView', label: 'فنادق بإطلالة على الحرم' },
  { id: 'otherHotels', label: 'خيارات أخرى' },
];

const UmrahForm = () => {
  const { toast } = useToast();
  const { 
    formData, 
    errors, 
    handleInputChange, 
    handleCheckboxChange, 
    handleCounterChange, 
    progress
  } = useUmrahForm(toast, serviceOptions, hotelTypeOptions);

  const servicesValue = serviceOptions
    .filter(opt => formData.services[opt.id])
    .map(opt => opt.label)
    .join(', ');

  const hotelTypesValue = hotelTypeOptions
    .filter(opt => formData.hotelTypes[opt.id])
    .map(opt => opt.label)
    .join(', ');

  return (
    <>
      <div className="min-h-screen bg-[#1e5653] py-12 px-4" dir="rtl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          <FormHeader />

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 relative"
          >
             <ProgressBar progress={progress} />

            <form 
              name="umrah-registration"
              method="POST"
              data-netlify="true"
              data-netlify-honeypot="bot-field"
              data-netlify-notifications="TAW3IAAA@GMAIL.COM"
              className="space-y-8 mt-8"
            >
              <input type="hidden" name="form-name" value="umrah-registration" />
              <p hidden>
                <label>
                  Don’t fill this out if you’re human: <input name="bot-field" />
                </label>
              </p>
              
              <input type="hidden" name="services" value={servicesValue} />
              <input type="hidden" name="hotelTypes" value={hotelTypesValue} />

              <FormSection title="البيانات الأساسية" icon={User} delay={0.4}>
                <div className="grid md:grid-cols-2 gap-6">
                  <FormField id="fullName" name="fullName" label="الاسم الكامل" icon={User} value={formData.fullName} onChange={handleInputChange} placeholder="الاسم كما هو في جواز السفر" error={errors.fullName} delay={0.1} />
                  <FormField id="phoneNumber" name="phoneNumber" label="رقم الجوال" icon={Phone} type="tel" value={formData.phoneNumber} onChange={handleInputChange} placeholder="مثال: 9665xxxxxxxx" error={errors.phoneNumber} delay={0.2} />
                  <FormField id="email" name="email" label="البريد الإلكتروني" icon={Mail} type="email" value={formData.email} onChange={handleInputChange} placeholder="example@email.com" error={errors.email} delay={0.3} />
                  <FormField id="travelDate" name="travelDate" label="التاريخ المتوقع للسفر" icon={Calendar} type="date" value={formData.travelDate} onChange={handleInputChange} error={errors.travelDate} delay={0.4} />
                  <FormField id="programDuration" name="programDuration" label="مدة البرنامج (أيام)" icon={Clock} type="number" value={formData.programDuration} onChange={handleInputChange} placeholder="مثال: 10" error={errors.programDuration} delay={0.5} />
                  <FormField id="makkahPeriod" name="makkahPeriod" label="مدة الإقامة بمكة (أيام)" icon={Moon} type="number" value={formData.makkahPeriod} onChange={handleInputChange} placeholder="مثال: 5" required={false} delay={0.6} />
                  <FormField id="madinahPeriod" name="madinahPeriod" label="مدة الإقامة بالمدينة (أيام)" icon={Sun} type="number" value={formData.madinahPeriod} onChange={handleInputChange} placeholder="مثال: 5" required={false} delay={0.7} />
                </div>
              </FormSection>

              <FormSection title="تفاصيل المعتمرين" icon={Users} delay={0.5}>
                <div className="space-y-4">
                  <CounterInput label="عدد البالغين" description="(أكبر من 12 سنة)" name="adults" value={formData.adults} onChange={(val) => handleCounterChange('adults', val)} />
                  <CounterInput label="عدد الأطفال" description="(من سنتين إلى 12 سنة)" name="children" value={formData.children} onChange={(val) => handleCounterChange('children', val)} />
                  <CounterInput label="عدد الرضع" description="(أقل من سنتين)" name="infants" value={formData.infants} onChange={(val) => handleCounterChange('infants', val)} />
                </div>
              </FormSection>

              <FormSection title="باقة الخدمات" icon={Briefcase} delay={0.6}>
                <CheckboxGroup 
                  groupName="services"
                  options={serviceOptions} 
                  selected={formData.services} 
                  onChange={(id) => handleCheckboxChange('services', id)} 
                  error={errors.services} 
                  showOtherField={formData.services.otherServices}
                  otherValue={formData.otherServicesText}
                  onOtherChange={handleInputChange}
                  otherFieldName="otherServicesText"
                  otherPlaceholder="يرجى تحديد الخدمات الأخرى"
                />
              </FormSection>

              <FormSection title="مستوى الإقامة" icon={Hotel} delay={0.7}>
                 <CheckboxGroup 
                  groupName="hotelTypes"
                  options={hotelTypeOptions} 
                  selected={formData.hotelTypes} 
                  onChange={(id) => handleCheckboxChange('hotelTypes', id)} 
                  error={errors.hotelTypes} 
                  showOtherField={formData.hotelTypes.otherHotels}
                  otherValue={formData.otherHotelsText}
                  onOtherChange={handleInputChange}
                  otherFieldName="otherHotelsText"
                  otherPlaceholder="يرجى تحديد تفضيلاتك الأخرى"
                />
              </FormSection>

              <FormSection title="طلبات خاصة" icon={MessageSquare} delay={0.8}>
                <NotesTextarea name="notes" value={formData.notes} onChange={handleInputChange} />
              </FormSection>

              <SubmitButton delay={0.9} />
            </form>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 1.0 }}
            className="text-center mt-8"
          >
            <p className="text-gray-300">
             جميع البيانات محفوظة بأمان • فريقنا في انتظار خدمتكم
            </p>
          </motion.div>
        </motion.div>
      </div>
    </>
  );
};

export default UmrahForm;