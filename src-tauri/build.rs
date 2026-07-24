fn main() {
    tauri_build::build();

    // Link libmpv via pkg-config (macOS Homebrew, Linux apt, etc.)
    match pkg_config::probe_library("mpv") {
        Ok(_) => {}
        Err(_) => {
            // Fallback: try manual linking
            println!("cargo:rustc-link-lib=mpv");
            if cfg!(target_os = "macos") {
                if let Ok(output) = std::process::Command::new("brew")
                    .args(["--prefix", "mpv"])
                    .output()
                {
                    let prefix = String::from_utf8_lossy(&output.stdout).trim().to_string();
                    if !prefix.is_empty() {
                        println!("cargo:rustc-link-search=native={}/lib", prefix);
                    }
                }
            }
        }
    }
}
