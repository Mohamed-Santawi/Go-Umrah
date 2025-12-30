import React from 'react';

const NetlifyForm = () => (
  <form name="umrah-registration-v2" data-netlify="true" netlify-honeypot="bot-field" hidden>
    <input type="hidden" name="form-name" value="umrah-registration-v2" />
    <input type="text" name="fullName" />
    <input type="text" name="phoneNumber" />
    <input type="email" name="email" />
    <input type="date" name="travelDate" />
    <input type="text" name="programDuration" />
    <input type="text" name="makkahPeriod" />
    <input type="text" name="madinahPeriod" />
    <input type="number" name="adults" />
    <input type="number" name="children" />
    <input type="number" name="infants" />
    <input type="text" name="services" />
    <input type="text" name="hotelTypes" />
    <textarea name="otherServicesText"></textarea>
    <textarea name="otherHotelsText"></textarea>
    <textarea name="notes"></textarea>
  </form>
);

export default NetlifyForm;