const { GetCommand } = require("@aws-sdk/lib-dynamodb");
const db = require("../lib/db");
const { response } = require("../lib/response");

exports.handler = async (event) => {
  const id = event.pathParameters?.id;
  if (typeof id !== "string" || !id.trim()) {
    return response(400, { message: "Order id is required" });
  }

  try {
    const result = await db.send(
      new GetCommand({
        TableName: process.env.ORDERS_TABLE,
        Key: { id },
      })
    );

    if (!result.Item) {
      return response(404, { message: "Order not found" });
    }

    return response(200, result.Item);
  } catch (err) {
    console.error("getOrder failed", err);
    return response(500, { message: "Internal server error" });
  }
};