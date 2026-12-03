import { config } from '../../config/index.js';
import { ToolDefinition } from '../types.js';

export function getInventoryToolDefinitions(overrideEnabledTools?: Set<string>): ToolDefinition[] {
  let enabledTools = overrideEnabledTools;
  if (!enabledTools) {
    try {
      enabledTools = config.parseToolConfiguration().enabledTools;
    } catch {
      enabledTools = new Set<string>();
    }
  }

  const isEnabled = (toolName: string) =>
    !enabledTools || enabledTools.size === 0 || enabledTools.has(toolName);

  const hasLookup = isEnabled('inventory_products_lookup');
  const hasProductsGet = isEnabled('inventory_products_get');
  const hasStockByProduct = isEnabled('inventory_stock_get_by_product');
  const hasLocationsGet = isEnabled('system_locations_get');

  const productLookupHint =
    hasLookup && hasProductsGet
      ? 'Use inventory_products_lookup to find the product ID by name (or inventory_products_get with fields if listing products).'
      : hasLookup
        ? 'Use inventory_products_lookup to find the product ID by name.'
        : hasProductsGet
          ? 'Use inventory_products_get to find the product ID.'
          : '';

  const productLookupToolRef = hasLookup
    ? 'inventory_products_lookup'
    : hasProductsGet
      ? 'inventory_products_get'
      : 'product lookup';

  const stockIdLookupHint =
    hasLookup && hasStockByProduct
      ? 'Find stockId via inventory_products_lookup or inventory_stock_get_by_product.'
      : hasLookup
        ? 'Find stockId via inventory_products_lookup.'
        : hasStockByProduct
          ? 'Find stockId via inventory_stock_get_by_product.'
          : '';

  const locationIdLookupHint = hasLocationsGet
    ? 'Use system_locations_get to find the location ID.'
    : '';

  return [
    // Product Management Tools
    {
      name: 'inventory_products_get',
      description:
        '[INVENTORY/PRODUCTS] Get specific fields for all products from your Grocy instance. You must specify which fields to retrieve.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          fields: {
            type: 'array',
            items: {
              type: 'string',
              enum: [
                'id',
                'name',
                'description',
                'product_group_id',
                'active',
                'location_id',
                'shopping_location_id',
                'default_consume_location_id',
                'qu_id_purchase',
                'qu_id_stock',
                'qu_id_consume',
                'qu_id_price',
                'min_stock_amount',
                'due_type',
                'default_best_before_days',
                'default_best_before_days_after_open',
                'default_best_before_days_after_freezing',
                'default_best_before_days_after_thawing',
                'picture_file_name',
                'calories',
                'default_stock_label_type',
                'should_not_be_frozen',
                'treat_opened_as_out_of_stock',
                'move_on_open',
                'disable_open',
                'no_own_stock',
                'cumulate_min_stock_amount_of_sub_products',
                'parent_product_id',
                'quick_consume_amount',
                'hide_on_stock_overview',
              ],
            },
            description:
              'Array of field names to retrieve. For basic lookup use ["id", "name"]. For detailed info include ["id", "name", "description", "active"]. Available fields: id, name, description, product_group_id, active, location_id, shopping_location_id, default_consume_location_id, qu_id_purchase, qu_id_stock, qu_id_consume, qu_id_price, min_stock_amount, due_type, default_best_before_days, default_best_before_days_after_open, default_best_before_days_after_freezing, default_best_before_days_after_thawing, picture_file_name, calories, default_stock_label_type, should_not_be_frozen, treat_opened_as_out_of_stock, move_on_open, disable_open, no_own_stock, cumulate_min_stock_amount_of_sub_products, parent_product_id, quick_consume_amount, hide_on_stock_overview. calories is per stock unit; due_type 1 = best before, 2 = expiration.',
          },
        },
        required: ['fields'],
      },
    },
    {
      name: 'inventory_products_get_groups',
      description: `[INVENTORY/PRODUCTS] **Categories only:** list product groups (taxonomy), not individual products.${
        hasProductsGet
          ? ' For product rows with fields use inventory_products_get.'
          : hasLookup
            ? ' For individual products by name use inventory_products_lookup.'
            : ''
      }`,
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
    {
      name: 'inventory_products_get_price_history',
      description:
        '[INVENTORY/PRODUCTS] Get the price history of a product from your Grocy instance.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to get price history for.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
        },
        required: ['productId'],
      },
    },

    // Stock Management Tools
    {
      name: 'inventory_stock_get_all',
      description:
        '[INVENTORY/STOCK] **Full stock overview**—current stock summary, one aggregated row per product (amount, opened amount, next due date). No stockIds: use inventory_stock_get_by_product for stock entry rows/stockIds. Prefer inventory_stock_get_by_product when the user names one product; prefer inventory_stock_get_by_location when they name one storage place.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          detail: {
            type: 'string',
            enum: ['summary', 'full'],
            description:
              'Response detail level. "summary" (default) returns slim rows (product_id, product_name, amount, amount_opened, unit, location, next_due_date, due_type). Use "full" only when raw Grocy product settings or stock value are needed.',
          },
        },
        required: [],
      },
    },
    {
      name: 'inventory_stock_get_by_product',
      description:
        '[INVENTORY/STOCK] Stock rows for **one product** across locations (needs productId). Use when the user asks how much of a product is on hand or needs stockId for that product—not for everything in a cupboard (use inventory_stock_get_by_location).',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to get stock entries for.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
        },
        required: ['productId'],
      },
    },
    {
      name: 'inventory_stock_get_volatile',
      description:
        '[INVENTORY/STOCK] Get volatile stock information (due products, overdue products, expired products, missing products).',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          dueSoonDays: {
            type: 'number',
            description:
              'Window in days for "due soon" products (Grocy query parameter due_soon_days). Positive integer; defaults to 5 when omitted.',
          },
          detail: {
            type: 'string',
            enum: ['summary', 'full'],
            description:
              'Response detail level for due/overdue/expired rows. "summary" (default) returns slim rows; use "full" only when raw Grocy product settings or stock value are needed.',
          },
        },
        required: [],
      },
    },
    {
      name: 'inventory_stock_get_by_location',
      description:
        '[INVENTORY/STOCK] Everything stocked in **one storage location** (needs locationId from system_locations_get). Returns stock entry rows (id, product_id, product_name, amount, dates, open, note). Use when the user asks what is in the freezer/pantry—not for one named product across sites (use inventory_stock_get_by_product).',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          locationId: {
            type: 'number',
            description: 'ID of the location to get stock for.',
          },
        },
        required: ['locationId'],
      },
    },

    // Stock Transaction Tools
    {
      name: 'inventory_transactions_purchase',
      description: `[INVENTORY/TRANSACTIONS] **Product-level purchase:** add quantity by productId (creates/merges stock). No stockId. Use ${productLookupToolRef}${hasLocationsGet ? ' and system_locations_get' : ''} for IDs.`,
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to purchase.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
          amount: {
            type: 'number',
            description:
              "Amount to purchase in the product's stock unit (e.g., 2 pieces, 1.5 kg, 750 ml). Ensure you know the product's unit before specifying amount.",
          },
          bestBeforeDate: {
            type: 'string',
            description:
              "Best before date in YYYY-MM-DD format. If not provided, will use product's default best before days.",
          },
          price: {
            type: 'number',
            description: 'Price per stock unit (optional)',
          },
          locationId: {
            type: 'number',
            description: `Location ID where the product should be stored.${locationIdLookupHint ? ` ${locationIdLookupHint}` : ''} If not provided, uses product's default location.`,
          },
          note: {
            type: 'string',
            description: 'Optional note for the stock entry',
          },
        },
        required: ['productId', 'amount'],
      },
    },
    {
      name: 'inventory_transactions_consume',
      description: `[INVENTORY/TRANSACTIONS] **Product-level consume:** reduce stock by productId+amount (Grocy picks lots).${
        isEnabled('inventory_stock_entry_consume')
          ? ' If the user refers to a specific package/stock row, use inventory_stock_entry_consume (stockId).'
          : ''
      } Use ${productLookupToolRef} for productId.`,
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to consume.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
          amount: {
            type: 'number',
            description:
              "Amount to consume in the product's stock unit (e.g., 2 pieces, 1.5 kg, 750 ml). Ensure you know the product's unit before specifying amount.",
          },
          spoiled: {
            type: 'boolean',
            description: 'Whether the product was spoiled/wasted (default: false)',
            default: false,
          },
          locationId: {
            type: 'number',
            description: `Location ID to consume from (optional).${locationIdLookupHint ? ` ${locationIdLookupHint}` : ''}`,
          },
        },
        required: ['productId', 'amount'],
      },
    },
    {
      name: 'inventory_transactions_transfer',
      description: `[INVENTORY/TRANSACTIONS] **Product-level transfer:** move amount of a product between locations without choosing a stock row.${
        isEnabled('inventory_stock_entry_transfer')
          ? ' For one specific lot, use inventory_stock_entry_transfer (stockId).'
          : ''
      } Use ${productLookupToolRef}${hasLocationsGet ? ' and system_locations_get' : ''}.`,
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to transfer.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
          amount: {
            type: 'number',
            description:
              "Amount to transfer in the product's stock unit (e.g., 2 pieces, 1.5 kg, 750 ml). Ensure you know the product's unit before specifying amount.",
          },
          fromLocationId: {
            type: 'number',
            description: `Source location ID.${locationIdLookupHint ? ` ${locationIdLookupHint}` : ''}`,
          },
          toLocationId: {
            type: 'number',
            description: `Destination location ID.${locationIdLookupHint ? ` ${locationIdLookupHint}` : ''}`,
          },
        },
        required: ['productId', 'amount', 'fromLocationId', 'toLocationId'],
      },
    },
    {
      name: 'inventory_transactions_adjust',
      description: `[INVENTORY/TRANSACTIONS] Track a product inventory (set current stock amount). Use ${productLookupToolRef} to find the product ID${hasLocationsGet ? ' and system_locations_get to find location IDs' : ''}.`,
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to inventory.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
          newAmount: {
            type: 'number',
            description:
              "The new/correct total amount of stock for this product in the product's stock unit.",
          },
          bestBeforeDate: {
            type: 'string',
            description: 'Best before date in YYYY-MM-DD format for the inventory correction.',
          },
          locationId: {
            type: 'number',
            description: `Location ID for the inventory (optional).${locationIdLookupHint ? ` ${locationIdLookupHint}` : ''}`,
          },
          note: {
            type: 'string',
            description: 'Optional note for the inventory correction',
          },
        },
        required: ['productId', 'newAmount'],
      },
    },
    {
      name: 'inventory_transactions_open',
      description: `[INVENTORY/TRANSACTIONS] **Product-level open:** mark opened/started without a stock row.${
        isEnabled('inventory_stock_entry_open')
          ? ' For one specific package use inventory_stock_entry_open (stockId).'
          : ''
      } Use ${productLookupToolRef} for productId.`,
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to open.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
          amount: {
            type: 'number',
            description:
              "Amount to mark as opened in the product's stock unit (e.g., 1 piece, 0.5 kg). Default: 1",
            default: 1,
          },
        },
        required: ['productId'],
      },
    },
    {
      name: 'inventory_products_lookup',
      description:
        '[INVENTORY/PRODUCTS] Search for products by name using fuzzy matching. Returns up to 5 best matches with stock information and location details.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          productName: {
            type: 'string',
            description:
              'Product name to search for. Uses fuzzy matching to find similar products.',
          },
        },
        required: ['productName'],
      },
    },
    {
      name: 'inventory_products_print_label',
      description: `[INVENTORY/PRODUCTS] Print a Grocycode label for a product. Use ${productLookupToolRef} to find valid productId values.`,
      inputSchema: {
        type: 'object',
        properties: {
          productId: {
            type: 'number',
            description: `ID of the product to print label for.${productLookupHint ? ` ${productLookupHint}` : ''}`,
          },
        },
        required: ['productId'],
      },
    },
    {
      name: 'inventory_stock_entry_print_label',
      description: `[INVENTORY/STOCK] Print a label for a specific stock entry.${stockIdLookupHint ? ` ${stockIdLookupHint}` : ''}`,
      inputSchema: {
        type: 'object',
        properties: {
          stockId: {
            type: 'number',
            description: `ID of the stock entry to print label for.${stockIdLookupHint ? ` ${stockIdLookupHint}` : ''}`,
          },
          productId: {
            type: 'number',
            description:
              'ID of the product that the stock entry belongs to. This is required for validation.',
          },
        },
        required: ['stockId', 'productId'],
      },
    },

    // ==================== GRANULAR STOCK ENTRY OPERATIONS ====================
    {
      name: 'inventory_stock_entry_consume',
      description: `[INVENTORY/STOCK] **Specific stock row (stockId):** consume from one lot.${
        isEnabled('inventory_transactions_consume')
          ? ' If the user only names a product/amount without a particular package, use inventory_transactions_consume instead.'
          : ''
      }${stockIdLookupHint ? ` ${stockIdLookupHint}` : ''}`,
      inputSchema: {
        type: 'object',
        properties: {
          stockId: {
            type: 'number',
            description: 'ID of the specific stock entry to consume from.',
          },
          productId: {
            type: 'number',
            description:
              'ID of the product being consumed. This is required for verification - if you know the stockId, you must know the productId.',
          },
          amount: {
            type: 'number',
            description:
              "Amount to consume in the product's stock unit (e.g., 1 piece, 0.5 kg, 250 ml). Ensure you know the product's stock unit before specifying amount.",
          },
          spoiled: {
            type: 'boolean',
            description: 'Whether the product is spoiled (default: false)',
            default: false,
          },
        },
        required: ['stockId', 'productId', 'amount'],
      },
    },
    {
      name: 'inventory_stock_entry_transfer',
      description: `[INVENTORY/STOCK] **Specific stock row (stockId):** move one lot to another location.${
        isEnabled('inventory_transactions_transfer')
          ? ' For moving an amount of a product without picking a row, use inventory_transactions_transfer.'
          : ''
      }${stockIdLookupHint ? ` ${stockIdLookupHint}` : ''}`,
      inputSchema: {
        type: 'object',
        properties: {
          stockId: {
            type: 'number',
            description: 'ID of the specific stock entry to transfer.',
          },
          productId: {
            type: 'number',
            description:
              'ID of the product being transferred. This is required for verification - if you know the stockId, you must know the productId.',
          },
          amount: {
            type: 'number',
            description:
              "Amount to transfer in the product's stock unit (e.g., 1 piece, 0.5 kg, 250 ml). Ensure you know the product's stock unit before specifying amount.",
          },
          locationIdTo: {
            type: 'number',
            description: 'ID of the destination location.',
          },
        },
        required: ['stockId', 'productId', 'amount', 'locationIdTo'],
      },
    },
    {
      name: 'inventory_stock_entry_open',
      description: `[INVENTORY/STOCK] **Specific stock row (stockId):** mark one opened package.${
        isEnabled('inventory_transactions_open')
          ? ' For product-level open without a row, use inventory_transactions_open.'
          : ''
      }${stockIdLookupHint ? ` ${stockIdLookupHint}` : ''}`,
      inputSchema: {
        type: 'object',
        properties: {
          stockId: {
            type: 'number',
            description: 'ID of the specific stock entry to mark as opened.',
          },
          productId: {
            type: 'number',
            description:
              'ID of the product being opened. This is required for verification - if you know the stockId, you must know the productId.',
          },
          amount: {
            type: 'number',
            description:
              "Amount to mark as opened in the product's stock unit (e.g., 1 piece, 0.5 kg, 200 ml). Ensure you know the product's stock unit before specifying amount.",
          },
        },
        required: ['stockId', 'productId', 'amount'],
      },
    },
  ];
}

export const inventoryToolDefinitions: ToolDefinition[] = getInventoryToolDefinitions();
