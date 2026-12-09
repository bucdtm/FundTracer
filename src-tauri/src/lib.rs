pub mod db;

use db::{Account, BootstrapData, Company, DeductibleExpense, Transaction};
use rusqlite::Connection;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Manager, State};

pub struct DbState(pub Mutex<Connection>);

fn resolve_db_path(app: &tauri::App) -> Result<PathBuf, String> {
    if let Ok(env_path) = std::env::var("DB_PATH") {
        let trimmed = env_path.trim();
        if !trimmed.is_empty() {
            return Ok(PathBuf::from(trimmed));
        }
    }

    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("No se pudo resolver app_data_dir: {}", e))?;
    fs::create_dir_all(&app_data_dir)
        .map_err(|e| format!("No se pudo crear el directorio de datos: {}", e))?;
    let target_path = app_data_dir.join("fundtracer.db");

    // Seamless one-time migration if an existing database exists from a previous install or web mode
    if !target_path.exists() {
        let mut candidates = Vec::new();
        if let Some(parent_dir) = app_data_dir.parent() {
            candidates.push(parent_dir.join("com.bucdtm.fundtrace").join("fundtrace.db"));
        }
        if let Ok(exe_path) = std::env::current_exe() {
            if let Some(exe_dir) = exe_path.parent() {
                candidates.push(exe_dir.join("data").join("fundtrace.db"));
            }
        }
        if let Ok(cwd) = std::env::current_dir() {
            candidates.push(cwd.join("data").join("fundtrace.db"));
        }
        for legacy in candidates {
            if legacy.exists() && legacy.is_file() {
                let _ = fs::copy(&legacy, &target_path);
                break;
            }
        }
    }

    Ok(target_path)
}

#[tauri::command]
fn get_bootstrap(state: State<'_, DbState>) -> Result<BootstrapData, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::get_bootstrap_data(&conn)
}

#[tauri::command]
fn create_account(state: State<'_, DbState>, acc: Value) -> Result<Account, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::create_account(&conn, &acc)
}

#[tauri::command]
fn update_account(
    state: State<'_, DbState>,
    id: String,
    updates: Value,
) -> Result<Option<Account>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::update_account(&conn, &id, &updates)
}

#[tauri::command]
fn delete_account(state: State<'_, DbState>, id: String) -> Result<bool, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::delete_account(&conn, &id)
}

#[tauri::command]
fn create_transaction(state: State<'_, DbState>, tx: Value) -> Result<Transaction, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::create_transaction(&conn, &tx)
}

#[tauri::command]
fn update_transaction(
    state: State<'_, DbState>,
    id: String,
    updates: Value,
) -> Result<Option<Transaction>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::update_transaction(&conn, &id, &updates)
}

#[tauri::command]
fn delete_transaction(state: State<'_, DbState>, id: String) -> Result<bool, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::delete_transaction(&conn, &id)
}

#[tauri::command]
fn create_deductible(state: State<'_, DbState>, exp: Value) -> Result<DeductibleExpense, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::create_deductible(&conn, &exp)
}

#[tauri::command]
fn delete_deductible(state: State<'_, DbState>, id: String) -> Result<bool, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::delete_deductible(&conn, &id)
}

#[tauri::command]
fn create_company(state: State<'_, DbState>, comp: Value) -> Result<Company, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::create_company(&conn, &comp)
}

#[tauri::command]
fn delete_company(state: State<'_, DbState>, id: String) -> Result<bool, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::delete_company(&conn, &id)
}

#[tauri::command]
fn update_settings(state: State<'_, DbState>, settings: Value) -> Result<bool, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    db::update_settings(&conn, &settings)
}

#[tauri::command]
fn reset_data(state: State<'_, DbState>, mode: Option<String>) -> Result<BootstrapData, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    let effective_mode = mode.as_deref().unwrap_or("sample");
    db::reset_database(&conn, effective_mode)
}

#[tauri::command]
fn import_data(state: State<'_, DbState>, payload: Value) -> Result<BootstrapData, String> {
    let mut conn = state.0.lock().map_err(|e| e.to_string())?;
    db::import_database_data(&mut conn, &payload)
}

#[cfg(target_os = "windows")]
fn native_save_json_dialog(default_filename: &str) -> Option<PathBuf> {
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use windows_sys::Win32::UI::Controls::Dialogs::{
        GetSaveFileNameW, OFN_NOCHANGEDIR, OFN_OVERWRITEPROMPT, OFN_PATHMUSTEXIST, OPENFILENAMEW,
    };

    let mut file_buf: Vec<u16> = default_filename.encode_utf16().collect();
    file_buf.push(0);
    if file_buf.len() < 1024 {
        file_buf.resize(1024, 0);
    }

    let filter: Vec<u16> =
        "Copia de seguridad de FundTracer (*.json)\0*.json\0Todos los archivos (*.*)\0*.*\0\0"
            .encode_utf16()
            .collect();
    let def_ext: Vec<u16> = "json\0".encode_utf16().collect();
    let title: Vec<u16> = "Guardar copia de seguridad de FundTracer\0"
        .encode_utf16()
        .collect();

    let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
    ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
    ofn.lpstrFilter = filter.as_ptr();
    ofn.nFilterIndex = 1;
    ofn.lpstrFile = file_buf.as_mut_ptr();
    ofn.nMaxFile = file_buf.len() as u32;
    ofn.lpstrTitle = title.as_ptr();
    ofn.lpstrDefExt = def_ext.as_ptr();
    ofn.Flags = OFN_OVERWRITEPROMPT | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR;

    let ok = unsafe { GetSaveFileNameW(&mut ofn) };
    if ok == 0 {
        return None;
    }

    let end = file_buf
        .iter()
        .position(|&c| c == 0)
        .unwrap_or(file_buf.len());
    Some(PathBuf::from(OsString::from_wide(&file_buf[..end])))
}

#[cfg(not(target_os = "windows"))]
fn native_save_json_dialog(_default_filename: &str) -> Option<PathBuf> {
    None
}

#[tauri::command]
async fn save_backup_file(filename: String, content: String) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || {
        if let Some(path) = native_save_json_dialog(&filename) {
            fs::write(&path, content.as_bytes())
                .map_err(|e| format!("No se pudo escribir el archivo de respaldo: {}", e))?;
            Ok(true)
        } else {
            Ok(false)
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(target_os = "windows")]
fn native_open_url(url: &str) -> Result<(), String> {
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

    let verb: Vec<u16> = "open\0".encode_utf16().collect();
    let target: Vec<u16> = format!("{}\0", url).encode_utf16().collect();
    let res = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            verb.as_ptr(),
            target.as_ptr(),
            std::ptr::null(),
            std::ptr::null(),
            SW_SHOWNORMAL,
        )
    };
    if (res as isize) <= 32 {
        return Err("No se pudo abrir el enlace en el navegador del sistema.".to_string());
    }
    Ok(())
}

#[cfg(not(target_os = "windows"))]
fn native_open_url(_url: &str) -> Result<(), String> {
    Err("Apertura externa no soportada en esta plataforma.".to_string())
}

#[tauri::command]
fn open_external_url(url: String) -> Result<bool, String> {
    let trimmed = url.trim();
    if !trimmed.starts_with("https://") && !trimmed.starts_with("http://") {
        return Err("Solo se permiten enlaces HTTP/HTTPS.".to_string());
    }
    native_open_url(trimmed)?;
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let db_path = resolve_db_path(app)?;
            let conn = db::open_and_init_db(&db_path)?;
            app.manage(DbState(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_bootstrap,
            create_account,
            update_account,
            delete_account,
            create_transaction,
            update_transaction,
            delete_transaction,
            create_deductible,
            delete_deductible,
            create_company,
            delete_company,
            update_settings,
            reset_data,
            import_data,
            save_backup_file,
            open_external_url
        ])
        .run(tauri::generate_context!())
        .expect("error while running FundTracer application");
}
