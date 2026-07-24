use std::sync::OnceLock;

use crate::engine::settings::Settings;

static HTTP_CLIENT: OnceLock<reqwest::Client> = OnceLock::new();

pub fn get_http_client(settings: &Settings) -> reqwest::Client {
    if let Some(client) = HTTP_CLIENT.get() {
        return client.clone();
    }

    let mut builder = reqwest::Client::builder();
    if settings.network.proxy_enabled {
        if let Some(ref url) = settings.network.proxy_url {
            if let Ok(proxy) = reqwest::Proxy::all(url) {
                builder = builder.proxy(proxy);
                tracing::info!("HTTP client configured with proxy: {}", url);
            }
        }
    }

    builder = builder.timeout(std::time::Duration::from_secs(30));
    let client = builder.build().unwrap_or_default();
    let _ = HTTP_CLIENT.set(client.clone());
    client
}

pub fn rebuild_http_client(settings: &Settings) -> reqwest::Client {
    let mut builder = reqwest::Client::builder();
    if settings.network.proxy_enabled {
        if let Some(ref url) = settings.network.proxy_url {
            if let Ok(proxy) = reqwest::Proxy::all(url) {
                builder = builder.proxy(proxy);
            }
        }
    }
    builder = builder.timeout(std::time::Duration::from_secs(30));
    builder.build().unwrap_or_default()
}
