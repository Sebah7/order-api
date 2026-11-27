const { UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const db = require("../lib/db");
const { response } = require("../lib/response");
const {
  parseJsonBody,
  validateUpdateOrder,
  ValidationError,
} = require("../lib/orderValidation");

exports.handler = async (event) => {
  const id = event.pathParameters?.id;
  if (typeof id !== "string" || !id.trim()) {
    return response(400, { message: "Order id is required" });
  }

  try {
    const updates = validateUpdateOrder(parseJsonBody(event));
    const names = {
      "#id": "id",
      "#modifiedAt": "modifiedAt",
    };
    const values = {
      ":modifiedAt": new Date().toISOString(),
    };
    const assignments = ["#modifiedAt = :modifiedAt"];

    if (Object.hasOwn(updates, "customer")) {
      names["#customer"] = "customer";
      values[":customer"] = updates.customer;
      assignments.push("#customer = :customer");
    }

    if (Object.hasOwn(updates, "items")) {
      names["#items"] = "items";
      names["#totalPrice"] = "totalPrice";
      values[":items"] = updates.items;
      values[":totalPrice"] = updates.totalPrice;
      assignments.push("#items = :items", "#totalPrice = :totalPrice");
    }

    const result = await db.send(
      new UpdateCommand({
        TableName: process.env.ORDERS_TABLE,
        Key: { id },
        UpdateExpression: `SET ${assignments.join(", ")}`,
        ConditionExpression: "attribute_exists(#id)",
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: "ALL_NEW",
      })
    );

    return response(200, result.Attributes);
  } catch (err) {
    if (err instanceof ValidationError) {
      return response(400, { message: err.message });
    }
    if (err.name === "ConditionalCheckFailedException") {
      return response(404, { message: "Order not found" });
    }

    console.error("updateOrder failed", err);
    return response(500, { message: "Internal server error" });
  }
};