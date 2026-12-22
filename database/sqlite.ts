/**
 * Production SQLite Infrastructure with:
 * - Versioned schema migrations (`schema_migrations`)
 * - WAL mode, foreign keys, busy_timeout
 * - Automatic idempotent seeding of HUPH questions, 3 reward tiers, and default RBAC accounts
 * - Health probe helper and full JSON backup export
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import questionsData from "./seeds/questions.json" with { type: "json" };
import { REWARD_TIERS } from "./seeds/rewards";
import { APP_CONFIG } from "../backend/infrastructure/config";
import { hashPassword, verifyPassword } from "../backend/infrastructure/security";

export interface Migration {
  version: number;
  name: string;
  sql?: string;
  apply?: (db: DatabaseSync) => void;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: "initial_quiz_rewards_submissions",
    sql: `
      CREATE TABLE IF NOT EXISTS questions (
        id TEXT PRIMARY KEY,
        major_slug TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        question TEXT NOT NULL,
        options_json TEXT NOT NULL,
        correct_index INTEGER NOT NULL,
        explanation TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_questions_major
        ON questions(major_slug, sort_order);

      CREATE TABLE IF NOT EXISTS rewards (
        id TEXT PRIMARY KEY,
        tier_name TEXT NOT NULL,
        min_score INTEGER NOT NULL,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL,
        description TEXT NOT NULL,
        emoji TEXT NOT NULL,
        stock_total INTEGER NOT NULL,
        stock_remaining INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        player_name TEXT NOT NULL,
        student_id TEXT NOT NULL,
        student_id_norm TEXT NOT NULL,
        major_slug TEXT NOT NULL,
        score INTEGER NOT NULL,
        total_questions INTEGER NOT NULL DEFAULT 10,
        highest_reward_id TEXT,
        unlocked_rewards_json TEXT NOT NULL,
        answers_json TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        redeemed INTEGER NOT NULL DEFAULT 0,
        redeemed_at TEXT,
        redeemed_by TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_submissions_code ON submissions(code);
      CREATE INDEX IF NOT EXISTS idx_submissions_student_norm ON submissions(student_id_norm);
      CREATE INDEX IF NOT EXISTS idx_submissions_major ON submissions(major_slug);
    `,
  },
  {
    version: 2,
    name: "rbac_users_refresh_tokens_audit_logs",
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin', 'staff', 'viewer')),
        password_hash TEXT NOT NULL,
        token_version INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        last_login_at TEXT
      );

      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT UNIQUE NOT NULL,
        expires_at INTEGER NOT NULL,
        revoked INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        detail_json TEXT NOT NULL DEFAULT '{}',
        ip TEXT NOT NULL DEFAULT '127.0.0.1',
        request_id TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
    `,
  },
  {
    version: 3,
    name: "difficulty_and_three_mystery_rewards",
    sql: `
      ALTER TABLE questions ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'easy'
        CHECK (difficulty IN ('easy', 'medium', 'hard'));
      CREATE TABLE rewards_before_v3 AS SELECT * FROM rewards;
    `,
    apply: migrateQuiz,
  },
  {
    version: 4,
    name: "practical_christmas_final_questions",
    apply(db) {
      // Keep the IDs and answer positions stable for ongoing games. Respect BTC edits.
      const update = db.prepare(`
        UPDATE questions
           SET question = ?, options_json = ?, correct_index = ?, explanation = ?
         WHERE id = ? AND difficulty = 'hard'
           AND id NOT IN (SELECT target FROM audit_logs WHERE action = 'QUESTION_UPDATED')
      `);
      for (const list of Object.values(questionsData)) {
        for (const q of list) {
          if (q.difficulty === "hard") {
            update.run(q.question, JSON.stringify(q.options), q.correctIndex, q.explanation, q.id);
          }
        }
      }
    },
  },
  {
    version: 5,
    name: "update_default_reward_stocks",
    apply(db) {
      // Sync default reward stocks (60, 30, 10) on existing databases unless BTC manually edited them.
      const edited = new Set(
        (
          db
            .prepare("SELECT target FROM audit_logs WHERE action = 'REWARD_STOCK_UPDATED'")
            .all() as Array<{ target: string }>
        ).map((r) => r.target)
      );
      const getRow = db.prepare("SELECT stock_total, stock_remaining FROM rewards WHERE id = ?");
      const update = db.prepare(
        "UPDATE rewards SET stock_total = ?, stock_remaining = ? WHERE id = ?"
      );
      for (const tier of REWARD_TIERS) {
        if (edited.has(tier.id)) continue;
        const row = getRow.get(tier.id) as
          | { stock_total: number; stock_remaining: number }
          | undefined;
        if (!row) continue;
        const redeemed = Math.max(0, Number(row.stock_total) - Number(row.stock_remaining));
        const nextRemaining = Math.max(0, tier.defaultStock - redeemed);
        update.run(tier.defaultStock, nextRemaining, tier.id);
      }
    },
  },
  {
    version: 6,
    name: "challenging_final_milestone_questions",
    apply(db) {
      // Upgrade all 144 hard (final milestone) questions to deeper domain scenarios. Respect BTC edits.
      const update = db.prepare(`
        UPDATE questions
           SET question = ?, options_json = ?, correct_index = ?, explanation = ?
         WHERE id = ? AND difficulty = 'hard'
           AND id NOT IN (SELECT target FROM audit_logs WHERE action = 'QUESTION_UPDATED')
      `);
      for (const list of Object.values(questionsData)) {
        for (const q of list) {
          if (q.difficulty === "hard") {
            update.run(q.question, JSON.stringify(q.options), q.correctIndex, q.explanation, q.id);
          }
        }
      }
    },
  },
  {
    version: 7,
    name: "balanced_practical_final_questions",
    apply(db) {
      // Refresh all 144 hard questions to balanced, practical university-level scenarios. Respect BTC edits.
      const update = db.prepare(`
        UPDATE questions
           SET question = ?, options_json = ?, correct_index = ?, explanation = ?
         WHERE id = ? AND difficulty = 'hard'
           AND id NOT IN (SELECT target FROM audit_logs WHERE action = 'QUESTION_UPDATED')
      `);
      for (const list of Object.values(questionsData)) {
        for (const q of list) {
          if (q.difficulty === "hard") {
            update.run(q.question, JSON.stringify(q.options), q.correctIndex, q.explanation, q.id);
          }
        }
      }
    },
  },
  {
    version: 8,
    name: "tier3_threshold_9_and_polished_distractors",
    apply(db) {
      // Raise R3 threshold to 9/10 for 10 limited headbands unless BTC manually edited R3.
      const r3Edited = db
        .prepare("SELECT 1 FROM audit_logs WHERE action = 'REWARD_UPDATED' AND target = 'R3' LIMIT 1")
        .get();
      if (!r3Edited) {
        db.prepare("UPDATE rewards SET min_score = 9 WHERE id = 'R3'").run();
      }
      // Refresh hard questions with polished distractors. Respect BTC edits.
      const update = db.prepare(`
        UPDATE questions
           SET question = ?, options_json = ?, correct_index = ?, explanation = ?
         WHERE id = ? AND difficulty = 'hard'
           AND id NOT IN (SELECT target FROM audit_logs WHERE action = 'QUESTION_UPDATED')
      `);
      for (const list of Object.values(questionsData)) {
        for (const q of list) {
          if (q.difficulty === "hard") {
            update.run(q.question, JSON.stringify(q.options), q.correctIndex, q.explanation, q.id);
          }
        }
      }
    },
  },
  {
    version: 9,
    name: "balanced_reward_thresholds_3_6_9",
    apply(db) {
      // Require 3 / 6 / 9 correct answers so players must earn every tier (respect BTC manual edits).
      const edited = new Set(
        (
          db
            .prepare("SELECT target FROM audit_logs WHERE action = 'REWARD_UPDATED'")
            .all() as Array<{ target: string }>
        ).map((r) => r.target)
      );
      const update = db.prepare("UPDATE rewards SET min_score = ? WHERE id = ?");
      for (const tier of REWARD_TIERS) {
        if (edited.has(tier.id)) continue;
        update.run(tier.minScore, tier.id);
      }
    },
  },
  {
    version: 10,
    name: "booth_products_and_orders",
    sql: `
      CREATE TABLE IF NOT EXISTS booth_products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        variant TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'cookie',
        price INTEGER NOT NULL CHECK(price >= 0),
        stock_total INTEGER NOT NULL CHECK(stock_total >= 0),
        stock_remaining INTEGER NOT NULL CHECK(stock_remaining >= 0),
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS booth_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL DEFAULT 'Khách tại quầy',
        note TEXT NOT NULL DEFAULT '',
        items_json TEXT NOT NULL,
        total_items INTEGER NOT NULL CHECK(total_items >= 1),
        total_price INTEGER NOT NULL CHECK(total_price >= 0),
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed', 'cancelled')),
        handled_by TEXT,
        handled_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_booth_orders_status ON booth_orders(status, created_at DESC);
    `,
    apply(db) {
      const seed = db.prepare(`
        INSERT OR IGNORE INTO booth_products
          (id, name, variant, category, price, stock_total, stock_remaining, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const defaults: Array<[string, string, string, string, number, number, number]> = [
        ["crinkle_green", "Bánh Quy Nứt Tuyết", "Vị Xanh Matcha", "cookie", 5500, 30, 1],
        ["crinkle_red", "Bánh Quy Nứt Tuyết", "Vị Đỏ Red Velvet", "cookie", 5500, 30, 2],
        ["crinkle_mix", "Bánh Quy Nứt Tuyết", "Mix 2 vị Xanh & Đỏ (2 cái)", "cookie", 10000, 30, 3],
        ["chocochip_green", "Cookie Chocochip Mềm", "Vị Xanh Matcha", "cookie", 6000, 30, 4],
        ["chocochip_red", "Cookie Chocochip Mềm", "Vị Đỏ Red Velvet", "cookie", 6000, 30, 5],
        ["chocochip_mix", "Cookie Chocochip Mềm", "Mix 2 vị Xanh & Đỏ (2 cái)", "cookie", 11000, 30, 6],
      ];
      for (const [id, name, variant, category, price, stock, order] of defaults) {
        seed.run(id, name, variant, category, price, stock, stock, order);
      }
    },
  },
  {
    version: 11,
    name: "submission_effective_redeemed_gift_columns",
    sql: `
      ALTER TABLE submissions ADD COLUMN redeemed_reward_ids_json TEXT;
      ALTER TABLE submissions ADD COLUMN redeemed_reward_label TEXT;
    `,
  },
  {
    version: 12,
    name: "update_headband_reward_emoji",
    apply(db) {
      db.prepare("UPDATE rewards SET emoji = '🎀' WHERE id = 'R3' AND emoji = '🦌'").run();
    },
  },
  {
    version: 13,
    name: "update_booth_cookie_prices",
    apply(db) {
      db.prepare("UPDATE booth_products SET price = 5500 WHERE id LIKE 'crinkle_%' AND price = 20000").run();
      db.prepare("UPDATE booth_products SET price = 6000 WHERE id LIKE 'chocochip_%' AND price = 20000").run();
      db.prepare("DELETE FROM booth_products WHERE category = 'combo' OR id LIKE 'combo_%'").run();
    },
  },
  {
    version: 14,
    name: "update_booth_mix_combo_prices",
    apply(db) {
      db.prepare(
        "UPDATE booth_products SET variant = 'Mix 2 vị Xanh & Đỏ (2 cái)', price = 10000 WHERE id = 'crinkle_mix' AND price IN (20000, 5500)"
      ).run();
      db.prepare(
        "UPDATE booth_products SET variant = 'Mix 2 vị Xanh & Đỏ (2 cái)', price = 11000 WHERE id = 'chocochip_mix' AND price IN (20000, 6000)"
      ).run();
    },
  },
];

declare global {
  // eslint-disable-next-line no-var
  var __huphSqliteDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __huphSqlitePath: string | undefined;
}

export function resetDbConnectionForTests(): void {
  if (globalThis.__huphSqliteDb) {
    try {
      globalThis.__huphSqliteDb.close();
    } catch {
      // ignore
    }
    globalThis.__huphSqliteDb = undefined;
    globalThis.__huphSqlitePath = undefined;
  }
}

export function getDatabase(): DatabaseSync {
  const targetPath = APP_CONFIG.databasePath;
  if (globalThis.__huphSqliteDb && globalThis.__huphSqlitePath === targetPath) {
    return globalThis.__huphSqliteDb;
  }

  if (globalThis.__huphSqliteDb) {
    try {
      globalThis.__huphSqliteDb.close();
    } catch {
      // ignore
    }
  }

  if (targetPath !== ":memory:") {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(targetPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  runMigrations(db);
  seedCoreData(db);

  globalThis.__huphSqliteDb = db;
  globalThis.__huphSqlitePath = targetPath;
  return db;
}

function runMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const appliedRows = db
    .prepare("SELECT version FROM schema_migrations")
    .all() as Array<{ version: number }>;
  const applied = new Set(appliedRows.map((r) => Number(r.version)));

  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    db.exec("BEGIN IMMEDIATE");
    try {
      if (db.prepare("SELECT 1 FROM schema_migrations WHERE version = ?").get(m.version)) {
        db.exec("COMMIT");
        continue;
      }
      if (m.sql) db.exec(m.sql);
      m.apply?.(db);
      db.prepare(
        "INSERT INTO schema_migrations (version, name) VALUES (?, ?)"
      ).run(m.version, m.name);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  // Ensure updated_at exists on pre-existing v1 questions table if upgraded from earlier build
  const cols = db.prepare("PRAGMA table_info(questions)").all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === "updated_at")) {
    db.exec(
      "ALTER TABLE questions ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''"
    );
  }
}

// Run once for both new databases and installations with an existing question bank.
// Keep edited questions and inventory adjustments made by the event organizers.
function migrateQuiz(db: DatabaseSync): void {
  const setDifficulty = db.prepare("UPDATE questions SET difficulty = ? WHERE id = ?");
  for (const list of Object.values(questionsData)) {
    for (const item of list) setDifficulty.run(item.difficulty, item.id);
  }
  db.prepare(`
    UPDATE questions SET question = ?
    WHERE id = 'DS_08' AND question = ?
  `).run(
    questionsData["data-science"].find((q) => q.id === "DS_08")!.question,
    "Để xem biểu đồ thống kê xem năm nay sinh viên HUPH thích nhận Móc khóa hay Túi Tote nhiều hơn, biểu đồ nào dễ nhìn nhất?"
  );

  const oldDefaults: Record<string, number> = { R1: 300, R2: 180, R3: 80 };
  const previous = db.prepare("SELECT stock_total, stock_remaining FROM rewards_before_v3 WHERE id = ?");
  const insert = db.prepare(`
    INSERT INTO rewards (id, tier_name, min_score, name, short_name, description, emoji, stock_total, stock_remaining)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("DELETE FROM rewards");
  for (const tier of REWARD_TIERS) {
    const old = previous.get(tier.id);
    const wasDefault = old && old.stock_total === oldDefaults[tier.id]
      && old.stock_remaining === old.stock_total;
    const keepStock = old && !wasDefault && tier.id !== "R3";
    insert.run(
      tier.id, tier.tierName, tier.minScore, tier.name, tier.shortName,
      tier.description, tier.emoji,
      keepStock ? old.stock_total : tier.defaultStock,
      keepStock ? old.stock_remaining : tier.defaultStock
    );
  }
  // Old perfect scores still qualify for the highest tier. Keep their original code and redemption state.
  db.exec(`
    UPDATE submissions SET highest_reward_id = 'R3', unlocked_rewards_json = '["R1","R2","R3"]'
    WHERE highest_reward_id = 'R4';
  `);
}

function seedCoreData(db: DatabaseSync): void {
  const insertQ = db.prepare(`
    INSERT OR IGNORE INTO questions
      (id, major_slug, sort_order, question, options_json, correct_index, explanation, difficulty)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec("BEGIN");
  try {
    for (const [majorSlug, list] of Object.entries(questionsData)) {
      list.forEach((item, idx) => {
        insertQ.run(
          item.id, majorSlug, idx + 1, item.question, JSON.stringify(item.options),
          item.correctIndex, item.explanation, item.difficulty
        );
      });
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  // Seed default RBAC admin & staff accounts if users table is empty
  const uCount = (
    db.prepare("SELECT COUNT(*) as count FROM users").get() as {
      count: number;
    }
  ).count;

  if (uCount === 0) {
    const insertU = db.prepare(`
      INSERT OR IGNORE INTO users (username, display_name, role, password_hash)
      VALUES (?, ?, ?, ?)
    `);
    insertU.run(
      APP_CONFIG.defaultAdminUser.toLowerCase(),
      "Quản Trị Hệ Thống BTC",
      "admin",
      hashPassword(APP_CONFIG.defaultAdminPassword)
    );
    insertU.run(
      APP_CONFIG.defaultStaffUser.toLowerCase(),
      "Nhân Viên Gian Hàng Quà",
      "staff",
      hashPassword(APP_CONFIG.defaultStaffPassword)
    );
  } else {
    // Rotate legacy seeded default passwords automatically on existing volumes without overriding custom ones
    const legacyRotations = [
      {
        username: APP_CONFIG.defaultAdminUser.toLowerCase(),
        legacyPassword: "Admin@12345",
        nextPassword: APP_CONFIG.defaultAdminPassword,
      },
      {
        username: APP_CONFIG.defaultStaffUser.toLowerCase(),
        legacyPassword: "Qtrung3107",
        nextPassword: APP_CONFIG.defaultStaffPassword,
      },
    ];
    for (const item of legacyRotations) {
      if (item.nextPassword === item.legacyPassword) continue;
      const row = db
        .prepare("SELECT id, password_hash FROM users WHERE username = ?")
        .get(item.username) as { id: number; password_hash: string } | undefined;
      if (row && verifyPassword(item.legacyPassword, row.password_hash)) {
        db.prepare(
          "UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?"
        ).run(hashPassword(item.nextPassword), row.id);
      }
    }
  }
}

export function writeAuditLog(entry: {
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  detail?: Record<string, unknown>;
  ip?: string;
  requestId?: string;
}): void {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO audit_logs (actor, actor_role, action, target, detail_json, ip, request_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.actor,
    entry.actorRole,
    entry.action,
    entry.target,
    JSON.stringify(entry.detail || {}),
    entry.ip || "127.0.0.1",
    entry.requestId || ""
  );
}

export function getDatabaseHealth() {
  const db = getDatabase();
  const migrationRow = db
    .prepare(
      "SELECT MAX(version) as version, COUNT(*) as count FROM schema_migrations"
    )
    .get() as { version: number; count: number };
  const qCount = (
    db.prepare("SELECT COUNT(*) as c FROM questions").get() as { c: number }
  ).c;
  const rCount = (
    db.prepare("SELECT COUNT(*) as c FROM rewards").get() as { c: number }
  ).c;
  const sCount = (
    db.prepare("SELECT COUNT(*) as c FROM submissions").get() as { c: number }
  ).c;
  const uCount = (
    db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }
  ).c;

  const targetPath = APP_CONFIG.databasePath;
  const persistenceMode =
    targetPath === ":memory:"
      ? "memory"
      : process.env.VERCEL === "1" && targetPath.startsWith("/tmp")
      ? "ephemeral-tmp"
      : "persistent-disk";

  return {
    status: "ok",
    engine: "sqlite3 (node:sqlite WAL)",
    persistenceMode,
    schemaVersion: Number(migrationRow.version || 0),
    migrationsApplied: Number(migrationRow.count || 0),
    counts: {
      questions: Number(qCount),
      rewards: Number(rCount),
      submissions: Number(sCount),
      users: Number(uCount),
    },
  };
}
