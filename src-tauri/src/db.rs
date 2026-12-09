use chrono::Utc;
use rusqlite::{params, params_from_iter, types::Value as SqlValue, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::HashSet;
use std::fs;
use std::path::Path;
use uuid::Uuid;

pub const INITIAL_COMPANIES: &[(&str, &str)] = &[
    ("71d09e09-460e-40bd-bdae-ca0dfa6fcc4f", "Topstep"),
    ("8f5e99e1-798b-444f-9fe3-d414d0491f48", "Earn2Trade"),
    ("c58cac60-8e4d-4974-ab20-128aa656f5b4", "Apex Trader Funding"),
    ("186329e5-f954-4151-bd08-3f6a3805c89a", "My Funded Futures"),
    ("e0cb76e5-79c5-4f06-9957-1ea706dfc8e5", "Take Profit Trader"),
    ("5aa15fbe-1c2a-4c1b-8ab3-84953b8fe5d4", "Bulenox"),
    ("8b24805b-c95d-42b3-a8b5-320b7a373ac6", "The Trading Pit"),
    ("7172b314-bc66-4107-bc41-52a660ffc62d", "Funding Pips"),
    ("93cdb574-53ca-419a-b8d3-a8ea5905fc58", "DayTraders"),
    ("d0d5f8d3-cb88-41c5-b08b-d4361fc2e1e0", "The5ers"),
    ("f87684a8-6a0b-4c6d-a822-6ca0caffac07", "Wall Street Funded"),
    ("f85fa85a-498e-4b7e-8522-f4078087d302", "Tradeify"),
    ("a7b7580a-2a97-4fde-afb0-d114c9bac57c", "FTMO"),
    ("2d201906-0f0c-48e4-b680-e06e7cd53fbc", "The Funded Trader"),
    ("93a160c2-1343-4889-9a93-df44aa6cc0a5", "FundedNext"),
    ("f7f217b7-4f2d-47a3-9939-4804e8058cd6", "OneUp Trader"),
    ("3c2b446b-8eb6-42f5-b7e3-f0d119e3a528", "Alpha Futures"),
    ("80ef400e-c2f7-4140-9902-70c6b8f1a2ea", "Elite Trader Funding"),
    ("a653dfb4-6d3d-4659-90c4-154ce02677c0", "TickTickTrader"),
    ("917deebe-6bc4-4b16-aac0-2482c8c24f85", "Leeloo Trading"),
    ("bf3e4763-3229-4006-a86c-441f4fb386a5", "UProfit Trader"),
    ("0d2ab053-3e8f-4f0d-b032-2b70b5490a36", "Ment Funding"),
    ("28adea78-b97d-4139-bc07-9493abe48b3a", "Smart Prop Trader"),
    ("922e4ba8-6587-4d5a-9056-2d58c103d7da", "TradeDay"),
    ("620ff674-5471-4dc6-9fcd-4be2bba7d9f5", "FXIFY"),
    ("f37cc561-44da-490f-8608-e4e12466f9df", "TradeFundrr"),
    ("4978b95c-8dfd-4aca-a0a9-f025d1a22998", "Funding Trading"),
    ("9a00ee44-f522-4331-8977-c9f33803b9a7", "Funding Ticks"),
    ("011532e9-3fb4-41c5-a064-be95073bda34", "Aqua Futures"),
    ("15a3a4a8-94ab-4c18-a88c-8c088df53392", "Blue Guardian"),
    ("dfcabb72-cf1e-4ce5-89ff-26fe3fd2aa11", "Alpha Capital"),
    ("d1921ed5-8924-49a3-86a8-5b2b44635bde", "AquaFunded"),
    ("8a8df417-1f4b-4aa6-b3c3-e4f6727eb379", "ATFunded"),
    ("0665d8d0-6a10-439a-9c0a-20a122d8a26c", "Audacity Capital"),
    ("ec74289f-eae8-475f-b8a6-8762cb0dfb90", "Axi Select"),
    ("921a27e6-ecef-4cf8-bbbe-7c4ec07840d1", "Blueberry Funded"),
    ("ef8dfaec-6712-4aa5-8569-45f62267c44c", "Breakout"),
    ("491c8495-3b99-49ac-aa15-40c9073d5c9d", "BrightFunded"),
    ("84763351-0451-451c-bb88-e5dcc05a21fa", "City Traders Imperium"),
    ("6ddc24b2-f372-4e38-a504-ca87e24778d5", "Crypto Fund Trader"),
    ("98568254-9623-43b9-b2fb-7b1f93c3c3e2", "Darwinex Zero"),
    ("591f16b2-67ac-47a6-a8db-67a3ed11db96", "E8 Futures"),
    ("e7d160ad-74ab-461f-a4f6-b6557a367b26", "E8 Markets"),
    ("c7b400ff-12b1-4940-a289-6240281deeb2", "Finotive Funding"),
    ("c8f3a248-1955-46e2-a06f-03904f9c99c1", "Fintokei"),
    ("72769856-ea1e-486f-b63b-e1321f82b05d", "For Traders"),
    ("b9fdd742-0801-43a2-acff-eeb7978582b2", "Funding Traders"),
    ("8d65fbd1-1fc6-47cf-8113-2d85d16fa2cd", "Funded Trading Plus"),
    ("96505d5c-041b-4bd8-9566-d8da381e4ae2", "Goat Funded Trader"),
    ("e3cb3425-4aeb-4b9e-83b6-8942b063ce2a", "Hantec Trader"),
    ("d099bfcc-57e2-46eb-b4d7-cfe87277b068", "Instant Funding"),
    ("f139d171-71b7-4942-bdcf-5c325a0cad6a", "Lark Funding"),
    ("69a1c46f-40eb-48ae-bd83-49befca42046", "PipFarm"),
    ("4e9e67aa-31ef-4c33-b939-eee1a5006276", "QT Funded"),
    ("fed21691-f2d8-48d2-935d-48141e1f00f6", "SeacrestFunded"),
    ("38c35523-20b9-4e11-92cc-ba08729dbbbb", "TEFS"),
    ("6da738fe-e05e-4eda-abd3-e0447c695e31", "The Futures Desk"),
    ("567f4ff1-39ed-45b1-b3d8-c9c6a17c5ad9", "ThinkCapital"),
    ("fd22533d-f92a-4b3c-a8b2-ec21ace4a7f2", "Top One Futures"),
    ("83b1901d-0fa4-4c8b-bde6-5d688dc8b4a3", "Top One Trader"),
    ("dc0b2fc9-76b2-499b-9eca-8f0f4f28fd6f", "Trade The Pool"),
    ("94f3d5a7-4fe7-4e87-b2d0-fcefb145e9d9", "Traders Launch"),
    ("a1b2c3d4-e5f6-7890-1111-000000000001", "Traddoo"),
    ("a1b2c3d4-e5f6-7890-1111-000000000002", "MyFundedFX"),
    ("a1b2c3d4-e5f6-7890-1111-000000000003", "True Forex Funds"),
    ("a1b2c3d4-e5f6-7890-1111-000000000004", "Profittrade"),
    ("a1b2c3d4-e5f6-7890-1111-000000000006", "Maven Trading"),
    ("5d08972e-a4d1-4a25-b202-77fedadb2878", "Lucid Trading"),
    ("31420a55-7710-4489-aff7-c21b413c9af2", "Funded Futures Family"),
    ("158acaba-86e5-4054-a449-342bd672215a", "Orion Funded"),
    ("4c84597e-b1ab-49d9-8004-ff820aa7f143", "Goat Funded Futures"),
    ("5c0c09d4-e71e-4b25-bd0f-c0f26c341d06", "Futures Elite"),
    ("f2ca754a-a5c5-4093-b457-dd1dfad74d71", "Hola Prime"),
];

const ALLOWED_ACCOUNT_COLUMNS: &[&str] = &[
    "user_id",
    "company_id",
    "name",
    "type",
    "state",
    "size",
    "initial_balance",
    "current_balance",
    "cost",
    "currency",
    "exchange_rate",
    "created_at",
    "pass_date",
    "breach_date",
];

const ALLOWED_TRANSACTION_COLUMNS: &[&str] = &[
    "account_id",
    "user_id",
    "type",
    "amount",
    "fee",
    "exchange_rate",
    "amount_eur",
    "payout_platform",
    "date",
    "created_at",
    "receipt_url",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Company {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Account {
    pub id: String,
    pub user_id: Option<String>,
    pub company_id: Option<String>,
    pub name: String,
    #[serde(rename = "type")]
    pub account_type: String,
    pub state: String,
    pub size: f64,
    pub initial_balance: f64,
    pub current_balance: f64,
    pub cost: f64,
    pub currency: String,
    pub exchange_rate: f64,
    pub created_at: String,
    pub pass_date: Option<String>,
    pub breach_date: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: String,
    pub account_id: Option<String>,
    pub user_id: Option<String>,
    #[serde(rename = "type")]
    pub tx_type: String,
    pub amount: f64,
    pub fee: f64,
    pub exchange_rate: f64,
    pub amount_eur: f64,
    pub payout_platform: Option<String>,
    pub date: String,
    pub created_at: String,
    pub receipt_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeductibleExpense {
    pub id: String,
    pub user_id: Option<String>,
    pub concept: String,
    pub amount: f64,
    pub exchange_rate: f64,
    pub amount_eur: f64,
    pub date: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BootstrapData {
    pub accounts: Vec<Account>,
    pub transactions: Vec<Transaction>,
    pub companies: Vec<Company>,
    #[serde(rename = "deductibleExpenses")]
    pub deductible_expenses: Vec<DeductibleExpense>,
    pub settings: Map<String, Value>,
    pub shares: Vec<Value>,
}

fn now_iso() -> String {
    Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

fn today_ymd() -> String {
    Utc::now().format("%Y-%m-%d").to_string()
}

fn round2(val: f64) -> f64 {
    (val * 100.0).round() / 100.0
}

fn ensure_id(val: Option<&Value>) -> String {
    if let Some(v) = val {
        match v {
            Value::String(s) if !s.trim().is_empty() => return s.trim().to_string(),
            Value::Number(n) => return n.to_string(),
            _ => {}
        }
    }
    Uuid::new_v4().to_string()
}

fn val_to_opt_f64(val: Option<&Value>) -> Option<f64> {
    match val? {
        Value::Number(n) => n.as_f64().filter(|f| f.is_finite()),
        Value::String(s) => {
            let trimmed = s.trim();
            if trimmed.is_empty() {
                None
            } else {
                trimmed.parse::<f64>().ok().filter(|f| f.is_finite())
            }
        }
        _ => None,
    }
}

fn val_to_f64(val: Option<&Value>, fallback: f64) -> f64 {
    val_to_opt_f64(val).unwrap_or(fallback)
}

fn val_to_opt_string(val: Option<&Value>) -> Option<String> {
    match val? {
        Value::Null => None,
        Value::String(s) => {
            if s.is_empty() {
                None
            } else {
                Some(s.clone())
            }
        }
        Value::Number(n) => Some(n.to_string()),
        Value::Bool(b) => Some(b.to_string()),
        _ => None,
    }
}

fn json_to_sql_value(val: &Value) -> SqlValue {
    match val {
        Value::Null => SqlValue::Null,
        Value::Bool(b) => SqlValue::Text(if *b { "true".to_string() } else { "false".to_string() }),
        Value::Number(n) => {
            if let Some(f) = n.as_f64() {
                SqlValue::Real(f)
            } else {
                SqlValue::Text(n.to_string())
            }
        }
        Value::String(s) => SqlValue::Text(s.clone()),
        Value::Array(_) | Value::Object(_) => {
            SqlValue::Text(serde_json::to_string(val).unwrap_or_default())
        }
    }
}

pub fn open_and_init_db(db_path: &Path) -> Result<Connection, String> {
    if let Some(parent) = db_path.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("No se pudo crear la carpeta de datos: {}", e))?;
        }
    }

    let conn = Connection::open(db_path)
        .map_err(|e| format!("No se pudo abrir la base de datos SQLite: {}", e))?;

    init_schema_and_defaults(&conn)?;
    Ok(conn)
}

pub fn init_schema_and_defaults(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS companies (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS accounts (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          company_id TEXT,
          name TEXT NOT NULL,
          type TEXT DEFAULT 'evaluation',
          state TEXT DEFAULT 'in_progress',
          size REAL DEFAULT 50000,
          initial_balance REAL DEFAULT 50000,
          current_balance REAL DEFAULT 50000,
          cost REAL DEFAULT 0,
          currency TEXT DEFAULT 'USD',
          exchange_rate REAL DEFAULT 1.1583,
          created_at TEXT NOT NULL,
          pass_date TEXT,
          breach_date TEXT
        );

        CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY,
          account_id TEXT,
          user_id TEXT,
          type TEXT NOT NULL,
          amount REAL NOT NULL,
          fee REAL DEFAULT 0,
          exchange_rate REAL DEFAULT 1.1583,
          amount_eur REAL DEFAULT 0,
          payout_platform TEXT,
          date TEXT NOT NULL,
          created_at TEXT NOT NULL,
          receipt_url TEXT,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS deductible_expenses (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          concept TEXT NOT NULL,
          amount REAL NOT NULL,
          exchange_rate REAL DEFAULT 1.1583,
          amount_eur REAL DEFAULT 0,
          date TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
        CREATE INDEX IF NOT EXISTS idx_tx_account ON transactions(account_id);
        CREATE INDEX IF NOT EXISTS idx_acc_company ON accounts(company_id);
        ",
    )
    .map_err(|e| format!("Error creando esquema SQLite: {}", e))?;

    // Migration safeguards for older DB files (ignore duplicate-column errors)
    let migrations = [
        "ALTER TABLE accounts ADD COLUMN exchange_rate REAL DEFAULT 1.1583",
        "ALTER TABLE transactions ADD COLUMN exchange_rate REAL DEFAULT 1.1583",
        "ALTER TABLE transactions ADD COLUMN amount_eur REAL DEFAULT 0",
        "ALTER TABLE transactions ADD COLUMN fee REAL DEFAULT 0",
        "ALTER TABLE deductible_expenses ADD COLUMN exchange_rate REAL DEFAULT 1.1583",
        "ALTER TABLE deductible_expenses ADD COLUMN amount_eur REAL DEFAULT 0",
    ];
    for sql in migrations {
        let _ = conn.execute(sql, []);
    }

    // Seed companies if table is empty
    let company_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM companies", [], |row| row.get(0))
        .map_err(|e| e.to_string())?;
    if company_count == 0 {
        let mut stmt = conn
            .prepare("INSERT OR IGNORE INTO companies (id, name) VALUES (?1, ?2)")
            .map_err(|e| e.to_string())?;
        for (id, name) in INITIAL_COMPANIES {
            stmt.execute(params![id, name]).map_err(|e| e.to_string())?;
        }
    }

    // Seed default settings
    let default_settings = [
        ("theme", "dark"),
        ("currency", "USD"),
        ("accent_color", "purple"),
        ("hide_values", "false"),
        ("eurusd_rate", "1.1583"),
        (
            "dashboard_widgets",
            r#"["quick_stats","capital_chart","daily_stats","company_analysis"]"#,
        ),
        ("hidden_widgets", "[]"),
    ];
    let mut setting_stmt = conn
        .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?1, ?2)")
        .map_err(|e| e.to_string())?;
    for (k, v) in default_settings {
        setting_stmt
            .execute(params![k, v])
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

fn map_account(row: &rusqlite::Row<'_>) -> rusqlite::Result<Account> {
    Ok(Account {
        id: row.get(0)?,
        user_id: row.get(1)?,
        company_id: row.get(2)?,
        name: row.get(3)?,
        account_type: row.get::<_, Option<String>>(4)?.unwrap_or_else(|| "evaluation".to_string()),
        state: row.get::<_, Option<String>>(5)?.unwrap_or_else(|| "in_progress".to_string()),
        size: row.get::<_, Option<f64>>(6)?.unwrap_or(50000.0),
        initial_balance: row.get::<_, Option<f64>>(7)?.unwrap_or(50000.0),
        current_balance: row.get::<_, Option<f64>>(8)?.unwrap_or(50000.0),
        cost: row.get::<_, Option<f64>>(9)?.unwrap_or(0.0),
        currency: row.get::<_, Option<String>>(10)?.unwrap_or_else(|| "USD".to_string()),
        exchange_rate: row.get::<_, Option<f64>>(11)?.unwrap_or(1.1583),
        created_at: row.get(12)?,
        pass_date: row.get(13)?,
        breach_date: row.get(14)?,
    })
}

fn map_transaction(row: &rusqlite::Row<'_>) -> rusqlite::Result<Transaction> {
    Ok(Transaction {
        id: row.get(0)?,
        account_id: row.get(1)?,
        user_id: row.get(2)?,
        tx_type: row.get(3)?,
        amount: row.get::<_, Option<f64>>(4)?.unwrap_or(0.0),
        fee: row.get::<_, Option<f64>>(5)?.unwrap_or(0.0),
        exchange_rate: row.get::<_, Option<f64>>(6)?.unwrap_or(1.1583),
        amount_eur: row.get::<_, Option<f64>>(7)?.unwrap_or(0.0),
        payout_platform: row.get(8)?,
        date: row.get(9)?,
        created_at: row.get(10)?,
        receipt_url: row.get(11)?,
    })
}

fn map_deductible(row: &rusqlite::Row<'_>) -> rusqlite::Result<DeductibleExpense> {
    Ok(DeductibleExpense {
        id: row.get(0)?,
        user_id: row.get(1)?,
        concept: row.get(2)?,
        amount: row.get::<_, Option<f64>>(3)?.unwrap_or(0.0),
        exchange_rate: row.get::<_, Option<f64>>(4)?.unwrap_or(1.1583),
        amount_eur: row.get::<_, Option<f64>>(5)?.unwrap_or(0.0),
        date: row.get(6)?,
        created_at: row.get(7)?,
    })
}

pub fn get_bootstrap_data(conn: &Connection) -> Result<BootstrapData, String> {
    let mut acc_stmt = conn
        .prepare(
            "SELECT id, user_id, company_id, name, type, state, size, initial_balance, current_balance, cost, currency, exchange_rate, created_at, pass_date, breach_date
             FROM accounts ORDER BY created_at DESC",
        )
        .map_err(|e| e.to_string())?;
    let accounts = acc_stmt
        .query_map([], map_account)
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut tx_stmt = conn
        .prepare(
            "SELECT id, account_id, user_id, type, amount, fee, exchange_rate, amount_eur, payout_platform, date, created_at, receipt_url
             FROM transactions ORDER BY date DESC",
        )
        .map_err(|e| e.to_string())?;
    let transactions = tx_stmt
        .query_map([], map_transaction)
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut comp_stmt = conn
        .prepare("SELECT id, name FROM companies ORDER BY name ASC")
        .map_err(|e| e.to_string())?;
    let companies = comp_stmt
        .query_map([], |row| {
            Ok(Company {
                id: row.get(0)?,
                name: row.get(1)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut ded_stmt = conn
        .prepare(
            "SELECT id, user_id, concept, amount, exchange_rate, amount_eur, date, created_at
             FROM deductible_expenses ORDER BY date DESC",
        )
        .map_err(|e| e.to_string())?;
    let deductible_expenses = ded_stmt
        .query_map([], map_deductible)
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut set_stmt = conn
        .prepare("SELECT key, value FROM settings")
        .map_err(|e| e.to_string())?;
    let mut settings = Map::new();
    let rows = set_stmt
        .query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|e| e.to_string())?;
    for row in rows {
        let (key, raw_val) = row.map_err(|e| e.to_string())?;
        let parsed = serde_json::from_str::<Value>(&raw_val).unwrap_or(Value::String(raw_val));
        settings.insert(key, parsed);
    }

    Ok(BootstrapData {
        accounts,
        transactions,
        companies,
        deductible_expenses,
        settings,
        shares: Vec::new(),
    })
}

pub fn get_account_by_id(conn: &Connection, id: &str) -> Result<Option<Account>, String> {
    conn.query_row(
        "SELECT id, user_id, company_id, name, type, state, size, initial_balance, current_balance, cost, currency, exchange_rate, created_at, pass_date, breach_date
         FROM accounts WHERE id = ?1",
        params![id],
        map_account,
    )
    .optional()
    .map_err(|e| e.to_string())
}

pub fn create_account(conn: &Connection, acc: &Value) -> Result<Account, String> {
    let obj = acc
        .as_object()
        .ok_or_else(|| "Datos de cuenta inválidos.".to_string())?;
    let name = val_to_opt_string(obj.get("name"))
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "El nombre de la cuenta es obligatorio.".to_string())?;

    let id = ensure_id(obj.get("id"));
    let raw_size = val_to_f64(obj.get("size"), 50000.0);
    let size = if raw_size > 0.0 { raw_size } else { 50000.0 };
    let initial_balance = val_to_f64(obj.get("initial_balance"), size);
    let current_balance = val_to_f64(obj.get("current_balance"), initial_balance);
    let cost = val_to_f64(obj.get("cost"), 0.0);
    let raw_rate = val_to_f64(obj.get("exchange_rate"), 1.1583);
    let rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
    let created_at = val_to_opt_string(obj.get("created_at"))
        .or_else(|| val_to_opt_string(obj.get("date")))
        .unwrap_or_else(now_iso);

    conn.execute(
        "INSERT INTO accounts (id, user_id, company_id, name, type, state, size, initial_balance, current_balance, cost, currency, exchange_rate, created_at, pass_date, breach_date)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)",
        params![
            id,
            val_to_opt_string(obj.get("user_id")).unwrap_or_else(|| "default_user".to_string()),
            val_to_opt_string(obj.get("company_id")),
            name,
            val_to_opt_string(obj.get("type")).unwrap_or_else(|| "evaluation".to_string()),
            val_to_opt_string(obj.get("state")).unwrap_or_else(|| "in_progress".to_string()),
            size,
            initial_balance,
            current_balance,
            cost,
            val_to_opt_string(obj.get("currency")).unwrap_or_else(|| "USD".to_string()),
            rate,
            created_at,
            val_to_opt_string(obj.get("pass_date")),
            val_to_opt_string(obj.get("breach_date")),
        ],
    )
    .map_err(|e| e.to_string())?;

    get_account_by_id(conn, &id)?
        .ok_or_else(|| "No se pudo recuperar la cuenta creada.".to_string())
}

pub fn update_account(conn: &Connection, id: &str, updates: &Value) -> Result<Option<Account>, String> {
    let mut normalized = updates.as_object().cloned().unwrap_or_default();
    if normalized.contains_key("date") && !normalized.contains_key("created_at") {
        if let Some(d) = normalized.get("date").cloned() {
            normalized.insert("created_at".to_string(), d);
        }
    }

    let mut fields: Vec<String> = Vec::new();
    let mut values: Vec<SqlValue> = Vec::new();

    for (key, val) in normalized.iter() {
        if ALLOWED_ACCOUNT_COLUMNS.contains(&key.as_str()) {
            fields.push(format!("{} = ?", key));
            values.push(json_to_sql_value(val));
        }
    }

    if !fields.is_empty() {
        values.push(SqlValue::Text(id.to_string()));
        let sql = format!("UPDATE accounts SET {} WHERE id = ?", fields.join(", "));
        conn.execute(&sql, params_from_iter(values))
            .map_err(|e| e.to_string())?;
    }

    get_account_by_id(conn, id)
}

pub fn delete_account(conn: &Connection, id: &str) -> Result<bool, String> {
    let affected = conn
        .execute("DELETE FROM accounts WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(affected > 0)
}

pub fn get_transaction_by_id(conn: &Connection, id: &str) -> Result<Option<Transaction>, String> {
    conn.query_row(
        "SELECT id, account_id, user_id, type, amount, fee, exchange_rate, amount_eur, payout_platform, date, created_at, receipt_url
         FROM transactions WHERE id = ?1",
        params![id],
        map_transaction,
    )
    .optional()
    .map_err(|e| e.to_string())
}

pub fn create_transaction(conn: &Connection, tx: &Value) -> Result<Transaction, String> {
    let obj = tx
        .as_object()
        .ok_or_else(|| "Datos de transacción inválidos.".to_string())?;
    let tx_type = val_to_opt_string(obj.get("type"))
        .filter(|s| !s.trim().is_empty())
        .ok_or_else(|| "El tipo de transacción es obligatorio.".to_string())?;

    let id = ensure_id(obj.get("id"));
    let raw_rate = val_to_f64(obj.get("exchange_rate"), 1.1583);
    let rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
    let amt = val_to_f64(obj.get("amount"), 0.0);
    let fee = val_to_f64(obj.get("fee"), 0.0);
    let explicit_eur = val_to_opt_f64(obj.get("amount_eur"));
    let amt_eur = match explicit_eur {
        Some(v) if v > 0.0 || amt == 0.0 => round2(v),
        _ => round2(amt / rate),
    };

    conn.execute(
        "INSERT INTO transactions (id, account_id, user_id, type, amount, fee, exchange_rate, amount_eur, payout_platform, date, created_at, receipt_url)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
        params![
            id,
            val_to_opt_string(obj.get("account_id")),
            val_to_opt_string(obj.get("user_id")).unwrap_or_else(|| "default_user".to_string()),
            tx_type,
            amt,
            fee,
            rate,
            amt_eur,
            val_to_opt_string(obj.get("payout_platform")),
            val_to_opt_string(obj.get("date")).unwrap_or_else(now_iso),
            val_to_opt_string(obj.get("created_at")).unwrap_or_else(now_iso),
            val_to_opt_string(obj.get("receipt_url")),
        ],
    )
    .map_err(|e| e.to_string())?;

    get_transaction_by_id(conn, &id)?
        .ok_or_else(|| "No se pudo recuperar la transacción creada.".to_string())
}

pub fn update_transaction(
    conn: &Connection,
    id: &str,
    updates: &Value,
) -> Result<Option<Transaction>, String> {
    let mut normalized = updates.as_object().cloned().unwrap_or_default();

    if (normalized.contains_key("amount") || normalized.contains_key("exchange_rate"))
        && !normalized.contains_key("amount_eur")
    {
        if let Some(existing) = get_transaction_by_id(conn, id)? {
            let eff_amt = val_to_f64(normalized.get("amount"), existing.amount);
            let raw_rate = val_to_f64(normalized.get("exchange_rate"), existing.exchange_rate);
            let eff_rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
            let calc_eur = round2(eff_amt / eff_rate);
            normalized.insert(
                "amount_eur".to_string(),
                serde_json::json!(calc_eur),
            );
        }
    }

    let mut fields: Vec<String> = Vec::new();
    let mut values: Vec<SqlValue> = Vec::new();

    for (key, val) in normalized.iter() {
        if ALLOWED_TRANSACTION_COLUMNS.contains(&key.as_str()) {
            fields.push(format!("{} = ?", key));
            values.push(json_to_sql_value(val));
        }
    }

    if !fields.is_empty() {
        values.push(SqlValue::Text(id.to_string()));
        let sql = format!("UPDATE transactions SET {} WHERE id = ?", fields.join(", "));
        conn.execute(&sql, params_from_iter(values))
            .map_err(|e| e.to_string())?;
    }

    get_transaction_by_id(conn, id)
}

pub fn delete_transaction(conn: &Connection, id: &str) -> Result<bool, String> {
    let affected = conn
        .execute("DELETE FROM transactions WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(affected > 0)
}

pub fn create_deductible(conn: &Connection, exp: &Value) -> Result<DeductibleExpense, String> {
    let obj = exp
        .as_object()
        .ok_or_else(|| "Datos de gasto deducible inválidos.".to_string())?;
    let concept = val_to_opt_string(obj.get("concept"))
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "El concepto del gasto deducible es obligatorio.".to_string())?;

    let id = ensure_id(obj.get("id"));
    let raw_rate = val_to_f64(obj.get("exchange_rate"), 1.1583);
    let rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
    let amt = val_to_f64(obj.get("amount"), 0.0);
    let explicit_eur = val_to_opt_f64(obj.get("amount_eur"));
    let amt_eur = match explicit_eur {
        Some(v) if v > 0.0 || amt == 0.0 => round2(v),
        _ => round2(amt / rate),
    };

    conn.execute(
        "INSERT INTO deductible_expenses (id, user_id, concept, amount, exchange_rate, amount_eur, date, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            id,
            val_to_opt_string(obj.get("user_id")).unwrap_or_else(|| "default_user".to_string()),
            concept,
            amt,
            rate,
            amt_eur,
            val_to_opt_string(obj.get("date")).unwrap_or_else(today_ymd),
            val_to_opt_string(obj.get("created_at")).unwrap_or_else(now_iso),
        ],
    )
    .map_err(|e| e.to_string())?;

    conn.query_row(
        "SELECT id, user_id, concept, amount, exchange_rate, amount_eur, date, created_at
         FROM deductible_expenses WHERE id = ?1",
        params![id],
        map_deductible,
    )
    .map_err(|e| e.to_string())
}

pub fn delete_deductible(conn: &Connection, id: &str) -> Result<bool, String> {
    let affected = conn
        .execute("DELETE FROM deductible_expenses WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(affected > 0)
}

pub fn create_company(conn: &Connection, comp: &Value) -> Result<Company, String> {
    let obj = comp
        .as_object()
        .ok_or_else(|| "Datos de empresa inválidos.".to_string())?;
    let name = val_to_opt_string(obj.get("name"))
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "El nombre de la empresa es obligatorio.".to_string())?;
    let id = ensure_id(obj.get("id"));

    conn.execute(
        "INSERT INTO companies (id, name) VALUES (?1, ?2)",
        params![id, name],
    )
    .map_err(|e| e.to_string())?;

    Ok(Company { id, name })
}

pub fn delete_company(conn: &Connection, id: &str) -> Result<bool, String> {
    let affected = conn
        .execute("DELETE FROM companies WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(affected > 0)
}

fn setting_value_to_string(val: &Value) -> Option<String> {
    match val {
        Value::Null => None,
        Value::String(s) => Some(s.clone()),
        Value::Bool(b) => Some(if *b { "true".to_string() } else { "false".to_string() }),
        Value::Number(n) => Some(n.to_string()),
        Value::Array(_) | Value::Object(_) => serde_json::to_string(val).ok(),
    }
}

pub fn update_settings(conn: &Connection, settings: &Value) -> Result<bool, String> {
    let obj = settings
        .as_object()
        .ok_or_else(|| "Configuración inválida.".to_string())?;
    let mut stmt = conn
        .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)")
        .map_err(|e| e.to_string())?;
    for (key, val) in obj {
        if key.is_empty() {
            continue;
        }
        if let Some(val_str) = setting_value_to_string(val) {
            stmt.execute(params![key, val_str])
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(true)
}

pub fn reset_database(conn: &Connection, mode: &str) -> Result<BootstrapData, String> {
    conn.execute_batch(
        "
        DELETE FROM transactions;
        DELETE FROM accounts;
        DELETE FROM deductible_expenses;
        ",
    )
    .map_err(|e| e.to_string())?;

    if mode == "sample" {
        init_schema_and_defaults(conn)?;
        let mut stmt = conn
            .prepare("INSERT OR IGNORE INTO companies (id, name) VALUES (?1, ?2)")
            .map_err(|e| e.to_string())?;
        for (id, name) in INITIAL_COMPANIES {
            stmt.execute(params![id, name]).map_err(|e| e.to_string())?;
        }
    }

    get_bootstrap_data(conn)
}

pub fn import_database_data(conn: &mut Connection, payload: &Value) -> Result<BootstrapData, String> {
    let obj = payload.as_object().cloned().unwrap_or_default();
    let replace = obj
        .get("replace")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);

    {
        let tx = conn.transaction().map_err(|e| e.to_string())?;

        if replace {
            tx.execute_batch(
                "
                DELETE FROM transactions;
                DELETE FROM accounts;
                DELETE FROM deductible_expenses;
                ",
            )
            .map_err(|e| e.to_string())?;
        }

        // 1. Companies
        if let Some(Value::Array(companies)) = obj.get("companies") {
            let mut stmt = tx
                .prepare("INSERT OR REPLACE INTO companies (id, name) VALUES (?1, ?2)")
                .map_err(|e| e.to_string())?;
            for c in companies {
                if let Some(c_obj) = c.as_object() {
                    if let Some(name) = val_to_opt_string(c_obj.get("name"))
                        .map(|s| s.trim().to_string())
                        .filter(|s| !s.is_empty())
                    {
                        let id = ensure_id(c_obj.get("id"));
                        stmt.execute(params![id, name]).map_err(|e| e.to_string())?;
                    }
                }
            }
        }

        // 2. Accounts (ON CONFLICT DO UPDATE avoids triggering ON DELETE CASCADE on transactions)
        if let Some(Value::Array(accounts)) = obj.get("accounts") {
            let mut stmt = tx
                .prepare(
                    "INSERT INTO accounts
                     (id, user_id, company_id, name, type, state, size, initial_balance, current_balance, cost, currency, exchange_rate, created_at, pass_date, breach_date)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)
                     ON CONFLICT(id) DO UPDATE SET
                       user_id = excluded.user_id,
                       company_id = excluded.company_id,
                       name = excluded.name,
                       type = excluded.type,
                       state = excluded.state,
                       size = excluded.size,
                       initial_balance = excluded.initial_balance,
                       current_balance = excluded.current_balance,
                       cost = excluded.cost,
                       currency = excluded.currency,
                       exchange_rate = excluded.exchange_rate,
                       created_at = excluded.created_at,
                       pass_date = excluded.pass_date,
                       breach_date = excluded.breach_date",
                )
                .map_err(|e| e.to_string())?;

            for a in accounts {
                if let Some(a_obj) = a.as_object() {
                    let id = ensure_id(a_obj.get("id"));
                    let raw_size = val_to_f64(a_obj.get("size"), 50000.0);
                    let size = if raw_size > 0.0 { raw_size } else { 50000.0 };
                    let initial_balance = val_to_f64(a_obj.get("initial_balance"), size);
                    let current_balance = val_to_f64(a_obj.get("current_balance"), initial_balance);
                    let cost = val_to_f64(a_obj.get("cost"), 0.0);
                    let raw_rate = val_to_f64(a_obj.get("exchange_rate"), 1.1583);
                    let rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
                    let created_at = val_to_opt_string(a_obj.get("created_at"))
                        .or_else(|| val_to_opt_string(a_obj.get("date")))
                        .unwrap_or_else(now_iso);

                    stmt.execute(params![
                        id,
                        val_to_opt_string(a_obj.get("user_id"))
                            .unwrap_or_else(|| "default_user".to_string()),
                        val_to_opt_string(a_obj.get("company_id")),
                        val_to_opt_string(a_obj.get("name"))
                            .unwrap_or_else(|| "Cuenta".to_string()),
                        val_to_opt_string(a_obj.get("type"))
                            .unwrap_or_else(|| "evaluation".to_string()),
                        val_to_opt_string(a_obj.get("state"))
                            .unwrap_or_else(|| "in_progress".to_string()),
                        size,
                        initial_balance,
                        current_balance,
                        cost,
                        val_to_opt_string(a_obj.get("currency"))
                            .unwrap_or_else(|| "USD".to_string()),
                        rate,
                        created_at,
                        val_to_opt_string(a_obj.get("pass_date")),
                        val_to_opt_string(a_obj.get("breach_date")),
                    ])
                    .map_err(|e| e.to_string())?;
                }
            }
        }

        // 3. Transactions (map orphan account_id to NULL to satisfy FK constraint)
        if let Some(Value::Array(transactions)) = obj.get("transactions") {
            let valid_account_ids: HashSet<String> = {
                let mut id_stmt = tx
                    .prepare("SELECT id FROM accounts")
                    .map_err(|e| e.to_string())?;
                let rows = id_stmt
                    .query_map([], |row| row.get::<_, String>(0))
                    .map_err(|e| e.to_string())?;
                rows.filter_map(|r| r.ok()).collect()
            };

            let mut stmt = tx
                .prepare(
                    "INSERT OR REPLACE INTO transactions
                     (id, account_id, user_id, type, amount, fee, exchange_rate, amount_eur, payout_platform, date, created_at, receipt_url)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
                )
                .map_err(|e| e.to_string())?;

            for t in transactions {
                if let Some(t_obj) = t.as_object() {
                    let tx_type = match val_to_opt_string(t_obj.get("type")) {
                        Some(s) if !s.trim().is_empty() => s,
                        _ => continue,
                    };
                    let id = ensure_id(t_obj.get("id"));
                    let raw_rate = val_to_f64(t_obj.get("exchange_rate"), 1.1583);
                    let rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
                    let amt = val_to_f64(t_obj.get("amount"), 0.0);
                    let fee = val_to_f64(t_obj.get("fee"), 0.0);
                    let explicit_eur = val_to_opt_f64(t_obj.get("amount_eur"));
                    let amt_eur = match explicit_eur {
                        Some(v) if v > 0.0 || amt == 0.0 => round2(v),
                        _ => round2(amt / rate),
                    };
                    let safe_account_id = val_to_opt_string(t_obj.get("account_id"))
                        .filter(|aid| valid_account_ids.contains(aid));

                    stmt.execute(params![
                        id,
                        safe_account_id,
                        val_to_opt_string(t_obj.get("user_id"))
                            .unwrap_or_else(|| "default_user".to_string()),
                        tx_type,
                        amt,
                        fee,
                        rate,
                        amt_eur,
                        val_to_opt_string(t_obj.get("payout_platform")),
                        val_to_opt_string(t_obj.get("date")).unwrap_or_else(today_ymd),
                        val_to_opt_string(t_obj.get("created_at")).unwrap_or_else(now_iso),
                        val_to_opt_string(t_obj.get("receipt_url")),
                    ])
                    .map_err(|e| e.to_string())?;
                }
            }
        }

        // 4. Deductibles
        if let Some(Value::Array(deductibles)) = obj.get("deductibleExpenses") {
            let mut stmt = tx
                .prepare(
                    "INSERT OR REPLACE INTO deductible_expenses
                     (id, user_id, concept, amount, exchange_rate, amount_eur, date, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                )
                .map_err(|e| e.to_string())?;
            for d in deductibles {
                if let Some(d_obj) = d.as_object() {
                    let concept = match val_to_opt_string(d_obj.get("concept")) {
                        Some(s) if !s.trim().is_empty() => s,
                        _ => continue,
                    };
                    let id = ensure_id(d_obj.get("id"));
                    let raw_rate = val_to_f64(d_obj.get("exchange_rate"), 1.1583);
                    let rate = if raw_rate > 0.0 { raw_rate } else { 1.1583 };
                    let amt = val_to_f64(d_obj.get("amount"), 0.0);
                    let explicit_eur = val_to_opt_f64(d_obj.get("amount_eur"));
                    let amt_eur = match explicit_eur {
                        Some(v) if v > 0.0 || amt == 0.0 => round2(v),
                        _ => round2(amt / rate),
                    };

                    stmt.execute(params![
                        id,
                        val_to_opt_string(d_obj.get("user_id"))
                            .unwrap_or_else(|| "default_user".to_string()),
                        concept,
                        amt,
                        rate,
                        amt_eur,
                        val_to_opt_string(d_obj.get("date")).unwrap_or_else(today_ymd),
                        val_to_opt_string(d_obj.get("created_at")).unwrap_or_else(now_iso),
                    ])
                    .map_err(|e| e.to_string())?;
                }
            }
        }

        // 5. Settings
        if let Some(Value::Object(settings)) = obj.get("settings") {
            let mut stmt = tx
                .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)")
                .map_err(|e| e.to_string())?;
            for (k, v) in settings {
                if k.is_empty() {
                    continue;
                }
                if let Some(val_str) = setting_value_to_string(v) {
                    stmt.execute(params![k, val_str])
                        .map_err(|e| e.to_string())?;
                }
            }
        }

        tx.commit().map_err(|e| e.to_string())?;
    }

    get_bootstrap_data(conn)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn test_conn() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        init_schema_and_defaults(&conn).unwrap();
        conn
    }

    #[test]
    fn seeds_73_companies_and_defaults() {
        let conn = test_conn();
        let boot = get_bootstrap_data(&conn).unwrap();
        assert_eq!(boot.companies.len(), 73);
        assert_eq!(boot.settings.get("currency"), Some(&json!("USD")));
        assert_eq!(boot.settings.get("theme"), Some(&json!("dark")));
    }

    #[test]
    fn account_crud_preserves_zero_balance_and_maps_date_safely() {
        let conn = test_conn();
        let acc = create_account(
            &conn,
            &json!({
                "id": "acc-1",
                "company_id": "71d09e09-460e-40bd-bdae-ca0dfa6fcc4f",
                "name": "Topstep 50K",
                "size": "50000",
                "current_balance": 0,
                "cost": 49,
                "exchange_rate": 1.1
            }),
        )
        .unwrap();
        assert_eq!(acc.current_balance, 0.0);
        assert_eq!(acc.size, 50000.0);

        let updated = update_account(
            &conn,
            "acc-1",
            &json!({
                "name": "Topstep Renamed",
                "date": "2026-04-15",
                "name = 'hacked'; DROP TABLE accounts; --": "evil",
                "unknown_column": 999
            }),
        )
        .unwrap()
        .unwrap();
        assert_eq!(updated.name, "Topstep Renamed");
        assert_eq!(updated.created_at, "2026-04-15");
    }

    #[test]
    fn transaction_crud_recalculates_eur_and_cascades() {
        let conn = test_conn();
        create_account(&conn, &json!({ "id": "acc-1", "name": "Live 100K" })).unwrap();
        let tx = create_transaction(
            &conn,
            &json!({
                "id": "tx-1",
                "account_id": "acc-1",
                "type": "withdrawal",
                "amount": 1200,
                "fee": 15,
                "exchange_rate": 1.2,
                "date": "2026-05-01"
            }),
        )
        .unwrap();
        assert_eq!(tx.amount_eur, 1000.0);

        let updated = update_transaction(&conn, "tx-1", &json!({ "amount": 2400 }))
            .unwrap()
            .unwrap();
        assert_eq!(updated.amount, 2400.0);
        assert_eq!(updated.amount_eur, 2000.0);

        assert!(delete_account(&conn, "acc-1").unwrap());
        let boot = get_bootstrap_data(&conn).unwrap();
        assert!(boot.transactions.is_empty());
    }

    #[test]
    fn import_merge_and_replace_handles_orphans_and_preserves_transactions() {
        let mut conn = test_conn();
        create_account(
            &conn,
            &json!({ "id": "keep-1", "name": "Keep", "current_balance": 0 }),
        )
        .unwrap();
        create_transaction(
            &conn,
            &json!({
                "id": "keep-tx",
                "account_id": "keep-1",
                "type": "evaluation",
                "amount": 100,
                "exchange_rate": 1.0,
                "date": "2026-01-01"
            }),
        )
        .unwrap();

        // Merge import must update account in-place without triggering ON DELETE CASCADE
        let merged = import_database_data(
            &mut conn,
            &json!({
                "accounts": [{ "id": "keep-1", "name": "Keep Updated", "current_balance": 0 }]
            }),
        )
        .unwrap();
        assert_eq!(merged.accounts[0].name, "Keep Updated");
        assert_eq!(merged.accounts[0].current_balance, 0.0);
        assert_eq!(merged.transactions.len(), 1);

        // Replace import handles orphan account_id cleanly
        let replaced = import_database_data(
            &mut conn,
            &json!({
                "replace": true,
                "accounts": [{ "id": "new-1", "name": "New Acc", "current_balance": 0 }],
                "transactions": [
                    { "id": "orphan-1", "account_id": "missing-999", "type": "reset", "amount": 35, "exchange_rate": 1.0 }
                ],
                "settings": { "currency": "EUR", "skip_null": null }
            }),
        )
        .unwrap();
        assert_eq!(replaced.accounts.len(), 1);
        assert_eq!(replaced.accounts[0].id, "new-1");
        assert_eq!(replaced.accounts[0].current_balance, 0.0);
        assert_eq!(replaced.transactions.len(), 1);
        assert_eq!(replaced.transactions[0].account_id, None);
        assert_eq!(replaced.settings.get("currency"), Some(&json!("EUR")));
        assert!(!replaced.settings.contains_key("skip_null"));
    }

    #[test]
    fn reset_sample_restores_deleted_default_companies() {
        let conn = test_conn();
        delete_company(&conn, "71d09e09-460e-40bd-bdae-ca0dfa6fcc4f").unwrap();
        assert_eq!(get_bootstrap_data(&conn).unwrap().companies.len(), 72);

        let reset = reset_database(&conn, "sample").unwrap();
        assert_eq!(reset.companies.len(), 73);
    }
}
