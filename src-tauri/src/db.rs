use chrono::Utc;
use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::State;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WrongQuestion {
    pub id: Option<i64>,
    pub uuid: String,
    pub user_id: String,
    pub subject: String,
    pub question_text: String,
    pub wrong_answer: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AppConfig {
    pub id: Option<i64>,
    pub user_id: String,
    pub api_key_deepseek: Option<String>,
    pub active_llm: String,
    pub created_at: String,
    pub updated_at: String,
}

pub struct AppState {
    pub conn: Mutex<Connection>,
}

pub fn init_db() -> AppState {
    let path = get_db_path();
    let conn = Connection::open(path).expect("Failed to open database");

    // 创建表结构
    create_tables(&conn).expect("Failed to create tables");

    // 初始化配置
    init_config(&conn).expect("Failed to initialize config");

    AppState {
        conn: Mutex::new(conn),
    }
}

fn get_db_path() -> PathBuf {
    let app_dir = dirs::data_dir()
        .expect("Failed to get data directory")
        .join("ai-wrong-question-assistant");

    std::fs::create_dir_all(&app_dir).expect("Failed to create data directory");
    app_dir.join("wrong_questions.db")
}

fn create_tables(conn: &Connection) -> Result<()> {
    // 创建错题表
    conn.execute(
        r#"
        CREATE TABLE IF NOT EXISTS wrong_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            uuid TEXT UNIQUE NOT NULL,
            user_id TEXT NOT NULL DEFAULT 'local',
            subject TEXT NOT NULL,
            question_text TEXT NOT NULL,
            question_images TEXT,
            wrong_answer TEXT NOT NULL,
            correct_answer TEXT,
            error_type TEXT,
            error_detail TEXT,
            error_modified INTEGER DEFAULT 0,
            knowledge_points TEXT,
            difficulty TEXT,
            solution_steps TEXT,
            solution_modified INTEGER DEFAULT 0,
            tips TEXT,
            tips_modified INTEGER DEFAULT 0,
            textbook_id TEXT,
            chapter_path TEXT,
            chapter_title TEXT,
            mapping_confidence REAL,
            similar_questions TEXT,
            similar_generated INTEGER DEFAULT 0,
            question_type TEXT,
            tags TEXT,
            review_count INTEGER DEFAULT 0,
            review_stage INTEGER DEFAULT 0,
            next_review_at TEXT,
            last_review_at TEXT,
            mastered INTEGER DEFAULT 0,
            source TEXT,
            batch_id TEXT,
            question_hash TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        "#,
        [],
    )?;

    // 创建配置表
    conn.execute(
        r#"
        CREATE TABLE IF NOT EXISTS app_config (
            id INTEGER PRIMARY KEY,
            user_id TEXT DEFAULT 'local',
            api_key_deepseek TEXT,
            api_key_ocr TEXT,
            active_llm TEXT DEFAULT 'deepseek',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        "#,
        [],
    )?;

    // 创建索引
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_wq_user ON wrong_questions(user_id)",
        [],
    )?;
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_wq_subject ON wrong_questions(subject)",
        [],
    )?;

    Ok(())
}

fn init_config(conn: &Connection) -> Result<()> {
    let now = Utc::now().to_rfc3339();

    // 检查配置是否存在
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM app_config", [], |row| row.get(0))?;

    if count == 0 {
        conn.execute(
            "INSERT INTO app_config (user_id, active_llm, created_at, updated_at) VALUES (?1, ?2, ?3, ?4)",
            params!["local", "deepseek", now, now],
        )?;
    }

    Ok(())
}

pub fn add_wrong_question(
    state: &State<AppState>,
    question: &WrongQuestion,
) -> Result<i64, String> {
    let now = Utc::now().to_rfc3339();
    let conn = state.conn.lock().map_err(|e| e.to_string())?;

    conn
        .execute(
            r#"
            INSERT INTO wrong_questions (
                uuid, user_id, subject, question_text, wrong_answer,
                created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
            "#,
            params![
                question.uuid,
                question.user_id,
                question.subject,
                question.question_text,
                question.wrong_answer,
                now,
                now,
            ],
        )
        .map_err(|e| e.to_string())?;

    Ok(conn.last_insert_rowid())
}

pub fn get_wrong_questions(state: &State<AppState>) -> Result<Vec<WrongQuestion>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, uuid, user_id, subject, question_text, wrong_answer, created_at, updated_at FROM wrong_questions ORDER BY created_at DESC")
        .map_err(|e| e.to_string())?;

    let questions = stmt
        .query_map([], |row| {
            Ok(WrongQuestion {
                id: row.get(0)?,
                uuid: row.get(1)?,
                user_id: row.get(2)?,
                subject: row.get(3)?,
                question_text: row.get(4)?,
                wrong_answer: row.get(5)?,
                created_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(questions)
}

pub fn get_config(state: &State<AppState>) -> Result<AppConfig, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, user_id, api_key_deepseek, active_llm, created_at, updated_at FROM app_config LIMIT 1")
        .map_err(|e| e.to_string())?;

    let config = stmt
        .query_row([], |row| {
            Ok(AppConfig {
                id: row.get(0)?,
                user_id: row.get(1)?,
                api_key_deepseek: row.get(2)?,
                active_llm: row.get(3)?,
                created_at: row.get(4)?,
                updated_at: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?;

    Ok(config)
}

pub fn save_api_key(
    state: &State<AppState>,
    provider: &str,
    api_key: &str,
) -> Result<(), String> {
    let now = Utc::now().to_rfc3339();
    let conn = state.conn.lock().map_err(|e| e.to_string())?;

    match provider {
        "deepseek" => {
            conn
                .execute(
                    "UPDATE app_config SET api_key_deepseek = ?1, updated_at = ?2 WHERE user_id = 'local'",
                    params![api_key, now],
                )
                .map_err(|e| e.to_string())?;
        }
        _ => {
            return Err("Unknown provider".to_string());
        }
    }

    Ok(())
}
