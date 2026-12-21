/**
 * Application Layer: Booth Bakery Inventory & Customer Order Tracking
 * Atomic stock deduction on order creation, Staff/Admin fulfillment,
 * cancellation with automatic stock restoration, and Audit Logging.
 */
import crypto from "crypto";
import { getDatabase, writeAuditLog } from "../../database/sqlite";
import { AppError } from "../infrastructure/http";
import type { AuthUser } from "./authService";

export interface BoothProductDTO {
  id: string;
  name: string;
  variant: string;
  category: string;
  price: number;
  stock_total: number;
  stock_remaining: number;
  sort_order: number;
}

export interface BoothOrderItemDTO {
  productId: string;
  name: string;
  variant: string;
  price: number;
  qty: number;
}

export type BoothOrderStatus = "pending" | "completed" | "cancelled";

export interface BoothOrderDTO {
  id: number;
  code: string;
  customer_name: string;
  note: string;
  items: BoothOrderItemDTO[];
  total_items: number;
  total_price: number;
  status: BoothOrderStatus;
  handled_by: string | null;
  handled_at: string | null;
  created_at: string;
}

function mapProductRow(row: Record<string, unknown>): BoothProductDTO {
  return {
    id: String(row.id),
    name: String(row.name),
    variant: String(row.variant),
    category: String(row.category),
    price: Number(row.price),
    stock_total: Number(row.stock_total),
    stock_remaining: Number(row.stock_remaining),
    sort_order: Number(row.sort_order),
  };
}

function mapOrderRow(row: Record<string, unknown>): BoothOrderDTO {
  let items: BoothOrderItemDTO[] = [];
  try {
    const parsed = JSON.parse(String(row.items_json || "[]"));
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    items = [];
  }
  return {
    id: Number(row.id),
    code: String(row.code),
    customer_name: String(row.customer_name || "Khách tại quầy"),
    note: String(row.note || ""),
    items,
    total_items: Number(row.total_items),
    total_price: Number(row.total_price),
    status: String(row.status) as BoothOrderStatus,
    handled_by: row.handled_by ? String(row.handled_by) : null,
    handled_at: row.handled_at ? String(row.handled_at) : null,
    created_at: String(row.created_at),
  };
}

function generateOrderCode(): string {
  const num = 100 + (crypto.randomBytes(2).readUInt16BE(0) % 900);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const c = chars[crypto.randomBytes(1)[0] % chars.length];
  return `HUPH-BANH-${num}${c}`;
}

export function listBoothProducts(): BoothProductDTO[] {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT * FROM booth_products ORDER BY sort_order ASC, id ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapProductRow);
}

export function createBoothOrder(input: {
  customerName?: string;
  note?: string;
  items: Array<{ productId: string; qty: number }>;
}): { order: BoothOrderDTO; products: BoothProductDTO[] } {
  const db = getDatabase();
  const customerName =
    (input.customerName || "").trim().slice(0, 60) || "Khách tại quầy";
  const note = (input.note || "").trim().slice(0, 160);

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new AppError(
      400,
      "Giỏ hàng trống",
      "Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt bánh."
    );
  }

  // Merge duplicate productIds safely
  const qtyByProduct = new Map<string, number>();
  for (const raw of input.items) {
    const pid = String(raw.productId || "").trim();
    const qty = Math.floor(Number(raw.qty));
    if (!pid || !Number.isFinite(qty) || qty <= 0 || qty > 30) {
      throw new AppError(
        400,
        "Số lượng không hợp lệ",
        "Mỗi sản phẩm phải có số lượng từ 1 đến 30."
      );
    }
    qtyByProduct.set(pid, Math.min(30, (qtyByProduct.get(pid) || 0) + qty));
  }

  let createdId = 0;

  db.exec("BEGIN IMMEDIATE");
  try {
    const resolvedItems: BoothOrderItemDTO[] = [];
    let totalItems = 0;
    let totalPrice = 0;

    for (const [productId, qty] of qtyByProduct.entries()) {
      const row = db
        .prepare("SELECT * FROM booth_products WHERE id = ?")
        .get(productId) as Record<string, unknown> | undefined;
      if (!row) {
        throw new AppError(
          404,
          "Sản phẩm không tồn tại",
          `Không tìm thấy sản phẩm '${productId}' trong gian hàng.`
        );
      }
      const product = mapProductRow(row);
      if (product.stock_remaining < qty) {
        throw new AppError(
          409,
          "Không đủ số lượng bánh",
          `${product.name} (${product.variant}) chỉ còn ${product.stock_remaining} phần.`
        );
      }

      const deducted = db
        .prepare(
          `UPDATE booth_products
           SET stock_remaining = stock_remaining - ?
           WHERE id = ? AND stock_remaining >= ?`
        )
        .run(qty, productId, qty);
      if (!deducted.changes) {
        throw new AppError(
          409,
          "Hết hàng",
          `${product.name} (${product.variant}) vừa hết hàng, bạn vui lòng chọn vị khác nhé.`
        );
      }

      resolvedItems.push({
        productId: product.id,
        name: product.name,
        variant: product.variant,
        price: product.price,
        qty,
      });
      totalItems += qty;
      totalPrice += product.price * qty;
    }

    let code = generateOrderCode();
    while (db.prepare("SELECT 1 FROM booth_orders WHERE code = ?").get(code)) {
      code = generateOrderCode();
    }

    const res = db
      .prepare(
        `INSERT INTO booth_orders
         (code, customer_name, note, items_json, total_items, total_price, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`
      )
      .run(
        code,
        customerName,
        note,
        JSON.stringify(resolvedItems),
        totalItems,
        totalPrice
      );
    createdId = Number(res.lastInsertRowid);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const orderRow = db
    .prepare("SELECT * FROM booth_orders WHERE id = ?")
    .get(createdId) as Record<string, unknown>;

  return {
    order: mapOrderRow(orderRow),
    products: listBoothProducts(),
  };
}

export function getAdminBoothDashboard(statusFilter?: string): {
  summary: {
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    totalItemsSold: number;
  };
  products: BoothProductDTO[];
  orders: BoothOrderDTO[];
} {
  const db = getDatabase();
  const allRows = db
    .prepare("SELECT * FROM booth_orders ORDER BY id DESC LIMIT 300")
    .all() as Array<Record<string, unknown>>;
  const allOrders = allRows.map(mapOrderRow);

  let pendingOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let totalRevenue = 0;
  let totalItemsSold = 0;

  for (const o of allOrders) {
    if (o.status === "pending") pendingOrders++;
    else if (o.status === "completed") completedOrders++;
    else if (o.status === "cancelled") cancelledOrders++;

    if (o.status !== "cancelled") {
      totalRevenue += o.total_price;
      totalItemsSold += o.total_items;
    }
  }

  const orders =
    statusFilter && statusFilter !== "all"
      ? allOrders.filter((o) => o.status === statusFilter)
      : allOrders;

  return {
    summary: {
      totalOrders: allOrders.length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      totalItemsSold,
    },
    products: listBoothProducts(),
    orders,
  };
}

export function updateBoothOrderStatus(
  id: number,
  nextStatus: BoothOrderStatus,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): { order: BoothOrderDTO; stockRestored: boolean } {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM booth_orders WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) {
    throw new AppError(404, "Không tìm thấy đơn hàng", `Đơn hàng #${id} không tồn tại.`);
  }

  const existing = mapOrderRow(row);
  if (existing.status === nextStatus) {
    return { order: existing, stockRestored: false };
  }
  if (existing.status === "cancelled" && nextStatus !== "cancelled") {
    throw new AppError(
      400,
      "Đơn đã hủy",
      "Không thể khôi phục đơn đã hủy & hoàn kho. Hãy tạo đơn mới nếu khách đặt lại."
    );
  }

  let stockRestored = false;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `UPDATE booth_orders
       SET status = ?, handled_by = ?, handled_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(nextStatus, actor.username, existing.id);

    if (nextStatus === "cancelled") {
      const restore = db.prepare(
        `UPDATE booth_products
         SET stock_remaining = MIN(stock_total, stock_remaining + ?)
         WHERE id = ?`
      );
      for (const item of existing.items) {
        restore.run(item.qty, item.productId);
      }
      stockRestored = true;
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: nextStatus === "completed" ? "BOOTH_ORDER_COMPLETED" : "BOOTH_ORDER_CANCELLED",
    target: existing.code,
    detail: {
      previousStatus: existing.status,
      nextStatus,
      totalPrice: existing.total_price,
      stockRestored,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  const updatedRow = db
    .prepare("SELECT * FROM booth_orders WHERE id = ?")
    .get(existing.id) as Record<string, unknown>;
  return { order: mapOrderRow(updatedRow), stockRestored };
}

export function deleteBoothOrder(
  id: number,
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): { deletedId: number; code: string; stockRestored: boolean } {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM booth_orders WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) {
    throw new AppError(404, "Không tìm thấy đơn hàng", `Đơn hàng #${id} không tồn tại.`);
  }

  const existing = mapOrderRow(row);
  let stockRestored = false;

  db.exec("BEGIN IMMEDIATE");
  try {
    if (existing.status === "pending") {
      const restore = db.prepare(
        `UPDATE booth_products
         SET stock_remaining = MIN(stock_total, stock_remaining + ?)
         WHERE id = ?`
      );
      for (const item of existing.items) {
        restore.run(item.qty, item.productId);
      }
      stockRestored = true;
    }
    db.prepare("DELETE FROM booth_orders WHERE id = ?").run(existing.id);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "BOOTH_ORDER_DELETED",
    target: existing.code,
    detail: {
      customerName: existing.customer_name,
      previousStatus: existing.status,
      totalPrice: existing.total_price,
      stockRestored,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  return { deletedId: existing.id, code: existing.code, stockRestored };
}

export function updateBoothProductStock(
  id: string,
  patch: {
    price?: number;
    stockTotal?: number;
    stockRemaining?: number;
  },
  actor: AuthUser,
  meta: { ip: string; requestId: string }
): BoothProductDTO {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM booth_products WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) {
    throw new AppError(404, "Không tìm thấy sản phẩm", `Sản phẩm '${id}' không tồn tại.`);
  }
  const existing = mapProductRow(row);
  const nextPrice =
    patch.price !== undefined
      ? Math.max(0, Math.floor(Number(patch.price)))
      : existing.price;
  if (nextPrice !== existing.price && actor.role !== "admin") {
    throw new AppError(
      403,
      "Không đủ quyền đổi giá",
      "Chỉ tài khoản Admin mới được phép thay đổi giá bán sản phẩm."
    );
  }
  const nextTotal =
    patch.stockTotal !== undefined
      ? Math.max(0, Math.floor(Number(patch.stockTotal)))
      : existing.stock_total;
  const nextRemaining =
    patch.stockRemaining !== undefined
      ? Math.max(0, Math.min(nextTotal, Math.floor(Number(patch.stockRemaining))))
      : Math.min(nextTotal, existing.stock_remaining);

  db.prepare(
    `UPDATE booth_products
     SET price = ?, stock_total = ?, stock_remaining = ?
     WHERE id = ?`
  ).run(nextPrice, nextTotal, nextRemaining, existing.id);

  writeAuditLog({
    actor: actor.username,
    actorRole: actor.role,
    action: "BOOTH_STOCK_UPDATED",
    target: existing.id,
    detail: {
      name: `${existing.name} (${existing.variant})`,
      price: nextPrice,
      stockTotal: nextTotal,
      stockRemaining: nextRemaining,
    },
    ip: meta.ip,
    requestId: meta.requestId,
  });

  const updatedRow = db
    .prepare("SELECT * FROM booth_products WHERE id = ?")
    .get(existing.id) as Record<string, unknown>;
  return mapProductRow(updatedRow);
}
