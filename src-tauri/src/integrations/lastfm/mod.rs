use std::collections::HashMap;

use crate::error::AppResult;

const API_BASE: &str = "https://ws.audioscrobbler.com/2.0/";

pub struct LastfmClient {
    api_key: String,
    client: reqwest::Client,
}

impl LastfmClient {
    pub fn new(api_key: String) -> Self {
        Self {
            api_key,
            client: reqwest::Client::new(),
        }
    }

    pub fn new_with_proxy(api_key: String, proxy_url: Option<&str>) -> Self {
        let mut builder = reqwest::Client::builder();
        if let Some(url) = proxy_url {
            if let Ok(proxy) = reqwest::Proxy::all(url) {
                builder = builder.proxy(proxy);
            }
        }
        Self {
            api_key,
            client: builder.build().unwrap_or_default(),
        }
    }

    pub async fn scrobble(
        &self,
        session_key: &str,
        artist: &str,
        track: &str,
        album: Option<&str>,
        duration_secs: u64,
    ) -> AppResult<()> {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        let ts_str = timestamp.to_string();
        let dur_str = duration_secs.to_string();

        let mut params = HashMap::new();
        params.insert("method", "track.scrobble");
        params.insert("api_key", &self.api_key);
        params.insert("sk", session_key);
        params.insert("artist", artist);
        params.insert("track", track);
        params.insert("timestamp", ts_str.as_str());
        params.insert("duration", dur_str.as_str());

        if let Some(album) = album {
            params.insert("album", album);
        }

        let api_sig = self.generate_signature(&params);
        params.insert("api_sig", &api_sig);
        params.insert("format", "json");

        let response = self.client.post(API_BASE).form(&params).send().await
            .map_err(|e| crate::error::AppError::Player(format!("Last.fm scrobble request failed: {}", e)))?;

        let body: serde_json::Value = response.json().await
            .map_err(|e| crate::error::AppError::Player(format!("Last.fm response parse failed: {}", e)))?;

        if let Some(errors) = body.get("error") {
            if errors.as_i64().unwrap_or(0) != 0 {
                let msg = body.get("message")
                    .and_then(|m| m.as_str())
                    .unwrap_or("unknown error");
                tracing::warn!("Last.fm scrobble error: {} - {}", errors, msg);
            }
        }

        Ok(())
    }

    pub async fn now_playing(
        &self,
        session_key: &str,
        artist: &str,
        track: &str,
        album: Option<&str>,
    ) -> AppResult<()> {
        let mut params = HashMap::new();
        params.insert("method", "track.updateNowPlaying");
        params.insert("api_key", &self.api_key);
        params.insert("sk", session_key);
        params.insert("artist", artist);
        params.insert("track", track);

        if let Some(album) = album {
            params.insert("album", album);
        }

        let api_sig = self.generate_signature(&params);
        params.insert("api_sig", &api_sig);
        params.insert("format", "json");

        let _ = self.client.post(API_BASE).form(&params).send().await;
        Ok(())
    }

    fn generate_signature(&self, params: &HashMap<&str, &str>) -> String {
        let mut sorted: Vec<_> = params.iter().collect();
        sorted.sort_by_key(|(k, _)| *k);

        let mut sig_string = String::new();
        for (key, value) in sorted {
            if *key != "format" && *key != "callback" {
                sig_string.push_str(key);
                sig_string.push_str(value);
            }
        }
        sig_string.push_str(&self.api_key);

        use sha2::{Sha256, Digest};
        let mut hasher = Sha256::new();
        hasher.update(sig_string.as_bytes());
        format!("{:x}", hasher.finalize())
    }
}
