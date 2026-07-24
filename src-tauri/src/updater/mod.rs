use serde::{Deserialize, Serialize};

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

        let latest_version = release.tag_name.trim_start_matches('v');
        if latest_version == self.current_version {
            return Ok(None);
        }

        let matching_asset = release.assets.iter().find(|a| {
            let name = a.name.to_lowercase();
            (cfg!(target_os = "macos") && name.contains("macos"))
                || (cfg!(target_os = "windows")
                    && name.contains("windows")
                    && name.contains(".exe"))
                || (cfg!(target_os = "linux") && name.contains("linux") && name.contains(".deb"))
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

    pub async fn download_update(&self, url: &str, dest: &std::path::Path) -> AppResult<()> {
        let client = reqwest::Client::new();
        let resp = client
            .get(url)
            .header("User-Agent", format!("Resonance/{}", self.current_version))
            .send()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        let bytes = resp
            .bytes()
            .await
            .map_err(|e| crate::error::AppError::Network(e.to_string()))?;

        std::fs::write(dest, bytes).map_err(crate::error::AppError::Io)?;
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
