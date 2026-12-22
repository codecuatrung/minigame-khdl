/**
 * Đồng bộ dữ liệu SQLite lên kho lưu trữ đám mây Vercel Blob (riêng tư)
 * Giúp mọi thiết bị (điện thoại khách, máy Staff, Admin, màn hình TV) luôn
 * nhìn thấy chung 1 nguồn dữ liệu đơn bánh, tồn kho, lượt chơi và bảng vàng
 * dù Vercel Serverless chạy trên nhiều container khác nhau.
 */
import { get, put } from "@vercel/blob";
import { getDatabase } from "../../database/sqlite";
import { logEvent } from "./logger";

const STATE_BLOB_PATH = "huph-live-state-v1.json";
const CURRENT_SNAPSHOT_VERSION = 3;

interface CloudSnapshot {
  version: number;
  updatedAt: number;
  rewards: Array<Record<string, unknown>>;
  submissions: Array<Record<string, unknown>>;
  booth_products: Array<Record<string, unknown>>;
  booth_orders: Array<Record<string, unknown>>;
  audit_logs: Array<Record<string, unknown>>;
}

declare global {
  // eslint-disable-next-line no-var
  var __huphCloudLastPullMs: number | undefined;
  // eslint-disable-next-line no-var
  var __huphCloudVersionTs: number | undefined;
}

export function isCloudSyncEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** Tải bản dữ liệu mới nhất từ Vercel Blob vào SQLite cục bộ trước khi đọc/ghi */
export async function syncFromCloud(force = false): Promise<void> {
  if (!isCloudSyncEnabled()) return;

  const now = Date.now();
  if (
    !force &&
    globalThis.__huphCloudLastPullMs &&
    now - globalThis.__huphCloudLastPullMs < 800
  ) {
    return;
  }

  try {
    const res = await get(STATE_BLOB_PATH, { access: "private" });
    globalThis.__huphCloudLastPullMs = Date.now();
    if (!res || res.statusCode !== 200 || !res.stream) return;

    const rawText = await new Response(res.stream).text();
    if (!rawText) return;
    const snap = JSON.parse(rawText) as CloudSnapshot;
    if (!snap || typeof snap.updatedAt !== "number") return;

    // Bỏ qua nếu container này đã đồng bộ đúng phiên bản mới nhất
    if (
      globalThis.__huphCloudVersionTs &&
      snap.updatedAt <= globalThis.__huphCloudVersionTs
    ) {
      return;
    }

    const db = getDatabase();
    let needsCloudUpgrade = (Number(snap.version) || 1) < CURRENT_SNAPSHOT_VERSION;
    db.exec("BEGIN IMMEDIATE");
    try {
      if (Array.isArray(snap.rewards) && snap.rewards.length > 0) {
        db.exec("DELETE FROM rewards");
        const insR = db.prepare(`
          INSERT OR REPLACE INTO rewards
            (id, tier_name, min_score, name, short_name, description, emoji, stock_total, stock_remaining)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const r of snap.rewards) {
          insR.run(
            String(r.id),
            String(r.tier_name),
            Number(r.min_score),
            String(r.name),
            String(r.short_name),
            String(r.description || ""),
            String(r.emoji || "🎁"),
            Number(r.stock_total),
            Number(r.stock_remaining)
          );
        }
      }

      if (Array.isArray(snap.submissions)) {
        db.exec("DELETE FROM submissions");
        const insS = db.prepare(`
          INSERT OR REPLACE INTO submissions
            (id, code, player_name, student_id, student_id_norm, major_slug, score, total_questions,
             highest_reward_id, unlocked_rewards_json, answers_json, duration_seconds,
             redeemed, redeemed_at, redeemed_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const s of snap.submissions) {
          const sid = String(s.student_id || "");
          insS.run(
            Number(s.id),
            String(s.code),
            String(s.player_name),
            sid,
            String(s.student_id_norm || sid.replace(/\s+/g, "").toUpperCase()),
            String(s.major_slug),
            Number(s.score),
            Number(s.total_questions || 10),
            s.highest_reward_id ? String(s.highest_reward_id) : null,
            String(s.unlocked_rewards_json || "[]"),
            String(s.answers_json || "[]"),
            Number(s.duration_seconds || 0),
            Number(s.redeemed ? 1 : 0),
            s.redeemed_at ? String(s.redeemed_at) : null,
            s.redeemed_by ? String(s.redeemed_by) : null,
            String(s.created_at || "")
          );
        }
      }

      if (Array.isArray(snap.booth_products) && snap.booth_products.length > 0) {
        db.exec("DELETE FROM booth_products");
        const insP = db.prepare(`
          INSERT OR REPLACE INTO booth_products
            (id, name, variant, category, price, stock_total, stock_remaining, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const snapVersion = Number(snap.version) || 1;
        const isLegacyPricing = snapVersion < 2;
        const isLegacyMixPricing = snapVersion < 3;
        for (const p of snap.booth_products) {
          const id = String(p.id);
          const category = String(p.category || "cookie");
          if (category === "combo" || id.startsWith("combo_")) {
            needsCloudUpgrade = true;
            continue;
          }
          let variant = String(p.variant);
          let price = Number(p.price);
          if (isLegacyPricing && price === 20000) {
            if (id.startsWith("crinkle_")) price = 5500;
            else if (id.startsWith("chocochip_")) price = 6000;
          }
          if (isLegacyMixPricing) {
            if (id === "crinkle_mix" && (price === 20000 || price === 5500)) {
              price = 10000;
              variant = "Mix 2 vị Xanh & Đỏ (2 cái)";
            } else if (id === "chocochip_mix" && (price === 20000 || price === 6000)) {
              price = 11000;
              variant = "Mix 2 vị Xanh & Đỏ (2 cái)";
            }
          }
          insP.run(
            id,
            String(p.name),
            variant,
            category,
            price,
            Number(p.stock_total),
            Number(p.stock_remaining),
            Number(p.sort_order || 0)
          );
        }
      }

      if (Array.isArray(snap.booth_orders)) {
        db.exec("DELETE FROM booth_orders");
        const insO = db.prepare(`
          INSERT OR REPLACE INTO booth_orders
            (id, code, customer_name, note, items_json, total_items, total_price,
             status, handled_by, handled_at, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const o of snap.booth_orders) {
          insO.run(
            Number(o.id),
            String(o.code),
            String(o.customer_name || "Khách tại quầy"),
            String(o.note || ""),
            String(o.items_json || "[]"),
            Number(o.total_items || 1),
            Number(o.total_price || 0),
            String(o.status || "pending"),
            o.handled_by ? String(o.handled_by) : null,
            o.handled_at ? String(o.handled_at) : null,
            String(o.created_at || "")
          );
        }
      }

      if (Array.isArray(snap.audit_logs)) {
        db.exec("DELETE FROM audit_logs");
        const insA = db.prepare(`
          INSERT OR REPLACE INTO audit_logs
            (id, actor, actor_role, action, target, detail_json, ip, request_id, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const a of snap.audit_logs) {
          insA.run(
            Number(a.id),
            String(a.actor),
            String(a.actor_role),
            String(a.action),
            String(a.target || ""),
            String(a.detail_json || "{}"),
            String(a.ip || ""),
            String(a.request_id || ""),
            String(a.created_at || "")
          );
        }
      }

      db.exec("COMMIT");
      globalThis.__huphCloudVersionTs = snap.updatedAt;
      if (needsCloudUpgrade) {
        await syncToCloud();
      }
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  } catch (err) {
    // Bỏ qua lỗi lần đầu khi file Blob chưa được khởi tạo
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes("404") && !msg.toLowerCase().includes("not found")) {
      logEvent("warn", "cloud_sync_pull_error", { error: msg });
    }
  }
}

/** Đẩy toàn bộ trạng thái mới nhất từ SQLite lên Vercel Blob sau khi có thay đổi */
export async function syncToCloud(): Promise<void> {
  if (!isCloudSyncEnabled()) return;

  try {
    const db = getDatabase();
    const updatedAt = Date.now();
    const snapshot: CloudSnapshot = {
      version: CURRENT_SNAPSHOT_VERSION,
      updatedAt,
      rewards: db.prepare("SELECT * FROM rewards ORDER BY min_score ASC").all() as Array<
        Record<string, unknown>
      >,
      submissions: db.prepare("SELECT * FROM submissions ORDER BY id ASC").all() as Array<
        Record<string, unknown>
      >,
      booth_products: db
        .prepare("SELECT * FROM booth_products ORDER BY sort_order ASC, id ASC")
        .all() as Array<Record<string, unknown>>,
      booth_orders: db
        .prepare("SELECT * FROM booth_orders ORDER BY id ASC")
        .all() as Array<Record<string, unknown>>,
      audit_logs: db
        .prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 300")
        .all() as Array<Record<string, unknown>>,
    };

    await put(STATE_BLOB_PATH, JSON.stringify(snapshot), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });

    globalThis.__huphCloudVersionTs = updatedAt;
    globalThis.__huphCloudLastPullMs = updatedAt;
  } catch (err) {
    logEvent("warn", "cloud_sync_push_error", {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
