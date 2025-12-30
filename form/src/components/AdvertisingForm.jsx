import React from "react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAdvertisingForm } from "@/hooks/useAdvertisingForm";
import { useTranslation } from "react-i18next";
import { islamicCountriesData } from "../i18n";

import FormHeader from "@/components/form/AdvertisingFormHeader";
import FormSection from "@/components/form/FormSection";
import FormField from "@/components/form/FormField";
import FileInput from "@/components/form/FileInput";
import CheckboxGroup from "@/components/form/CheckboxGroup";
import SubmitButton from "@/components/form/SubmitButton";
import TagInput from "@/components/form/TagInput";
import ProgressBar from "@/components/form/ProgressBar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

import {
  Building,
  Globe,
  User,
  Phone,
  Mail,
  Link as LinkIcon,
  FileText,
  Megaphone as Bullhorn,
  CheckSquare,
  Briefcase,
  Calendar,
  Hash,
  MapPin,
  GitBranch,
  PlusCircle,
} from "lucide-react";

const campaignDurations = ["أسبوع", "أسبوعين", "شهر", "شهرين", "حملة مفتوحة"];

const AdvertisingForm = ({ isRtl }) => {
  const [todayDate, setTodayDate] = useState("");

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setTodayDate(today);
  }, []);
  const { t, i18n } = useTranslation();
  const islamicCountries =
    islamicCountriesData[i18n.language] || islamicCountriesData.en;
  const {
    formData,
    errors,
    isSubmitting,
    progress,
    handleInputChange,
    handleCheckboxChange,
    handleSelectChange,
    handleFileChange,
    handleBranchesChange,
    toggleSecondaryContact,
    handleSubmit,
  } = useAdvertisingForm();

  const serviceOptions = [
    { id: "hajj", label: t("hajj") },
    { id: "umrah", label: t("umrah") },
    { id: "hotels", label: t("hotels") },
    { id: "transport", label: t("transport") },
    { id: "visas", label: t("visas") },
    { id: "tours", label: t("tours") },
    { id: "flights", label: t("flights") },
    { id: "other", label: t("other") },
  ];

  return (
    <>
      <div
        className={`min-h-screen bg-[#1e5653] py-12 px-4 ${
          isRtl ? "font-cairo" : "font-roboto"
        }`}
      >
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
            <form onSubmit={handleSubmit} className="space-y-8 mt-8">
              <FormSection title={t("companyInfo")} icon={Building} delay={0.4}>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label
                      htmlFor="country"
                      className="flex items-center gap-2 text-gray-700 font-semibold"
                    >
                      <Globe className="w-4 h-4 text-[#1e5653]" />
                      {t("country")}
                    </Label>
                    <Select
                      name="country"
                      onValueChange={(value) =>
                        handleSelectChange("country", value)
                      }
                      value={formData.country}
                    >
                      <SelectTrigger
                        className={`w-full ${
                          isRtl ? "text-right" : "text-left"
                        } ${
                          errors.country ? "border-red-500" : "border-gray-300"
                        }`}
                      >
                        <SelectValue placeholder={t("selectCountry")} />
                      </SelectTrigger>
                      <SelectContent>
                        {islamicCountries.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.country && (
                      <p className="text-red-500 text-sm">{errors.country}</p>
                    )}
                  </div>
                  <FormField
                    id="companyName"
                    name="companyName"
                    label={t("companyName")}
                    icon={Building}
                    value={formData.companyName}
                    onChange={handleInputChange}
                    placeholder={t("companyNamePlaceholder")}
                    error={errors.companyName}
                  />
                  <FormField
                    id="shortName"
                    name="shortName"
                    label={t("shortName")}
                    icon={Building}
                    value={formData.shortName}
                    onChange={handleInputChange}
                    placeholder={t("shortNamePlaceholder")}
                    required={false}
                  />
                  <FormField
                    id="commercialNumber"
                    name="commercialNumber"
                    label={t("commercialNumber")}
                    icon={Hash}
                    value={formData.commercialNumber}
                    onChange={handleInputChange}
                    placeholder={t("commercialNumberPlaceholder")}
                    error={errors.commercialNumber}
                  />
                  <FormField
                    id="licenseNumber"
                    name="licenseNumber"
                    label={t("licenseNumber")}
                    icon={Hash}
                    value={formData.licenseNumber}
                    onChange={handleInputChange}
                    error={errors.licenseNumber}
                  />
                  <FormField
                    id="licenseExpiry"
                    name="licenseExpiry"
                    label={t("licenseExpiry")}
                    icon={Calendar}
                    type="date"
                    min={todayDate}
                    value={formData.licenseExpiry}
                    onChange={handleInputChange}
                    error={errors.licenseExpiry}
                  />
                  <FormField
                    id="headquarters"
                    name="headquarters"
                    label={t("headquarters")}
                    icon={MapPin}
                    value={formData.headquarters}
                    onChange={handleInputChange}
                    placeholder={t("headquartersPlaceholder")}
                    error={errors.headquarters}
                  />
                  <TagInput
                    id="branches"
                    label={t("branches")}
                    icon={GitBranch}
                    tags={formData.branches}
                    setTags={handleBranchesChange}
                    placeholder={t("branchesPlaceholder")}
                  />
                </div>
              </FormSection>

              <FormSection title={t("contactInfo")} icon={User} delay={0.5}>
                <div className="grid md:grid-cols-2 gap-6">
                  <FormField
                    id="contactPerson"
                    name="contactPerson"
                    label={t("contactPerson1")}
                    icon={User}
                    value={formData.contactPerson}
                    onChange={handleInputChange}
                    error={errors.contactPerson}
                  />
                  <FormField
                    id="jobTitle"
                    name="jobTitle"
                    label={t("jobTitle")}
                    icon={Briefcase}
                    value={formData.jobTitle}
                    onChange={handleInputChange}
                    required={false}
                  />
                  <FormField
                    id="contactPhone"
                    name="contactPhone"
                    label={t("contactPhone")}
                    icon={Phone}
                    type="tel"
                    value={formData.contactPhone}
                    onChange={handleInputChange}
                    placeholder={t("contactPhonePlaceholder")}
                    error={errors.contactPhone}
                  />
                  <FormField
                    id="officialEmail"
                    name="officialEmail"
                    label={t("officialEmail")}
                    icon={Mail}
                    type="email"
                    value={formData.officialEmail}
                    onChange={handleInputChange}
                    placeholder={t("officialEmailPlaceholder")}
                    error={errors.officialEmail}
                  />
                  <FormField
                    id="website"
                    name="website"
                    label={t("website")}
                    icon={LinkIcon}
                    type="text"
                    value={formData.website}
                    onChange={handleInputChange}
                    placeholder={t("websitePlaceholder")}
                    required={false}
                  />
                </div>
                <AnimatePresence>
                  {formData.showSecondaryContact && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="grid md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-gray-200"
                    >
                      <FormField
                        id="contactPerson2"
                        name="contactPerson2"
                        label={t("contactPerson2")}
                        icon={User}
                        value={formData.contactPerson2}
                        onChange={handleInputChange}
                      />
                      <FormField
                        id="jobTitle2"
                        name="jobTitle2"
                        label={t("jobTitle")}
                        icon={Briefcase}
                        value={formData.jobTitle2}
                        onChange={handleInputChange}
                        required={false}
                      />
                      <FormField
                        id="contactPhone2"
                        name="contactPhone2"
                        label={t("contactPhone")}
                        icon={Phone}
                        type="tel"
                        value={formData.contactPhone2}
                        onChange={handleInputChange}
                        placeholder={t("contactPhonePlaceholder")}
                      />
                      <FormField
                        id="officialEmail2"
                        name="officialEmail2"
                        label={t("officialEmail")}
                        icon={Mail}
                        type="email"
                        value={formData.officialEmail2}
                        onChange={handleInputChange}
                        placeholder={t("officialEmailPlaceholder")}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="mt-6">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={toggleSecondaryContact}
                    className="text-[#1e5653] hover:text-[#1e5653] hover:bg-[#d4aa7d]/20"
                  >
                    <PlusCircle className="me-2 h-4 w-4" />
                    {t("addAnotherContact")}
                  </Button>
                </div>
              </FormSection>

              <FormSection title={t("socialMedia")} icon={LinkIcon} delay={0.6}>
                <div className="grid md:grid-cols-2 gap-6">
                  <FormField
                    id="facebook"
                    name="facebook"
                    label={t("facebook")}
                    icon={LinkIcon}
                    type="text"
                    value={formData.facebook}
                    onChange={handleInputChange}
                    placeholder="facebook.com/username"
                    required={false}
                    error={errors.facebook}
                  />
                  <FormField
                    id="twitter"
                    name="twitter"
                    label={t("twitter")}
                    icon={LinkIcon}
                    type="text"
                    value={formData.twitter}
                    onChange={handleInputChange}
                    placeholder="x.com/username"
                    required={false}
                    error={errors.twitter}
                  />
                  <FormField
                    id="instagram"
                    name="instagram"
                    label={t("instagram")}
                    icon={LinkIcon}
                    type="text"
                    value={formData.instagram}
                    onChange={handleInputChange}
                    placeholder="instagram.com/username"
                    required={false}
                    error={errors.instagram}
                  />
                  <FormField
                    id="whatsapp"
                    name="whatsapp"
                    label={t("whatsapp")}
                    icon={LinkIcon}
                    type="text"
                    value={formData.whatsapp}
                    onChange={handleInputChange}
                    placeholder="wa.me/1234567890"
                    required={false}
                    error={errors.whatsapp}
                  />
                </div>
              </FormSection>

              <FormSection
                title={t("requiredDocs")}
                icon={FileText}
                delay={0.7}
              >
                <div className="space-y-4">
                  <FileInput
                    id="commercialLicenseFile"
                    name="commercialLicenseFile"
                    label={t("commercialLicenseFile")}
                    onChange={handleFileChange}
                    error={errors.commercialLicenseFile}
                    required={true}
                  />
                  <FileInput
                    id="tourismLicenseFile"
                    name="tourismLicenseFile"
                    label={t("tourismLicenseFile")}
                    onChange={handleFileChange}
                    error={errors.tourismLicenseFile}
                    required={true}
                  />
                  <FileInput
                    id="additionalDocsFile"
                    name="additionalDocsFile"
                    label={t("additionalDocsFile")}
                    onChange={handleFileChange}
                    required={false}
                  />
                </div>
              </FormSection>

              <FormSection title={t("adDetails")} icon={Bullhorn} delay={0.8}>
                <div className="space-y-6">
                  <div>
                    <Label className="flex items-center gap-2 text-gray-700 font-semibold mb-3">
                      {t("serviceType")}
                    </Label>
                    <CheckboxGroup
                      options={serviceOptions}
                      selected={formData.services}
                      onChange={(id) => handleCheckboxChange("services", id)}
                      error={errors.services}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="campaignDuration"
                      className="flex items-center gap-2 text-gray-700 font-semibold"
                    >
                      {t("campaignDuration")}
                    </Label>
                    <Select
                      name="campaignDuration"
                      onValueChange={(value) =>
                        handleSelectChange("campaignDuration", value)
                      }
                      value={formData.campaignDuration}
                    >
                      <SelectTrigger
                        className={`w-full ${
                          isRtl ? "text-right" : "text-left"
                        } ${
                          errors.campaignDuration
                            ? "border-red-500"
                            : "border-gray-300"
                        }`}
                      >
                        <SelectValue placeholder={t("selectDuration")} />
                      </SelectTrigger>
                      <SelectContent>
                        {campaignDurations.map((d) => (
                          <SelectItem key={d} value={d}>
                            {t(d)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.campaignDuration && (
                      <p className="text-red-500 text-sm">
                        {errors.campaignDuration}
                      </p>
                    )}
                  </div>
                  <FormField
                    id="adObjective"
                    name="adObjective"
                    label={t("adObjective")}
                    icon={Bullhorn}
                    value={formData.adObjective}
                    onChange={handleInputChange}
                    placeholder={t("adObjectivePlaceholder")}
                    error={errors.adObjective}
                  />
                </div>
              </FormSection>

              <FormSection
                title={t("declaration")}
                icon={CheckSquare}
                delay={0.9}
              >
                <div className="space-y-4">
                  <div
                    className={`flex items-start gap-2 ${
                      isRtl ? "space-x-reverse" : ""
                    }`}
                  >
                    <Checkbox
                      id="declaration1"
                      name="declaration1"
                      checked={formData.declarations.declaration1}
                      onCheckedChange={() =>
                        handleCheckboxChange("declarations", "declaration1")
                      }
                      className="mt-1"
                    />
                    <Label htmlFor="declaration1" className="text-gray-700">
                      {t("declaration1")}
                    </Label>
                  </div>
                  <div
                    className={`flex items-start gap-2 ${
                      isRtl ? "space-x-reverse" : ""
                    }`}
                  >
                    <Checkbox
                      id="declaration2"
                      name="declaration2"
                      checked={formData.declarations.declaration2}
                      onCheckedChange={() =>
                        handleCheckboxChange("declarations", "declaration2")
                      }
                      className="mt-1"
                    />
                    <Label htmlFor="declaration2" className="text-gray-700">
                      {t("declaration2")}
                    </Label>
                  </div>
                  <div
                    className={`flex items-start gap-2 ${
                      isRtl ? "space-x-reverse" : ""
                    }`}
                  >
                    <Checkbox
                      id="declaration3"
                      name="declaration3"
                      checked={formData.declarations.declaration3}
                      onCheckedChange={() =>
                        handleCheckboxChange("declarations", "declaration3")
                      }
                      className="mt-1"
                    />
                    <Label htmlFor="declaration3" className="text-gray-700">
                      {t("declaration3")}
                    </Label>
                  </div>
                  <div
                    className={`flex items-start gap-2 ${
                      isRtl ? "space-x-reverse" : ""
                    }`}
                  >
                    <Checkbox
                      id="declaration4"
                      name="declaration4"
                      checked={formData.declarations.declaration4}
                      onCheckedChange={() =>
                        handleCheckboxChange("declarations", "declaration4")
                      }
                      className="mt-1"
                    />
                    <Label htmlFor="declaration4" className="text-gray-700">
                      {t("declaration4")}
                    </Label>
                  </div>
                  {errors.declarations && (
                    <p className="text-red-500 text-sm mt-2">
                      {errors.declarations}
                    </p>
                  )}
                </div>
              </FormSection>

              <SubmitButton delay={1.0} isLoading={isSubmitting} />
            </form>
          </motion.div>
        </motion.div>
      </div>
    </>
  );
};

export default AdvertisingForm;
