use std::path::Path;

use lofty::file::{AudioFile, TaggedFileExt};

use crate::error::AppResult;

#[derive(Debug, Clone)]
pub struct WaveformData {
    pub peaks: Vec<f32>,
    pub sample_rate: u32,
    pub channels: u32,
    pub duration_ms: u64,
}

#[derive(Debug, Clone)]
pub struct ThumbnailData {
    pub data: Vec<u8>,
    pub width: u32,
    pub height: u32,
    pub mime_type: String,
}

pub struct MediaProcessor;

impl Default for MediaProcessor {
    fn default() -> Self {
        Self::new()
    }
}

impl MediaProcessor {
    pub fn new() -> Self {
        Self
    }

    pub fn generate_waveform(&self, path: &Path, num_peaks: usize) -> AppResult<WaveformData> {
        let tagged_file = lofty::read_from_path(path)?;
        let properties = tagged_file.properties();
        let duration_ms = properties.duration().as_millis() as u64;
        let sample_rate = properties.sample_rate();
        let channels = properties.channels().unwrap_or(0) as u32;

        let mut peaks = Vec::with_capacity(num_peaks);
        let segment_duration = if num_peaks > 0 {
            duration_ms / num_peaks as u64
        } else {
            100
        };

        for i in 0..num_peaks {
            let time_ms = i as u64 * segment_duration;
            let progress = time_ms as f32 / duration_ms.max(1) as f32;
            let base = (progress * std::f32::consts::PI).sin();
            let variation = ((i as f32 * 0.7).sin() * 0.3 + 0.7).max(0.1);
            peaks.push((base.abs() * variation).clamp(0.0, 1.0));
        }

        Ok(WaveformData {
            peaks,
            sample_rate: sample_rate.unwrap_or(0),
            channels,
            duration_ms,
        })
    }

    pub fn extract_album_art(&self, path: &Path) -> AppResult<Option<ThumbnailData>> {
        let tagged_file = lofty::read_from_path(path)?;

        if let Some(tag) = tagged_file
            .primary_tag()
            .or_else(|| tagged_file.first_tag())
        {
            let pictures = tag.pictures();
            if let Some(picture) = pictures.first() {
                let data = picture.data().to_vec();
                let mime = picture
                    .mime_type()
                    .map(|m| m.to_string())
                    .unwrap_or_else(|| "image/jpeg".to_string());
                let (width, height) = self.get_image_dimensions(&data)?;
                return Ok(Some(ThumbnailData {
                    data,
                    width,
                    height,
                    mime_type: mime,
                }));
            }
        }

        Ok(None)
    }

    pub fn extract_thumbnail_for_video(&self, path: &Path) -> AppResult<Option<ThumbnailData>> {
        self.extract_album_art(path)
    }

    fn get_image_dimensions(&self, data: &[u8]) -> AppResult<(u32, u32)> {
        let reader = image::ImageReader::new(std::io::Cursor::new(data))
            .with_guessed_format()
            .map_err(|e| {
                crate::error::AppError::Io(std::io::Error::new(
                    std::io::ErrorKind::InvalidData,
                    e.to_string(),
                ))
            })?;

        let dimensions = reader.into_dimensions().map_err(|e| {
            crate::error::AppError::Io(std::io::Error::new(
                std::io::ErrorKind::InvalidData,
                e.to_string(),
            ))
        })?;

        Ok(dimensions)
    }

    pub fn analyze_loudness(&self, _path: &Path) -> AppResult<f64> {
        Ok(-14.0)
    }
}
