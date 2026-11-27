const test = require("node:test");
const assert = require("node:assert/strict");
const {
  decodeCursor,
  encodeCursor,
  parseJsonBody,
  parseLimit,
  validateCreateOrder,
  validateUpdateOrder,
  ValidationError,
} = require("../lib/orderValidation");

test("parses regular and base64-encoded JSON request bodies", () => {
  assert.deepEqual(parseJsonBody({ body: '{"customer":"Ada"}' }), {
    customer: "Ada",
  });
  assert.deepEqual(
    parseJsonBody({
      body: Buffer.from('{"customer":"Ada"}').toString("base64"),
      isBase64Encoded: true,
    }),
    { customer: "Ada" }
  );
});

test("rejects malformed or non-object request bodies", () => {
  assert.throws(() => parseJsonBody({ body: "{" }), ValidationError);
  assert.throws(() => parseJsonBody({ body: "[]" }), ValidationError);
});

test("normalizes and totals a valid order", () => {
  assert.deepEqual(
    validateCreateOrder({
      customer: " Ada ",
      items: [{ name: " Tea ", quantity: 2, price: 3.5 }],
    }),
    {
      customer: "Ada",
      items: [{ name: "Tea", quantity: 2, price: 3.5 }],
      totalPrice: 7,
    }
  );
});

test("rejects invalid item values and empty order updates", () => {
  assert.throws(
    () =>
      validateCreateOrder({
        customer: "Ada",
        items: [{ name: "Tea", quantity: 0, price: 3.5 }],
      }),
    ValidationError
  );
  assert.throws(() => validateUpdateOrder({}), ValidationError);
  assert.throws(() => validateUpdateOrder({ status: "SHIPPED" }), ValidationError);
});

test("bounds pagination limits and round-trips cursors", () => {
  const key = {
    id: "order-1",
    customer: "Ada",
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  assert.equal(parseLimit(undefined), 50);
  assert.equal(parseLimit("10"), 10);
  assert.throws(() => parseLimit("101"), ValidationError);
  assert.deepEqual(decodeCursor(encodeCursor(key)), key);
  assert.throws(() => decodeCursor("bad"), ValidationError);
});
