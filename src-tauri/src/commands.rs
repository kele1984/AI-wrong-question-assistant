use crate::db;
use serde::{Deserialize, Serialize};
use tauri::State;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize)]
pub struct AddQuestionInput {
    pub subject: String,
    pub question_text: String,
    pub wrong_answer: String,
    pub source: Option<String>,
}

#[tauri::command]
pub async fn add_question(
    state: State<'_, db::AppState>,
    input: AddQuestionInput,
) -> Result<i64, String> {
    let uuid = Uuid::new_v4().to_string();

    let question = db::WrongQuestion {
        id: None,
        uuid,
        user_id: "local".to_string(),
        subject: input.subject,
        question_text: input.question_text,
        wrong_answer: input.wrong_answer,
        created_at: String::new(),
        updated_at: String::new(),
    };

    db::add_wrong_question(&state, &question)
}

#[tauri::command]
pub async fn get_questions(
    state: State<'_, db::AppState>,
) -> Result<Vec<db::WrongQuestion>, String> {
    db::get_wrong_questions(&state)
}

#[tauri::command]
pub async fn save_api_key(
    state: State<'_, db::AppState>,
    provider: String,
    api_key: String,
) -> Result<(), String> {
    db::save_api_key(&state, &provider, &api_key)
}

#[tauri::command]
pub async fn get_api_key_status(
    state: State<'_, db::AppState>,
) -> Result<ApiKeyStatus, String> {
    let config = db::get_config(&state)?;
    Ok(ApiKeyStatus {
        deepseek: config.api_key_deepseek.is_some(),
        ocr: false,
    })
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ApiKeyStatus {
    pub deepseek: bool,
    pub ocr: bool,
}
