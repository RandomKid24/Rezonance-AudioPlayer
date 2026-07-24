use std::fs;
use std::path::{Path, PathBuf};

use tracing_appender::rolling::{RollingFileAppender, Rotation};
use tracing_subscriber::filter;
use tracing_subscriber::fmt;

#[derive(Debug)]
pub struct LogPaths {
    pub app_log: PathBuf,
    pub player_log: PathBuf,
    pub database_log: PathBuf,
    pub network_log: PathBuf,
    pub crash_log: PathBuf,
}

pub fn init_logging(log_dir: &Path) -> LogPaths {
    let _ = fs::create_dir_all(log_dir);

    let paths = LogPaths {
        app_log: log_dir.join("app.log"),
        player_log: log_dir.join("player.log"),
        database_log: log_dir.join("database.log"),
        network_log: log_dir.join("network.log"),
        crash_log: log_dir.join("crash.log"),
    };

    let app_writer = RollingFileAppender::builder()
        .rotation(Rotation::DAILY)
        .filename_prefix("app")
        .filename_suffix("log")
        .max_log_files(30)
        .build(log_dir)
        .unwrap_or_else(|_| {
            let fallback = std::env::temp_dir().join("resonance_app.log");
            eprintln!("Warning: Could not create log file in {:?}, falling back to {:?}", log_dir, fallback);
            RollingFileAppender::builder()
                .build(&fallback)
                .unwrap_or_else(|e| {
                    eprintln!("Critical: Cannot create log appender even in temp dir: {}", e);
                    panic!("Failed to create log appender: {}", e);
                })
        });

    fmt::Subscriber::builder()
        .with_target(true)
        .with_thread_ids(true)
        .with_file(true)
        .with_line_number(true)
        .with_writer(app_writer)
        .with_env_filter(
            filter::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "resonance_lib=info,tauri=info".into()),
        )
        .try_init()
        .ok();

    paths
}

pub fn get_log_dir(app_data_dir: &Path) -> PathBuf {
    app_data_dir.join("logs")
}
