fn main() {
    tauri_build::build();

    // Link libmpv via pkg-config (macOS Homebrew, Linux apt, etc.)
    match pkg_config::probe_library("mpv") {
        Ok(_) => {}
        Err(_) => {
            // Fallback: try platform-specific search paths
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
            } else if cfg!(target_os = "windows") {
                // Try MPV_DIR env var, common install paths, and vcpkg
                if let Ok(mpv_dir) = std::env::var("MPV_DIR") {
                    println!("cargo:rustc-link-search=native={}", mpv_dir);
                }
                for dir in &["C:\\libmpv", "C:\\libmpv\\lib", "C:\\mpv", "C:\\mpv\\lib"] {
                    if std::path::Path::new(dir).exists() {
                        println!("cargo:rustc-link-search=native={}", dir);
                    }
                }
                if let Ok(vcpkg) = std::env::var("VCPKG_INSTALLATION_ROOT") {
                    let target = std::env::var("TARGET").unwrap_or_default();
                    let triplet = if target.contains("aarch64") {
                        "arm64-windows"
                    } else {
                        "x64-windows"
                    };
                    println!(
                        "cargo:rustc-link-search=native={}/lib/{}",
                        vcpkg, triplet
                    );
                }
            } else if cfg!(target_os = "linux") {
                for dir in &[
                    "/usr/lib/x86_64-linux-gnu",
                    "/usr/lib/aarch64-linux-gnu",
                    "/usr/lib64",
                    "/usr/lib",
                ] {
                    if std::path::Path::new(dir).join("libmpv.so").exists()
                        || std::path::Path::new(dir).join("libmpv.so.2").exists()
                    {
                        println!("cargo:rustc-link-search=native={}", dir);
                        break;
                    }
                }
            }
        }
    }
}
