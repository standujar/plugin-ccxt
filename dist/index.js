// src/actions/checkbalance.ts
import {
  composeContext,
  elizaLogger,
  generateObject
} from "@elizaos/core";
import ccxt from "ccxt";
import {
  ModelClass
} from "@elizaos/core";

// src/templates/getexchnageandasset.ts
var getExchangeAssetTemplate = `
Extract the following parameters:
- **exchange** (string): The exchange name (e.g., "binance", "coinbasepro").
- **asset** (string): The asset symbol(s) (e.g., "BTC","ETH).

Provide the values in the following JSON format:

\`\`\`json
{
    "exchange": "<exchange>",
    "asset": "<asset>"
}
\`\`\`

### **Example Requests & Responses:**

#### **Example request:**  
*"Get Bitcoin price from Binance."*  
**Example response:**  
\`\`\`json
{
    "exchange": "binance",
    "asset": "BTC"
}
\`\`\`

#### **Example request:**  
*"Show me ETH from Coinbase."*  
**Example response:**  
\`\`\`json
{
    "exchange": "coinbase",
    "asset": "ETH"
}
\`\`\`

Here are the recent user messages for context:
{{recentMessages}}

If the request is related to exchange and asset data, extract the parameters and return a JSON object. Otherwise, respond with null.
`;

// src/Schemas/exchnageandassetSchema.ts
import { z } from "zod";
var GetExchangeAssetSchema = z.object({
  exchange: z.string().toLowerCase(),
  // Ensures exchange names match CCXT's lowercase format
  asset: z.string()
  // Allows only a single asset (e.g., "BTC", "ETH")
});

// src/actions/checkbalance.ts
var isGetExchangeandAsset = (obj) => {
  return GetExchangeAssetSchema.safeParse(obj).success;
};
var checkbalance = {
  name: "checkbalance",
  similes: ["CHECK_BALANCE", "CHECK_ASSET_BALANCE", "BALANCE"],
  description: "The action will check the balance of a specified asset on the chosen exchange.",
  validate: async (runtime, message) => {
    return true;
  },
  handler: async (runtime, message, state, _options, callback) => {
    try {
      let currentState = state;
      if (!currentState) {
        currentState = await runtime.composeState(message);
      } else {
        currentState = await runtime.updateRecentMessageState(
          currentState
        );
      }
      elizaLogger.log("Composing price context...");
      const ExchnageandAsset = composeContext({
        state: currentState,
        template: getExchangeAssetTemplate
      });
      elizaLogger.log("Generating content from template...");
      const result = await generateObject({
        runtime,
        context: ExchnageandAsset,
        modelClass: ModelClass.SMALL,
        schema: GetExchangeAssetSchema
      });
      if (!isGetExchangeandAsset(result.object)) {
        callback(
          {
            text: `Somethig went wrong. Please try again.`
          },
          []
        );
        return false;
      }
      const content = result.object;
      console.log(content);
      if (content.exchange == void 0 || content.asset == void 0 || content.exchange == "" || content.asset == "") {
        callback(
          {
            text: `Please provide the exchange and asset to check the balance.`
          },
          []
        );
        return false;
      }
      elizaLogger.log("Generated content:", content);
      if (!ccxt.exchanges.includes(content.exchange)) {
        throw new Error(
          `Exchange ${content.exchange} is not supported.`
        );
      }
      const apiKey = process.env["CCXT_" + content.exchange.toUpperCase() + "_API_KEY"];
      const secret = process.env["CCXT_" + content.exchange.toUpperCase() + "_API_SECRET"];
      console.log(apiKey, secret);
      if (!apiKey || !secret) {
        throw new Error(
          `Missing API credentials for ${content.exchange}. Check environment variables.`
        );
      }
      const exchange = new ccxt[content.exchange]({
        apiKey: process.env["CCXT_" + content.exchange.toUpperCase() + "_API_KEY"],
        secret: process.env["CCXT_" + content.exchange.toUpperCase() + "_API_SECRET"]
      });
      await exchange.loadMarkets();
      const balance = await exchange.fetchBalance();
      console.log(balance);
      if (balance.total[content.asset]) {
        callback(
          {
            text: `Your balance for ${content.asset} is ${balance.total[content.asset]}.`
          },
          []
        );
      } else {
        callback(
          {
            text: `You don't have any ${content.asset} in your account.`
          },
          []
        );
      }
      return;
    } catch (error) {
      callback(
        {
          text: error.message
        },
        []
      );
      return;
    }
  },
  examples: [
    [
      {
        user: "{{user1}}",
        content: {
          text: "Can you check my BTC balance on Binance?"
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Sure, let me check your BTC balance on Binance.",
          action: "checkbalance"
        }
      }
    ],
    [
      {
        user: "{{user1}}",
        content: {
          text: "What's my Ethereum balance on Coinbase?"
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Let me check your Ethereum balance on Coinbase.",
          action: "checkbalance"
        }
      }
    ],
    [
      {
        user: "{{user1}}",
        content: {
          text: "Can you tell me how much Litecoin I have on Kraken?"
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Checking your Litecoin balance on Kraken now.",
          action: "checkbalance"
        }
      }
    ],
    [
      {
        user: "{{user1}}",
        content: {
          text: "Do I have any Dogecoin on KuCoin?"
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Let me see if you have any Dogecoin on KuCoin.",
          action: "checkbalance"
        }
      }
    ]
  ]
};

// src/actions/placeorder.ts
import {
  composeContext as composeContext2,
  elizaLogger as elizaLogger2,
  generateObject as generateObject2
} from "@elizaos/core";
import ccxt2 from "ccxt";
import {
  ModelClass as ModelClass2
} from "@elizaos/core";

// src/templates/placeordertemplate.ts
var placeOrderTemplate = `
Extract the following parameters:
- **exchange** (string): The exchange name (e.g., "binance", "coinbasepro").
- **symbol** (string): The trading pair (e.g., "BTC/USDT").
- **orderType** (string): Order type, either "market" or "limit".
- **side** (string): Order direction, either "buy" or "sell".
- **amount** (number): The quantity of the asset to buy/sell.
- **price** (number, optional): Required for "limit" orders, ignored for "market" orders.

Provide the values in the following JSON format:

\`\`\`json
{
    "exchange": "<exchange>",
    "symbol": "<symbol>",
    "orderType": "<market | limit>",
    "side": "<buy | sell>",
    "amount": <number>,
    "price": <number (only for limit orders)>
}
\`\`\`

### **Example Requests & Responses:**

#### **Example request:**  
*"Buy 0.01 BTC on Binance at market price."*  
**Example response:**  
\`\`\`json
{
    "exchange": "binance",
    "symbol": "BTC/USDT",
    "orderType": "market",
    "side": "buy",
    "amount": 0.01
}
\`\`\`

#### **Example request:**  
*"Sell 2 ETH on Coinbase at market price."*  
**Example response:**  
\`\`\`json
{
    "exchange": "coinbasepro",
    "symbol": "ETH/USDT",
    "orderType": "market",
    "side": "sell",
    "amount": 2
}
\`\`\`

#### **Example request:**  
*"Buy 0.5 BTC on Binance at $29,000."*  
**Example response:**  
\`\`\`json
{
    "exchange": "binance",
    "symbol": "BTC/USDT",
    "orderType": "limit",
    "side": "buy",
    "amount": 0.5,
    "price": 29000
}
\`\`\`

#### **Example request:**  
*"Sell 3 LTC on Kraken at $120."*  
**Example response:**  
\`\`\`json
{
    "exchange": "kraken",
    "symbol": "LTC/USDT",
    "orderType": "limit",
    "side": "sell",
    "amount": 3,
    "price": 120
}
\`\`\`

Here are the recent user messages for context:
{{recentMessages}}

If the request is related to placing an order, extract the parameters and return a JSON object. Otherwise, respond with null.
`;

// src/Schemas/placeorderschema.ts
import { z as z2 } from "zod";
var PlaceOrderSchema = z2.object({
  exchange: z2.string().toLowerCase(),
  // Ensures exchange names match CCXT's lowercase format
  symbol: z2.string(),
  // Trading pair (e.g., "BTC/USDT", "ETH/USD")
  orderType: z2.enum(["market", "limit"]),
  // Only market or limit orders
  side: z2.enum(["buy", "sell"]),
  // Ensures order side is either "buy" or "sell"
  amount: z2.number().positive(),
  // Amount must be positive
  price: z2.number().positive().optional()
  // Required for limit orders, optional for market orders
});

// src/actions/placeorder.ts
var isPlaceOrderobj = (obj) => {
  return PlaceOrderSchema.safeParse(obj).success;
};
var placeorder = {
  name: "placeorder",
  similes: [
    "MAKE_ORDER",
    "PLACE_ORDER",
    "BUY_ASSET",
    "SELL_ASSET",
    "TRADE",
    "TRADE_ASSET"
  ],
  description: "The action will place a market or limit order to buy or sell a specified asset on the chosen exchange.",
  validate: async (runtime, message) => {
    return true;
  },
  handler: async (runtime, message, state, _options, callback) => {
    try {
      let currentState = state;
      if (!currentState) {
        currentState = await runtime.composeState(message);
      } else {
        currentState = await runtime.updateRecentMessageState(
          currentState
        );
      }
      elizaLogger2.log("Composing order context...");
      const ExchnageandAsset = composeContext2({
        state: currentState,
        template: placeOrderTemplate
      });
      elizaLogger2.log("Generating content from template...");
      const result = await generateObject2({
        runtime,
        context: ExchnageandAsset,
        modelClass: ModelClass2.SMALL,
        schema: PlaceOrderSchema
      });
      if (!isPlaceOrderobj(result.object)) {
        callback(
          {
            text: `Somethig went wrong. Please try again.`
          },
          []
        );
        return false;
      }
      const content = result.object;
      console.log(content);
      elizaLogger2.log("Generated content:", content);
      const { exchange, symbol, orderType, side, amount, price } = content;
      if (![exchange, symbol, orderType, side, amount, price].every((value) => value !== null && value !== void 0 && value !== "")) {
        throw new Error("Please provide all required parameters.");
      }
      if (!ccxt2.exchanges.includes(exchange)) {
        throw new Error(`Exchange "${exchange}" is not supported.`);
      }
      const apiKey = process.env["CCXT_" + content.exchange.toUpperCase() + "_API_KEY"];
      const secret = process.env["CCXT_" + content.exchange.toUpperCase() + "_API_SECRET"];
      console.log(apiKey, secret);
      if (!apiKey || !secret) {
        throw new Error(
          `Missing API credentials for ${content.exchange}. Check environment variables.`
        );
      }
      const exchangeInstance = new ccxt2[exchange]({
        apiKey: process.env[`CCXT_${exchange.toUpperCase()}_API_KEY`],
        secret: process.env[`CCXT_${exchange.toUpperCase()}_API_SECRET`]
        // enableRateLimit: true,
      });
      await exchangeInstance.loadMarkets();
      if (!exchangeInstance.markets[symbol]) {
        throw new Error(
          `Trading pair "${symbol}" is NOT available on ${exchange}.`
        );
      }
      const validOrderTypes = ["market", "limit"];
      if (!validOrderTypes.includes(orderType)) {
        throw new Error(
          `Invalid order type "${orderType}". Must be "market" or "limit".`
        );
      }
      const validSides = ["buy", "sell"];
      if (!validSides.includes(side)) {
        throw new Error(
          `Invalid order side "${side}". Must be "buy" or "sell".`
        );
      }
      if (amount <= 0) {
        throw new Error("Order amount must be greater than 0.");
      }
      if (orderType === "limit" && (price === void 0 || price <= 0)) {
        throw new Error(
          "Limit orders require a valid price greater than 0."
        );
      }
      const [base, quote] = symbol.split("/");
      if (side === "buy") {
        const balance = await exchangeInstance.fetchBalance();
        const availableBalance = balance.total[quote] || 0;
        const ticker = await exchangeInstance.fetchTicker(symbol);
        const requiredBalance = orderType === "market" ? amount * ticker.last : amount * price;
        if (availableBalance < requiredBalance) {
          throw new Error(
            `Insufficient ${quote} balance. Required: ${requiredBalance}, Available: ${availableBalance}`
          );
        }
      }
      if (side === "sell") {
        const balance = await exchangeInstance.fetchBalance();
        const availableBalance = balance.total[base] || 0;
        if (availableBalance < amount) {
          throw new Error(
            `Insufficient ${base} balance. Required: ${amount}, Available: ${availableBalance}`
          );
        }
      }
      const orderParams = {
        symbol,
        type: orderType,
        side,
        amount
      };
      if (orderType === "limit") {
        orderParams.price = price;
      }
      const order = await exchangeInstance.createOrder(
        orderParams.symbol,
        orderParams.type,
        orderParams.side,
        orderParams.amount,
        orderParams.price
      );
      if (order) {
        callback(
          {
            text: `
\u2705 Order Placed Successfully  

\u{1F4CC} **Order Details:**  
- **Symbol:** ${order.symbol}  
- **Order ID:** ${order.id}  
- **Order Type:** ${order.type}  
- **Side:** ${order.side.toUpperCase()}  
- **Status:** ${order.status.toUpperCase()}  

\u{1F4B0} **Price:** ${order.price.toLocaleString()} USDT  
\u{1F4CA} **Amount:** ${order.amount} BTC  
\u{1F4B5} **Total Cost:** ${order.cost.toFixed(2)} USDT  

Thank you for trading! \u{1F680}  
`
          },
          []
        );
      } else {
        callback(
          {
            text: `Order failed. Please try again.`
          },
          []
        );
      }
      console.log("\u2705 Order placed successfully:", order);
      return order;
    } catch (error) {
      callback(
        {
          text: error.message
        },
        []
      );
      return;
    }
  },
  examples: [
    [
      {
        user: "{{user1}}",
        content: {
          text: "Buy 0.05 BTC on Binance at market price."
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Placing a market buy order for 0.05 BTC on Binance.",
          action: "placeorder"
        }
      }
    ],
    [
      {
        user: "{{user1}}",
        content: {
          text: "Sell 2 ETH on Coinbase at $3,000."
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Placing a limit sell order for 2 ETH at $3,000 on Coinbase.",
          action: "placeorder"
        }
      }
    ],
    [
      {
        user: "{{user1}}",
        content: {
          text: "Can you place a market order to sell 5 LTC on Kraken?"
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Placing a market sell order for 5 LTC on Kraken.",
          action: "placeorder"
        }
      }
    ],
    [
      {
        user: "{{user1}}",
        content: {
          text: "Buy 1000 DOGE on KuCoin at $0.08."
        }
      },
      {
        user: "{{user2}}",
        content: {
          text: "Placing a limit buy order for 1000 DOGE at $0.08 on KuCoin.",
          action: "placeorder"
        }
      }
    ]
  ]
};

// src/actions/getspatialarbitrageopprtunityopportunity.ts
import {
  composeContext as composeContext3,
  elizaLogger as elizaLogger3,
  generateObject as generateObject3
} from "@elizaos/core";
import ccxt3 from "ccxt";
import {
  ModelClass as ModelClass3
} from "@elizaos/core";

// src/templates/getspatialarbitrageopportunity.ts
var getArbitrageOpportunityTemplate = `
Extract the following parameters:

- **asset** (string): The asset symbol (e.g., "BTC", "ETH").

Provide the values in the following JSON format:

\`\`\`json
{
    "asset": "<asset>"
}
\`\`\`

### **Example Requests & Responses:**

#### **Example request:**  
*"Find the best arbitrage opportunity for Bitcoin."*  
**Example response:**  
\`\`\`json
{
    "asset": "BTC"
}
\`\`\`

#### **Example request:**  
*"Look for arbitrage on ETH."*  
**Example response:**  
\`\`\`json
{
    "asset": "ETH"
}
\`\`\`

#### **Example request:**  
*"Tell me if there are any price differences for Dogecoin."*  
**Example response:**  
\`\`\`json
{
    "asset": "DOGE"
}
\`\`\`

Here are the recent user messages for context:  
{{recentMessages}}

If the request is related to finding arbitrage opportunities, extract the asset parameter and return a JSON object. Otherwise, respond with null.
`;

// src/Schemas/arbitrageopportunitySchema.ts
import { z as z3 } from "zod";
var GetArbitrageOpportunitySchema = z3.object({
  asset: z3.string()
  // Ensures only a single asset (e.g., "BTC", "ETH")
  // exchanges: z.array(z.string().toLowerCase()) // Ensures exchange names are lowercase and in an array
});

// src/actions/getspatialarbitrageopprtunityopportunity.ts
var isArbitrageObj = (obj) => {
  return GetArbitrageOpportunitySchema.safeParse(obj).success;
};
async function getBestArbitrage(asset) {
  const exchanges = ccxt3.exchanges.filter(
    (id) => process.env[`CCXT_${id.toUpperCase()}_API_KEY`] && process.env[`CCXT_${id.toUpperCase()}_API_SECRET`]
  );
  if (exchanges.length < 2) {
    return { error: "At least two configured exchanges are required for arbitrage." };
  }
  const prices = {};
  for (const id of exchanges) {
    try {
      const exchange = new ccxt3[id]({
        apiKey: process.env[`CCXT_${id.toUpperCase()}_API_KEY`],
        secret: process.env[`CCXT_${id.toUpperCase()}_API_SECRET`]
      });
      const ticker = await exchange.fetchTicker(`${asset}/USDT`);
      prices[id] = ticker.last;
    } catch (error) {
      console.error(`\u26A0\uFE0F Failed to fetch price from ${id}:`, error);
    }
  }
  if (Object.keys(prices).length < 2) {
    return { message: "Insufficient price data for arbitrage." };
  }
  const [minEx, minPrice] = Object.entries(prices).reduce((a, b) => a[1] < b[1] ? a : b);
  const [maxEx, maxPrice] = Object.entries(prices).reduce((a, b) => a[1] > b[1] ? a : b);
  return minPrice < maxPrice ? { buyFrom: minEx, sellOn: maxEx, buyPrice: minPrice, sellPrice: maxPrice, profit: `${((maxPrice - minPrice) / minPrice * 100).toFixed(2)}%` } : { message: "No arbitrage opportunity found." };
}
async function replyWithArbitrage(asset) {
  const result = await getBestArbitrage(asset);
  if ("error" in result) {
    return `\u274C ${result.error}`;
  } else if ("message" in result) {
    return `\u2139\uFE0F ${result.message}`;
  } else {
    return `\u{1F4B0} **Arbitrage Opportunity Found!**  
        - **Buy From:** ${result.buyFrom} at **$${result.buyPrice}**  
        - **Sell On:** ${result.sellOn} at **$${result.sellPrice}**  
        - **Potential Profit:** ${result.profit}`;
  }
}
var getarbitrageopportunity = {
  name: "getarbitrageopportunity",
  similes: ["GET_ARBITRAGE_OPPORTUNITY", "ARBITRAGE_OPPORTUNITY"],
  description: "The action will find the best arbitrage opportunity for a specified asset across all configured exchanges.",
  validate: async (runtime, message) => {
    return true;
  },
  handler: async (runtime, message, state, _options, callback) => {
    try {
      let currentState = state;
      if (!currentState) {
        currentState = await runtime.composeState(message);
      } else {
        currentState = await runtime.updateRecentMessageState(
          currentState
        );
      }
      elizaLogger3.log("Composing price context...");
      const Arbitrageopportunity = composeContext3({
        state: currentState,
        template: getArbitrageOpportunityTemplate
      });
      elizaLogger3.log("Generating content from template...");
      const result = await generateObject3({
        runtime,
        context: Arbitrageopportunity,
        modelClass: ModelClass3.SMALL,
        schema: GetArbitrageOpportunitySchema
      });
      if (!isArbitrageObj(result.object)) {
        callback(
          {
            text: `Somethig went wrong. Please try again.`
          },
          []
        );
        return false;
      }
      const content = result.object;
      console.log(content);
      if (content.asset == void 0 || content.asset == "") {
        callback(
          {
            text: `Please provide the asset to check the arbitrage opportunity.`
          },
          []
        );
        return false;
      }
      callback(
        {
          text: "\u{1F504} Searching for arbitrage opportunity..."
        },
        []
      );
      elizaLogger3.log("Generated content:", content);
      const response = await replyWithArbitrage(content.asset);
      callback(
        {
          text: response
        },
        []
      );
      return;
    } catch (error) {
      callback(
        {
          text: "Something went wrong try again later"
        },
        []
      );
      console.error("Error fetching balance:", error);
    }
  },
  examples: [
    [
      {
        "user": "{{user1}}",
        "content": {
          "text": "Find the best arbitrage opportunity for BTC."
        }
      },
      {
        "user": "{{user2}}",
        "content": {
          "text": "Checking for BTC arbitrage opportunities across all exchanges.",
          "action": "getarbitrageopportunity"
        }
      }
    ],
    [
      {
        "user": "{{user1}}",
        "content": {
          "text": "Are there any price differences for Ethereum?"
        }
      },
      {
        "user": "{{user2}}",
        "content": {
          "text": "Scanning exchanges for Ethereum price variations.",
          "action": "getarbitrageopportunity"
        }
      }
    ],
    [
      {
        "user": "{{user1}}",
        "content": {
          "text": "Can I profit from arbitrage on Dogecoin?"
        }
      },
      {
        "user": "{{user2}}",
        "content": {
          "text": "Analyzing Dogecoin prices across exchanges for arbitrage potential.",
          "action": "getarbitrageopportunity"
        }
      }
    ],
    [
      {
        "user": "{{user1}}",
        "content": {
          "text": "Check if USDT has arbitrage opportunities."
        }
      },
      {
        "user": "{{user2}}",
        "content": {
          "text": "Looking for USDT arbitrage opportunities across exchanges.",
          "action": "getarbitrageopportunity"
        }
      }
    ],
    [
      {
        "user": "{{user1}}",
        "content": {
          "text": "Where can I buy SOL cheap and sell for a profit?"
        }
      },
      {
        "user": "{{user2}}",
        "content": {
          "text": "Finding the best buy and sell prices for SOL across exchanges.",
          "action": "getarbitrageopportunity"
        }
      }
    ]
  ]
};

// src/index.ts
var ccxtplugin = {
  name: "ccxtplugin",
  description: "The plugin can get arbitrage opportunity, place order and check balance",
  actions: [getarbitrageopportunity, placeorder, checkbalance],
  providers: [],
  evaluators: []
};
var index_default = ccxtplugin;
export {
  ccxtplugin,
  index_default as default
};
//# sourceMappingURL=index.js.map