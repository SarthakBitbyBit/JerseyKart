const { createHttpError } = require("./httpError");

function validateEmail(email) {
  return /\S+@\S+\.\S+/.test(email);
}

function validateIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone);
}

function validateIndianPostalCode(postalCode) {
  return /^\d{6}$/.test(postalCode);
}

function validatePaymentMethod(method) {
  return ["COD", "UPI", "RAZORPAY"].includes(method);
}

function validateShippingAddress(address = {}) {
  const requiredFields = [
    "fullName",
    "phone",
    "addressLine1",
    "city",
    "state",
    "postalCode",
    "country"
  ];

  for (const field of requiredFields) {
    if (!address[field]) {
      throw createHttpError(400, `Shipping field '${field}' is required`);
    }
  }

  if (!validateIndianPhone(address.phone)) {
    throw createHttpError(400, "Phone must be a valid 10-digit Indian mobile number");
  }

  if (!validateIndianPostalCode(address.postalCode)) {
    throw createHttpError(400, "Postal code must be a valid 6-digit Indian PIN code");
  }

  if (String(address.country).toLowerCase() !== "india") {
    throw createHttpError(400, "Only shipping within India is supported in this starter backend");
  }
}

module.exports = {
  validateEmail,
  validateIndianPhone,
  validateIndianPostalCode,
  validatePaymentMethod,
  validateShippingAddress
};
