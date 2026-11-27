const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
const db = require("../lib/db");
const { response } = require("../lib/response");
const {
  decodeCursor,
  encodeCursor,
  parseLimit,
  validateCustomer,
  ValidationError,
} = require("../lib/orderValidation");

exports.handler = async (event) => {
  try {
    const query = event.queryStringParameters || {};
    const customer = validateCustomer(query.customer);
    const limit = parseLimit(query.limit);
    const exclusiveStartKey = decodeCursor(query.cursor);

    const result = await db.send(
      new QueryCommand({
        TableName: process.env.ORDERS_TABLE,
        IndexName: "customer-index",
        KeyConditionExpression: "#customer = :customer",
        ExpressionAttributeNames: {
          "#customer": "customer",
        },
        ExpressionAttributeValues: {
          ":customer": customer,
        },
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey,
        ScanIndexForward: false,
      })
    );

    return response(200, {
      items: result.Items || [],
      nextCursor: result.LastEvaluatedKey
        ? encodeCursor(result.LastEvaluatedKey)
        : null,
    });
  } catch (err) {
    if (err instanceof ValidationError) {
      return response(400, { message: err.message });
    }

    console.error("listOrders failed", err);
    return response(500, { message: "Internal server error" });
  }
};