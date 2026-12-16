use std::{thread, time::Duration};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager, WebviewUrl, WebviewWindowBuilder,
};

#[cfg(target_os = "windows")]
mod desktop_wallpaper {
    use windows_sys::Win32::Foundation::{BOOL, FALSE, HWND, LPARAM, RECT, TRUE};
    use windows_sys::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        EnumWindows, FindWindowExW, FindWindowW, GetClassNameW, GetForegroundWindow,
        GetSystemMetrics, GetWindowRect, GetWindowThreadProcessId, IsWindowVisible, IsZoomed,
        SendMessageTimeoutW, SetParent, SetWindowPos, ShowWindow, SMTO_NORMAL,
        SM_CXVIRTUALSCREEN, SM_CYVIRTUALSCREEN, SWP_NOACTIVATE, SWP_NOZORDER, SW_SHOW,
    };

    fn to_wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    unsafe extern "system" fn enum_windows_proc(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let shell_view = FindWindowExW(
            hwnd,
            std::ptr::null_mut(),
            to_wide("SHELLDLL_DefView").as_ptr(),
            std::ptr::null(),
        );

        if !shell_view.is_null() {
            let worker_w = FindWindowExW(
                std::ptr::null_mut(),
                hwnd,
                to_wide("WorkerW").as_ptr(),
                std::ptr::null(),
            );

            if !worker_w.is_null() {
                let target_ptr = lparam as *mut HWND;
                *target_ptr = worker_w;
                return FALSE;
            }
        }
        TRUE
    }

    pub fn attach_to_desktop(tauri_hwnd: HWND) {
        unsafe {
            let progman = FindWindowW(to_wide("Progman").as_ptr(), std::ptr::null());

            let mut result: usize = 0;
            SendMessageTimeoutW(progman, 0x052C, 0, 0, SMTO_NORMAL, 1000, &mut result);

            let mut worker_w: HWND = std::ptr::null_mut();
            EnumWindows(
                Some(enum_windows_proc),
                &mut worker_w as *mut HWND as LPARAM,
            );

            if worker_w.is_null() && !progman.is_null() {
                worker_w = FindWindowExW(
                    progman,
                    std::ptr::null_mut(),
                    to_wide("WorkerW").as_ptr(),
                    std::ptr::null(),
                );
            }

            if !worker_w.is_null() {
                SetParent(tauri_hwnd, worker_w);

                let width = GetSystemMetrics(SM_CXVIRTUALSCREEN);
                let height = GetSystemMetrics(SM_CYVIRTUALSCREEN);

                SetWindowPos(
                    tauri_hwnd,
                    std::ptr::null_mut(),
                    0,
                    0,
                    width,
                    height,
                    SWP_NOZORDER | SWP_NOACTIVATE,
                );
                ShowWindow(tauri_hwnd, SW_SHOW);
            }
        }
    }

    pub fn is_desktop_occluded() -> bool {
        unsafe {
            let fg_hwnd = GetForegroundWindow();
            if fg_hwnd.is_null() || IsWindowVisible(fg_hwnd) == 0 {
                return false;
            }

            // Jangan jeda preview jika yang aktif adalah jendela Kustomisasi AuraTab sendiri
            let mut fg_pid: u32 = 0;
            GetWindowThreadProcessId(fg_hwnd, &mut fg_pid);
            if fg_pid == std::process::id() {
                return false;
            }

            // Abaikan desktop dan taskbar bawaan Windows
            let mut class_buf = [0u16; 256];
            let len = GetClassNameW(fg_hwnd, class_buf.as_mut_ptr(), class_buf.len() as i32);
            if len > 0 {
                let class_name = String::from_utf16_lossy(&class_buf[..len as usize]);
                if matches!(
                    class_name.as_str(),
                    "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd"
                ) {
                    return false;
                }
            }

            let mut win_rect: RECT = std::mem::zeroed();
            if GetWindowRect(fg_hwnd, &mut win_rect) == 0 {
                return false;
            }

            let hmon = MonitorFromWindow(fg_hwnd, MONITOR_DEFAULTTONEAREST);
            if hmon.is_null() {
                return false;
            }

            let mut mon_info: MONITORINFO = std::mem::zeroed();
            mon_info.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
            if GetMonitorInfoW(hmon, &mut mon_info) == 0 {
                return false;
            }

            // Deteksi mode Fullscreen (game, video player, F11)
            let is_fullscreen = win_rect.left <= mon_info.rcMonitor.left
                && win_rect.top <= mon_info.rcMonitor.top
                && win_rect.right >= mon_info.rcMonitor.right
                && win_rect.bottom >= mon_info.rcMonitor.bottom;

            // Deteksi mode Maximized yang menutupi area kerja layar
            let is_maximized = IsZoomed(fg_hwnd) != 0
                && (win_rect.right - win_rect.left)
                    >= (mon_info.rcWork.right - mon_info.rcWork.left - 16)
                && (win_rect.bottom - win_rect.top)
                    >= (mon_info.rcWork.bottom - mon_info.rcWork.top - 16);

            is_fullscreen || is_maximized
        }
    }
}

fn open_settings_window(app: &tauri::AppHandle) {
    if let Some(win) = app.get_webview_window("settings") {
        let _ = win.show();
        let _ = win.set_focus();
    } else {
        let _ = WebviewWindowBuilder::new(
            app,
            "settings",
            WebviewUrl::App("newtab.html?mode=settings".into()),
        )
        .title("AuraTab — Kustomisasi")
        .inner_size(1100.0, 700.0)
        .center()
        .build();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
     .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            #[cfg(target_os = "windows")]
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(hwnd) = window.hwnd() {
                    desktop_wallpaper::attach_to_desktop(hwnd.0 as _);
                }
            }

            // Pantau aplikasi fullscreen/maximized di latar belakang untuk auto-pause
            #[cfg(target_os = "windows")]
            {
                let app_handle = app.handle().clone();
                thread::spawn(move || {
                    let mut last_occluded = false;
                    loop {
                        thread::sleep(Duration::from_millis(450));
                        let occluded = desktop_wallpaper::is_desktop_occluded();
                        if occluded != last_occluded {
                            last_occluded = occluded;
                            let _ = app_handle.emit("desktop-occluded", occluded);
                        }
                    }
                });
            }

            let open_item =
                MenuItem::with_id(app, "open_settings", "Buka Kustomisasi", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Keluar AuraTab", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::new()
                .tooltip("AuraTab Desktop")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open_settings" => open_settings_window(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        open_settings_window(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }

            tray_builder.build(app)?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
