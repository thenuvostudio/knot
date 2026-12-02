//! Knot's Rust back end.
//!
//! Pages live as Markdown files in a folder you choose (the "vault"), like Obsidian:
//!   <vault>/<Page title>.md       one file per star/page (YAML front matter + Markdown body)
//!   <vault>/.knot/sky.json        tags, knots, background and other sky settings
//!   <vault>/.knot/trash/          deleted pages are moved here, never erased
//!   <vault>/attachments/          whiteboards (`*.excalidraw`, also opens in excalidraw.com / Obsidian)
//!
//! The chosen folder is remembered in `<app data dir>/config.json`. Every file command works
//! only inside that folder and only on plain `*.md` names, so the front end can't touch
//! anything else on disk.
//!
//! `load_library` is kept so a library saved by the earlier single-file version
//! (`<app data dir>/library.json`) can be moved into a vault.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

/* ---------------- app config: which folder is the vault ---------------- */

#[derive(Serialize, Deserialize, Default)]
struct Config {
    vault: Option<String>,
}

fn app_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("could not find the app data folder: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("could not create {}: {e}", dir.display()))?;
    Ok(dir)
}

fn read_config(app: &AppHandle) -> Config {
    app_dir(app)
        .ok()
        .and_then(|d| fs::read_to_string(d.join("config.json")).ok())
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default()
}

fn write_config(app: &AppHandle, cfg: &Config) -> Result<(), String> {
    let text = serde_json::to_string_pretty(cfg).map_err(|e| e.to_string())?;
    write_atomic(&app_dir(app)?.join("config.json"), &text)
}

/// The configured vault folder, if it is set and still exists.
fn vault(app: &AppHandle) -> Result<PathBuf, String> {
    let p = read_config(app).vault.ok_or("no folder chosen yet")?;
    let p = PathBuf::from(p);
    if !p.is_dir() {
        return Err(format!("the folder {} is missing", p.display()));
    }
    Ok(p)
}

/* ---------------- helpers ---------------- */

fn write_atomic(path: &Path, text: &str) -> Result<(), String> {
    let tmp = path.with_extension("knot-tmp");
    fs::write(&tmp, text).map_err(|e| format!("could not write {}: {e}", tmp.display()))?;
    fs::rename(&tmp, path).map_err(|e| format!("could not save {}: {e}", path.display()))
}

/// Only plain Markdown file names directly inside the vault are allowed.
fn page_name(name: &str) -> Result<&str, String> {
    let bad = name.is_empty()
        || name.starts_with('.')
        || name.contains('/')
        || name.contains('\\')
        || name.contains("..")
        || !name.to_lowercase().ends_with(".md");
    if bad {
        Err(format!("not a valid page file name: {name:?}"))
    } else {
        Ok(name)
    }
}

fn knot_dir(vault: &Path) -> Result<PathBuf, String> {
    let d = vault.join(".knot");
    fs::create_dir_all(&d).map_err(|e| format!("could not create {}: {e}", d.display()))?;
    Ok(d)
}

/* ---------------- vault commands ---------------- */

#[derive(Serialize)]
struct VaultInfo {
    path: String,
    /// true when the folder has no Markdown pages and no Knot data yet
    empty: bool,
}

fn info(path: &Path) -> VaultInfo {
    let has_pages = fs::read_dir(path)
        .map(|it| it.flatten().any(|e| e.file_name().to_string_lossy().to_lowercase().ends_with(".md")))
        .unwrap_or(false);
    VaultInfo {
        path: path.display().to_string(),
        empty: !has_pages && !path.join(".knot").join("sky.json").exists(),
    }
}

#[tauri::command]
fn get_vault(app: AppHandle) -> Option<VaultInfo> {
    vault(&app).ok().map(|p| info(&p))
}

/// Use `path` as the vault. Checks that Knot can write there (this is also when macOS asks
/// for permission if the folder is in Desktop, Documents or iCloud Drive).
#[tauri::command]
fn set_vault(app: AppHandle, path: String) -> Result<VaultInfo, String> {
    let p = PathBuf::from(&path);
    if !p.is_dir() {
        return Err(format!("{path} is not a folder"));
    }
    let probe = knot_dir(&p)?.join(".write-test");
    fs::write(&probe, b"ok").map_err(|e| format!("Knot can't write to {path}: {e}"))?;
    let _ = fs::remove_file(&probe);
    let p = p.canonicalize().unwrap_or(p);
    write_config(&app, &Config { vault: Some(p.display().to_string()) })?;
    Ok(info(&p))
}

#[derive(Serialize)]
struct PageFile {
    file: String,
    content: String,
    modified: u64,
}

#[derive(Serialize)]
struct VaultData {
    pages: Vec<PageFile>,
    sky: Option<String>,
}

#[tauri::command]
fn read_vault(app: AppHandle) -> Result<VaultData, String> {
    let v = vault(&app)?;
    let mut pages = Vec::new();
    for entry in fs::read_dir(&v).map_err(|e| format!("could not read {}: {e}", v.display()))?.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if page_name(&name).is_err() || !entry.path().is_file() {
            continue;
        }
        let content = fs::read_to_string(entry.path()).map_err(|e| format!("could not read {name}: {e}"))?;
        let modified = entry
            .metadata()
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);
        pages.push(PageFile { file: name, content, modified });
    }
    pages.sort_by(|a, b| a.file.cmp(&b.file));
    let sky = fs::read_to_string(v.join(".knot").join("sky.json")).ok();
    Ok(VaultData { pages, sky })
}

#[tauri::command]
fn write_page(app: AppHandle, file: String, content: String) -> Result<(), String> {
    let v = vault(&app)?;
    write_atomic(&v.join(page_name(&file)?), &content)
}

#[tauri::command]
fn rename_page(app: AppHandle, from: String, to: String) -> Result<(), String> {
    let v = vault(&app)?;
    let (a, b) = (v.join(page_name(&from)?), v.join(page_name(&to)?));
    if b.exists() && from.to_lowercase() != to.to_lowercase() {
        return Err(format!("{to} already exists"));
    }
    fs::rename(&a, &b).map_err(|e| format!("could not rename {from} to {to}: {e}"))
}

/// Move a page file into `.knot/trash/` (never deletes it).
#[tauri::command]
fn trash_page(app: AppHandle, file: String) -> Result<(), String> {
    let v = vault(&app)?;
    let src = v.join(page_name(&file)?);
    if !src.exists() {
        return Ok(());
    }
    let trash = knot_dir(&v)?.join("trash");
    fs::create_dir_all(&trash).map_err(|e| e.to_string())?;
    let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    fs::rename(&src, trash.join(format!("{stamp}-{file}"))).map_err(|e| format!("could not move {file} to the trash: {e}"))
}

#[tauri::command]
fn write_sky(app: AppHandle, content: String) -> Result<(), String> {
    let v = vault(&app)?;
    write_atomic(&knot_dir(&v)?.join("sky.json"), &content)
}

/* ---------------- attachments (whiteboards) ---------------- */

/// Only plain whiteboard file names like `wb-abc123.excalidraw` are allowed.
fn attachment_name(name: &str) -> Result<&str, String> {
    let ok = !name.is_empty()
        && !name.starts_with('.')
        && name.to_lowercase().ends_with(".excalidraw")
        && name.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
        && !name.contains("..");
    if ok { Ok(name) } else { Err(format!("not a valid attachment name: {name:?}")) }
}

fn attachments_dir(vault: &Path) -> Result<PathBuf, String> {
    let d = vault.join("attachments");
    fs::create_dir_all(&d).map_err(|e| format!("could not create {}: {e}", d.display()))?;
    Ok(d)
}

#[tauri::command]
fn read_attachment(app: AppHandle, name: String) -> Result<Option<String>, String> {
    let v = vault(&app)?;
    let p = v.join("attachments").join(attachment_name(&name)?);
    if !p.exists() {
        return Ok(None);
    }
    fs::read_to_string(&p).map(Some).map_err(|e| format!("could not read {name}: {e}"))
}

#[tauri::command]
fn write_attachment(app: AppHandle, name: String, content: String) -> Result<(), String> {
    let v = vault(&app)?;
    write_atomic(&attachments_dir(&v)?.join(attachment_name(&name)?), &content)
}

/* ---------------- legacy single-file library ---------------- */

#[tauri::command]
fn load_library(app: AppHandle) -> Result<Option<serde_json::Value>, String> {
    let path = app_dir(&app)?.join("library.json");
    if !path.exists() {
        return Ok(None);
    }
    let text = fs::read_to_string(&path).map_err(|e| format!("could not read {}: {e}", path.display()))?;
    Ok(serde_json::from_str(&text).ok())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_vault,
            set_vault,
            read_vault,
            write_page,
            rename_page,
            trash_page,
            write_sky,
            read_attachment,
            write_attachment,
            load_library
        ])
        .run(tauri::generate_context!())
        .expect("error while running Knot");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn page_names_are_restricted() {
        assert!(page_name("Trip to Kyoto.md").is_ok());
        assert!(page_name("notes.MD").is_ok());
        for bad in ["", ".hidden.md", "../x.md", "a/b.md", "a\\b.md", "x.txt", "..md"] {
            assert!(page_name(bad).is_err(), "{bad} should be rejected");
        }
    }

    #[test]
    fn attachment_names_are_restricted() {
        assert!(attachment_name("wb-k3x9.excalidraw").is_ok());
        for bad in ["", ".x.excalidraw", "../wb.excalidraw", "a/b.excalidraw", "wb.md", "wb x.excalidraw", "wb..excalidraw"] {
            assert!(attachment_name(bad).is_err(), "{bad} should be rejected");
        }
    }

    #[test]
    fn atomic_write_and_vault_info() {
        let dir = std::env::temp_dir().join(format!("knot-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        assert!(info(&dir).empty);
        write_atomic(&dir.join("A.md"), "# hi").unwrap();
        assert_eq!(fs::read_to_string(dir.join("A.md")).unwrap(), "# hi");
        assert!(!dir.join("A.knot-tmp").exists());
        assert!(!info(&dir).empty);
        fs::remove_dir_all(&dir).unwrap();
    }
}
