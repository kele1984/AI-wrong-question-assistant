// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod db;

fn main() {
    tauri::Builder::default()
        .manage(db::init_db())
        .invoke_handler(tauri::generate_handler![
            commands::add_question,
            commands::get_questions,
            commands::save_api_key,
            commands::get_api_key_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
