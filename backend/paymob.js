const axios = require("axios");

const PAYMOB_API_KEY = process.env.PAYMOB_API_KEY;
const PAYMOB_INTENTION_URL = process.env.PAYMOB_INTENTION_URL;

async function createIntention({
  amount,
  currency,
  orderId,
  customerName,
  customerEmail,
  customerPhone,
}) {
  const payload = {
    amount,
    currency,
    merchant_order_id: orderId,
    customer: {
      first_name: customerName,
      email: customerEmail,
      phone_number: customerPhone,
    },
  };

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${PAYMOB_API_KEY}`,
  };

  const { data } = await axios.post(PAYMOB_INTENTION_URL, payload, { headers });
  return data;
}

module.exports = { createIntention };
