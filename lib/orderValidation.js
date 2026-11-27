class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

function parseJsonBody(event) {
  if (typeof event?.body !== "string" || event.body.length === 0) {
    throw new ValidationError("Request body must be valid JSON");
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    throw new ValidationError("Body must be valid JSON");
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("Body must be a JSON object");
  }

  return body;
}

function validateCustomer(customer) {
  if (typeof customer !== "string" || !customer.trim()) {
    throw new ValidationError("customer is required");
  }

  const normalized = customer.trim();
  if (normalized.length > 50) {
    throw new ValidationError("customer must be 50 characters or fewer");
  }

  return normalized;
}

function validateItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
    throw new ValidationError("items must contain between 1 and 20 items");
  }

  const normalized = items.map((item) => {
    if (
      item === null ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.trim().length > 100 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      typeof item.price !== "number" ||
      !Number.isFinite(item.price) ||
      item.price < 0
    ) {
      throw new ValidationError(
        "each item needs a name, a positive integer quantity, and a non-negative price"
      );
    }

    return {
      name: item.name.trim(),
      quantity: item.quantity,
      price: item.price,
    };
  });

  return normalized;
}

function getTotalPrice(items) {
  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  if (!Number.isFinite(total)) {
    throw new ValidationError("total order price is too large");
  }
  return total;
}

function validateCreateOrder(body) {
  const customer = validateCustomer(body.customer);
  const items = validateItems(body.items);

  return {
    customer,
    items,
    totalPrice: getTotalPrice(items),
  };
}

function validateUpdateOrder(body) {
  const keys = Object.keys(body);
  if (keys.length === 0 || keys.some((key) => !["customer", "items"].includes(key))) {
    throw new ValidationError("provide customer and/or items to update");
  }

  const updates = {};
  if (Object.hasOwn(body, "customer")) {
    updates.customer = validateCustomer(body.customer);
  }
  if (Object.hasOwn(body, "items")) {
    updates.items = validateItems(body.items);
    updates.totalPrice = getTotalPrice(updates.items);
  }

  return updates;
}

function parseLimit(value) {
  if (value === undefined) {
    return 50;
  }

  if (!/^\d+$/.test(value)) {
    throw new ValidationError("limit must be an integer between 1 and 100");
  }

  const limit = Number(value);
  if (limit < 1 || limit > 100) {
    throw new ValidationError("limit must be an integer between 1 and 100");
  }

  return limit;
}

function decodeCursor(cursor) {
  if (cursor === undefined) {
    return undefined;
  }
  if (typeof cursor !== "string" || cursor.length > 4096) {
    throw new ValidationError("cursor is invalid");
  }

  let key;
  try {
    key = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    throw new ValidationError("cursor is invalid");
  }

  if (
    key === null ||
    typeof key !== "object" ||
    Array.isArray(key) ||
    typeof key.id !== "string" ||
    typeof key.customer !== "string" ||
    typeof key.createdAt !== "string"
  ) {
    throw new ValidationError("cursor is invalid");
  }

  return key;
}

function encodeCursor(key) {
  return Buffer.from(JSON.stringify(key)).toString("base64url");
}

module.exports = {
  ValidationError,
  decodeCursor,
  encodeCursor,
  parseJsonBody,
  parseLimit,
  validateCreateOrder,
  validateCustomer,
  validateUpdateOrder,
};
