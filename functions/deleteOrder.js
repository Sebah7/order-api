const { DeleteCommand } = require("@aws-sdk/lib-dynamodb");
const db = require("../lib/db");
const { response } = require("../lib/response");

exports.handler = async (event) => {
  const id = event.pathParameters?.id;
  if (typeof id !== "string" || !id.trim()) {
    return response(400, { message: "Order id is required" });
  }

  try {
    const result = await db.send(
      new DeleteCommand({
        TableName: process.env.ORDERS_TABLE,
        Key: { id },
        ReturnValues: "ALL_OLD",
      })
    );

    if (!result.Attributes) {
      return response(404, { message: "Order not found" });
    }

    return response(200, { id, deleted: true });
  } catch (err) {
    console.error("deleteOrder failed", err);
    return response(500, { message: "Internal server error" });
  }
};