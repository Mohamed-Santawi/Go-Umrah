require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createIntention } = require("./paymob");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/api/paymob/create-intention", async (req, res) => {
  try {
    const { amount, currency, orderId, customerName, customerEmail, customerPhone } = req.body;
    const result = await createIntention({ amount, currency, orderId, customerName, customerEmail, customerPhone });
    res.json(result);
  } catch (err) {
    console.error("Paymob error:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to create payment intention", details: err.response?.data || err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));