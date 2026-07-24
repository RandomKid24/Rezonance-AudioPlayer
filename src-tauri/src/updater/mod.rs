use serde::{Deserialize, Serialize};
use futures_util::StreamExt;

use crate::error::AppResult;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateInfo {
    pub version: String,
    pub url: String,
    pub release_notes: Option<String>,
    pub pub_date: Option<String>,
    pub size: Option<u64>,
    pub sha256: Option<String>,
}

pub struct Updater {
    current_version: String,
}

impl Default for Updater {
    fn default() -> Self {
        Self::new()
    }
}

impl Updater {
    pub fn new() -> Self {
        Self {
            current_version: env!("CARGO_PKG_VERSION").to_string(),
        }
    }

    pub fn current_version(&self) -> &str {
        &self.current_version
    }

    pub async fn check_for_updates(&self) -> AppResult<Option<UpdateInfo>> {
        let client = reqwest::Client::new();
        let resp = client
            .get("https://api.github.com/repos/nicklasonmedia/resonance/releases/latest")
            .header("User-Agent", format!("Resonance/{}", self.current_version))
            .send()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        if !resp.status().is_success() {
            return Ok(None);
        }

        let release: GitHubRelease = resp
            .json()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        let latest_version = release.tag_name.trim_start_matches('v');
        if latest_version == self.current_version {
            return Ok(None);
        }

        let matching_asset = release.assets.iter().find(|a| {
            let name = a.name.to_lowercase();
            (cfg!(target_os = "macos") && name.contains("macos"))
                || (cfg!(target_os = "windows")
                    && name.contains("windows")
                    && (name.contains(".exe") || name.contains(".msi")))
                || (cfg!(target_os = "linux")
                    && name.contains("linux")
                    && (name.contains(".deb")
                        || name.contains(".rpm")
                        || name.contains(".appimage")
                        || name.contains(".tar.gz")))
        });

        let download_url = matching_asset
            .map(|a| a.browser_download_url.clone())
            .unwrap_or_default();
        let asset_size = matching_asset.and_then(|a| a.size);

        Ok(Some(UpdateInfo {
            version: latest_version.to_string(),
            url: download_url,
            release_notes: Some(release.body.unwrap_or_default()),
            pub_date: Some(release.published_at.unwrap_or_default()),
            size: asset_size,
            sha256: None,
        }))
    }

    pub async fn download_update(&self, url: &str, dest: &std::path::Path, expected_sha256: Option<&str>) -> AppResult<()> {
        use sha2::Digest;
        use tokio::io::AsyncWriteExt;

        let client = reqwest::Client::new();
        let resp = client
            .get(url)
            .header("User-Agent", format!("Resonance/{}", self.current_version))
            .send()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        let mut file = tokio::fs::File::create(dest).await
            .map_err(crate::error::AppError::Io)?;
        let mut stream = resp.bytes_stream();
        let mut hasher = sha2::Sha256::new();

        while let Some(chunk) = stream.next().await {
            let chunk = chunk.map_err(|e| crate::error::AppError::Network(e.to_string()))?;
            hasher.update(&chunk);
            file.write_all(&chunk).await.map_err(crate::error::AppError::Io)?;
        }

        if let Some(expected) = expected_sha256 {
            let result = format!("{:x}", hasher.finalize());
            if result != expected {
                let _ = tokio::fs::remove_file(dest).await;
                return Err(crate::error::AppError::Player(format!(
                    "SHA256 mismatch: expected {}, got {}", expected, result
                )));
            }
        }

        Ok(())
    }
}

#[derive(Debug, Deserialize)]
struct GitHubRelease {
    tag_name: String,
    body: Option<String>,
    published_at: Option<String>,
    assets: Vec<GitHubAsset>,
}

#[derive(Debug, Clone, Deserialize)]
struct GitHubAsset {
    name: String,
    browser_download_url: String,
    size: Option<u64>,
}
