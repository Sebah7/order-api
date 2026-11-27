const { PutCommand } = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");
const db = require("../lib/db");
const { response } = require("../lib/response");
const {
  parseJsonBody,
  validateCreateOrder,
  ValidationError,
} = require("../lib/orderValidation");

exports.handler = async (event) => {
  try {
    const body = parseJsonBody(event);
    const { customer, items, totalPrice } = validateCreateOrder(body);
    const now = new Date().toISOString();

    const order = {
      id: randomUUID(),
      customer,
      items,
      totalPrice,
      status: "PENDING",
      createdAt: now,
      modifiedAt: now,
    };

    await db.send(
      new PutCommand({
        TableName: process.env.ORDERS_TABLE,
        Item: order,
        ConditionExpression: "attribute_not_exists(id)",
      })
    );

    return response(201, order);
  } catch (err) {
    if (err instanceof ValidationError) {
      return response(400, { message: err.message });
    }

    console.error("createOrder failed", err);
    return response(500, { message: "Internal server error" });
  }
};