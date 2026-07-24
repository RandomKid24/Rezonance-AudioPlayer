use std::ffi::CStr;
use std::os::raw::c_void;

use crate::error::AppResult;

#[allow(dead_code)]
pub struct MpvHandle {
    ctx: *mut c_void,
}

unsafe impl Send for MpvHandle {}
unsafe impl Sync for MpvHandle {}

#[allow(dead_code)]
impl MpvHandle {
    pub fn new() -> AppResult<Self> {
        unsafe {
            let ctx = mpv_create();
            if ctx.is_null() {
                return Err(crate::error::AppError::Player(
                    "Failed to create mpv context".into(),
                ));
            }

            // Prevent user mpv.conf from overriding our settings
            Self::set_option(ctx, "config", "no");
            Self::set_option(ctx, "video", "no");
            Self::set_option(ctx, "keep-open", "no");
            Self::set_option(ctx, "force-window", "no");
            Self::set_option(ctx, "msg-level", "all=v");

            // Audio output must be set before mpv_initialize.
            #[cfg(target_os = "macos")]
            Self::set_option(ctx, "ao", "coreaudio");
            #[cfg(not(target_os = "macos"))]
            Self::set_option(ctx, "ao", "auto");
            Self::set_option(ctx, "audio-channels", "stereo");

            let init_result = mpv_initialize(ctx);
            if init_result != 0 {
                mpv_destroy(ctx);
                return Err(crate::error::AppError::Player(format!(
                    "Failed to initialize mpv (code: {})",
                    init_result
                )));
            }

            // volume / volume-max are PROPERTIES in mpv ≥ 0.35 — set after init.
            Self::set_prop_string(ctx, "volume-max", "150");

            // Capture mpv's internal log messages so we can diagnose AO failures
            mpv_request_log_messages(ctx, b"v\0".as_ptr().cast());

            // Observe properties so we get events when they change
            mpv_observe_property(ctx, 1, b"time-pos\0".as_ptr().cast(), MPV_FORMAT_DOUBLE);
            mpv_observe_property(ctx, 2, b"duration\0".as_ptr().cast(), MPV_FORMAT_DOUBLE);
            mpv_observe_property(ctx, 3, b"pause\0".as_ptr().cast(), MPV_FORMAT_FLAG);
            mpv_observe_property(ctx, 4, b"volume\0".as_ptr().cast(), MPV_FORMAT_DOUBLE);
            mpv_observe_property(ctx, 5, b"mute\0".as_ptr().cast(), MPV_FORMAT_FLAG);
            mpv_observe_property(ctx, 6, b"core-idle\0".as_ptr().cast(), MPV_FORMAT_FLAG);
            mpv_observe_property(ctx, 7, b"eof-reached\0".as_ptr().cast(), MPV_FORMAT_FLAG);

            tracing::info!("mpv initialized successfully");

            Ok(Self { ctx })
        }
    }

    pub fn load_file(&self, path: &str) -> AppResult<()> {
        let c_cmd = std::ffi::CString::new("loadfile")
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        let c_path = std::ffi::CString::new(path)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        tracing::info!("mpv loadfile: {}", path);
        unsafe {
            let args = [c_cmd.as_ptr(), c_path.as_ptr(), std::ptr::null()];
            let err = mpv_command(self.ctx, args.as_ptr());
            if err != 0 {
                tracing::error!("mpv loadfile error code: {}", err);
                return Err(crate::error::AppError::Player(format!(
                    "mpv loadfile failed: {}",
                    err
                )));
            }
        }
        Ok(())
    }

    pub fn command(&self, args: &[&str]) -> AppResult<()> {
        let c_args: Vec<std::ffi::CString> = args
            .iter()
            .map(|a| {
                std::ffi::CString::new(*a)
                    .map_err(|e| crate::error::AppError::Player(e.to_string()))
            })
            .collect::<Result<Vec<_>, _>>()?;
        let mut ptrs: Vec<*const i8> = c_args.iter().map(|a| a.as_ptr()).collect();
        ptrs.push(std::ptr::null());
        tracing::debug!("mpv command: {:?}", args);
        unsafe {
            let err = mpv_command(self.ctx, ptrs.as_ptr());
            if err != 0 {
                tracing::warn!("mpv command {:?} failed: {}", args, err);
                return Err(crate::error::AppError::Player(format!(
                    "mpv command failed: {}",
                    err
                )));
            }
        }
        Ok(())
    }

    pub fn set_property_string(&self, name: &str, value: &str) -> AppResult<()> {
        let c_name = std::ffi::CString::new(name)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        let c_value = std::ffi::CString::new(value)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        unsafe {
            let err = mpv_set_property_string(self.ctx, c_name.as_ptr(), c_value.as_ptr());
            if err != 0 {
                tracing::warn!("mpv set_property_string({}={}) failed: {}", name, value, err);
                return Err(crate::error::AppError::Player(format!(
                    "mpv set property {}={} failed: {}",
                    name, value, err
                )));
            }
        }
        Ok(())
    }

    pub fn get_property_string(&self, name: &str) -> AppResult<Option<String>> {
        let c_name = std::ffi::CString::new(name)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        unsafe {
            let ptr = mpv_get_property_string(self.ctx, c_name.as_ptr());
            if ptr.is_null() {
                return Ok(None);
            }
            let result = CStr::from_ptr(ptr).to_string_lossy().to_string();
            mpv_free(ptr as *mut c_void);
            Ok(Some(result))
        }
    }

    pub fn get_property_number(&self, name: &str) -> AppResult<f64> {
        let c_name = std::ffi::CString::new(name)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        unsafe {
            let mut val: f64 = 0.0;
            let err = mpv_get_property(
                self.ctx,
                c_name.as_ptr(),
                MPV_FORMAT_DOUBLE,
                &mut val as *mut f64 as *mut c_void,
            );
            if err != 0 {
                return Ok(0.0);
            }
            Ok(val)
        }
    }

    pub fn get_property_bool(&self, name: &str) -> AppResult<bool> {
        let c_name = std::ffi::CString::new(name)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        unsafe {
            let mut val: i32 = 0;
            let err = mpv_get_property(
                self.ctx,
                c_name.as_ptr(),
                MPV_FORMAT_FLAG,
                &mut val as *mut i32 as *mut c_void,
            );
            if err != 0 {
                return Ok(false);
            }
            Ok(val != 0)
        }
    }

    pub fn set_property_number(&self, name: &str, value: f64) -> AppResult<()> {
        let c_name = std::ffi::CString::new(name)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        unsafe {
            let mut val = value;
            let err = mpv_set_property(
                self.ctx,
                c_name.as_ptr(),
                MPV_FORMAT_DOUBLE,
                &mut val as *mut f64 as *mut c_void,
            );
            if err != 0 {
                tracing::warn!("mpv set_property_number({}={}) failed: {}", name, value, err);
                return Err(crate::error::AppError::Player(format!(
                    "mpv set property {}={} failed: {}",
                    name, value, err
                )));
            }
        }
        Ok(())
    }

    pub fn wait_event(&self, timeout_ms: f64) -> Option<MpvEvent> {
        unsafe {
            let raw = mpv_wait_event(self.ctx, timeout_ms);
            if raw.is_null() {
                return None;
            }
            let evt = *raw;
            match evt.event_id {
                1 => Some(MpvEvent::StartFile),
                2 => {
                    let reason = if !evt.data.is_null() {
                        let end_file = &*(evt.data as *const RawEndFileEvent);
                        end_file.reason
                    } else {
                        0
                    };
                    Some(MpvEvent::EndFile { reason })
                }
                7 => {
                    if evt.data.is_null() {
                        return None;
                    }
                    let prop = &*(evt.data as *const RawPropertyData);
                    if prop.name.is_null() || prop.data.is_null() {
                        return None;
                    }
                    let name = CStr::from_ptr(prop.name).to_string_lossy().to_string();
                    match prop.format {
                        MPV_FORMAT_DOUBLE => {
                            let val = *(prop.data as *const f64);
                            Some(MpvEvent::PropertyChanged {
                                name,
                                value: PropValue::Double(val),
                            })
                        }
                        MPV_FORMAT_FLAG => {
                            let val = *(prop.data as *const i32);
                            Some(MpvEvent::PropertyChanged {
                                name,
                                value: PropValue::Bool(val != 0),
                            })
                        }
                        _ => None,
                    }
                }
                8 => {
                    if evt.data.is_null() {
                        return None;
                    }
                    let msg = &*(evt.data as *const RawLogMessage);
                    let prefix = if msg.prefix.is_null() {
                        String::new()
                    } else {
                        CStr::from_ptr(msg.prefix).to_string_lossy().to_string()
                    };
                    let text = if msg.text.is_null() {
                        String::new()
                    } else {
                        CStr::from_ptr(msg.text).to_string_lossy().to_string()
                    };
                    Some(MpvEvent::LogMessage {
                        level: msg.level,
                        prefix,
                        text,
                    })
                }
                _ => None,
            }
        }
    }

    pub fn get_diagnostic(&self) -> MpvDiagnostic {
        let vol = self.get_property_number("volume");
        let vol_is_err = vol.is_err();
        let vol_val = vol.unwrap_or(-1.0);
        if vol_is_err {
            tracing::debug!("mpv diagnostic: volume property unavailable");
        }
        MpvDiagnostic {
            volume: vol_val,
            mute: self.get_property_bool("mute").unwrap_or(false),
            pause: self.get_property_bool("pause").unwrap_or(false),
            core_idle: self.get_property_bool("core-idle").unwrap_or(true),
            eof_reached: self.get_property_bool("eof-reached").unwrap_or(true),
            time_pos: self.get_property_number("time-pos").unwrap_or(0.0),
            duration: self.get_property_number("duration").unwrap_or(0.0),
            media_title: self
                .get_property_string("media-title")
                .ok()
                .flatten(),
            ao: self.get_property_string("audio-out").ok().flatten(),
        }
    }

    fn set_option(ctx: *mut c_void, name: &str, value: &str) {
        let c_name = match std::ffi::CString::new(name) {
            Ok(c) => c,
            Err(e) => {
                tracing::warn!("mpv option name invalid: {}", e);
                return;
            }
        };
        let c_value = match std::ffi::CString::new(value) {
            Ok(c) => c,
            Err(e) => {
                tracing::warn!("mpv option value invalid: {}", e);
                return;
            }
        };
        unsafe {
            let err = mpv_set_option_string(ctx, c_name.as_ptr(), c_value.as_ptr());
            if err != 0 {
                tracing::warn!("mpv set_option {}={} failed (code {}), skipping", name, value, err);
            } else {
                tracing::info!("mpv option: {} = {}", name, value);
            }
        }
    }

    fn set_option_string(ctx: *mut c_void, name: &str, value: &str) -> AppResult<()> {
        let c_name = std::ffi::CString::new(name)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        let c_value = std::ffi::CString::new(value)
            .map_err(|e| crate::error::AppError::Player(e.to_string()))?;
        unsafe {
            let err = mpv_set_option_string(ctx, c_name.as_ptr(), c_value.as_ptr());
            if err != 0 {
                tracing::warn!("mpv set_option {}={} failed: {}", name, value, err);
                return Err(crate::error::AppError::Player(format!(
                    "mpv set option {}={} failed: {}",
                    name, value, err
                )));
            }
        }
        tracing::info!("mpv option: {} = {}", name, value);
        Ok(())
    }

    fn set_prop_string(ctx: *mut c_void, name: &str, value: &str) {
        let c_name = match std::ffi::CString::new(name) {
            Ok(c) => c,
            Err(e) => {
                tracing::warn!("mpv prop name invalid: {}", e);
                return;
            }
        };
        let c_value = match std::ffi::CString::new(value) {
            Ok(c) => c,
            Err(e) => {
                tracing::warn!("mpv prop value invalid: {}", e);
                return;
            }
        };
        unsafe {
            let err = mpv_set_property_string(ctx, c_name.as_ptr(), c_value.as_ptr());
            if err != 0 {
                tracing::warn!("mpv set_property({}={}) failed: {}", name, value, err);
            } else {
                tracing::info!("mpv property: {} = {}", name, value);
            }
        }
    }
}

impl Drop for MpvHandle {
    fn drop(&mut self) {
        unsafe {
            mpv_destroy(self.ctx);
        }
    }
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct MpvDiagnostic {
    pub volume: f64,
    pub mute: bool,
    pub pause: bool,
    pub core_idle: bool,
    pub eof_reached: bool,
    pub time_pos: f64,
    pub duration: f64,
    pub media_title: Option<String>,
    pub ao: Option<String>,
}

pub enum MpvEvent {
    StartFile,
    EndFile { reason: i32 },
    PropertyChanged { name: String, value: PropValue },
    LogMessage { level: i32, prefix: String, text: String },
}

pub enum PropValue {
    Double(f64),
    Bool(bool),
}

#[repr(C)]
#[derive(Clone, Copy)]
struct RawMpvEvent {
    event_id: i32,
    error: i32,
    reply_userdata: u64,
    data: *mut c_void,
}

#[repr(C)]
struct RawEndFileEvent {
    reason: i32,
    error: i32,
}

#[repr(C)]
struct RawPropertyData {
    name: *const i8,
    format: i32,
    data: *mut c_void,
}

#[repr(C)]
struct RawLogMessage {
    level: i32,
    prefix: *const i8,
    text: *const i8,
}

const MPV_FORMAT_DOUBLE: i32 = 4;
const MPV_FORMAT_FLAG: i32 = 1;

extern "C" {
    fn mpv_create() -> *mut c_void;
    fn mpv_initialize(ctx: *mut c_void) -> i32;
    fn mpv_destroy(ctx: *mut c_void);
    fn mpv_command(ctx: *mut c_void, args: *const *const i8) -> i32;
    fn mpv_set_option_string(ctx: *mut c_void, name: *const i8, value: *const i8) -> i32;
    fn mpv_set_property_string(ctx: *mut c_void, name: *const i8, value: *const i8) -> i32;
    fn mpv_get_property_string(ctx: *mut c_void, name: *const i8) -> *mut i8;
    fn mpv_get_property(
        ctx: *mut c_void,
        name: *const i8,
        format: i32,
        data: *mut c_void,
    ) -> i32;
    fn mpv_set_property(
        ctx: *mut c_void,
        name: *const i8,
        format: i32,
        data: *mut c_void,
    ) -> i32;
    fn mpv_free(data: *mut c_void);
    fn mpv_observe_property(
        ctx: *mut c_void,
        reply_userdata: u64,
        name: *const i8,
        format: i32,
    );
    fn mpv_request_log_messages(ctx: *mut c_void, min_level: *const i8);
    fn mpv_wait_event(ctx: *mut c_void, timeout: f64) -> *const RawMpvEvent;
}
