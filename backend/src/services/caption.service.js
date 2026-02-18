const axios = require("axios");
const fs = require("fs").promises;
const path = require("path");
const logger = require("../config/logger");

class CaptionService {
  constructor() {
    this.whisperServiceUrl =
      process.env.WHISPER_SERVICE_URL || "http://localhost:5001";
  }

  // Generate captions using Whisper
  async generateCaptions(audioPath, language = "en") {
    try {
      logger.info(`Generating captions for audio: ${audioPath}`);

      const FormData = require("form-data");
      const formData = new FormData();

      const audioStream = require("fs").createReadStream(audioPath);
      formData.append("audio", audioStream);
      formData.append("language", language);
      formData.append("task", "transcribe");

      const response = await axios.post(
        `${this.whisperServiceUrl}/transcribe`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
          },
          timeout: 600000, // 10 minutes
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        }
      );

      logger.info("Captions generated successfully");
      return response.data;
    } catch (error) {
      logger.error("Caption generation failed:", error.message);

      // Fallback: return mock captions if service unavailable
      if (error.code === "ECONNREFUSED") {
        logger.warn("Whisper service unavailable, using mock captions");
        return this.generateMockCaptions();
      }

      throw error;
    }
  }

  // Mock captions for demo/testing
  generateMockCaptions() {
    return {
      text: "This is a sample video transcript. The actual transcription would appear here when the Whisper service is available.",
      segments: [
        {
          start: 0,
          end: 3,
          text: "This is a sample video transcript.",
        },
        {
          start: 3,
          end: 6,
          text: "The actual transcription would appear here",
        },
        {
          start: 6,
          end: 9,
          text: "when the Whisper service is available.",
        },
      ],
      language: "en",
    };
  }

  // Convert to WebVTT format
  convertToVTT(transcription) {
    let vtt = "WEBVTT\n\n";

    transcription.segments.forEach((segment, index) => {
      const start = this.formatTime(segment.start);
      const end = this.formatTime(segment.end);
      vtt += `${index + 1}\n`;
      vtt += `${start} --> ${end}\n`;
      vtt += `${segment.text.trim()}\n\n`;
    });

    return vtt;
  }

  // Convert to SRT format
  convertToSRT(transcription) {
    let srt = "";

    transcription.segments.forEach((segment, index) => {
      const start = this.formatTime(segment.start, true);
      const end = this.formatTime(segment.end, true);
      srt += `${index + 1}\n`;
      srt += `${start} --> ${end}\n`;
      srt += `${segment.text.trim()}\n\n`;
    });

    return srt;
  }

  // Format time for subtitles
  formatTime(seconds, srt = false) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    const separator = srt ? "," : ".";

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}${separator}${String(ms).padStart(
      3,
      "0"
    )}`;
  }

  // Extract full transcript text
  extractTranscript(transcription) {
    return transcription.segments
      .map((segment) => segment.text.trim())
      .join(" ");
  }

  // Search transcript by keyword
  searchTranscript(transcription, keyword) {
    const results = [];
    const lowerKeyword = keyword.toLowerCase();

    transcription.segments.forEach((segment, index) => {
      if (segment.text.toLowerCase().includes(lowerKeyword)) {
        results.push({
          start: segment.start,
          end: segment.end,
          text: segment.text,
          index,
          context: this.getContext(transcription.segments, index),
        });
      }
    });

    return results;
  }

  // Get surrounding context for search result
  getContext(segments, targetIndex, contextSize = 1) {
    const start = Math.max(0, targetIndex - contextSize);
    const end = Math.min(segments.length, targetIndex + contextSize + 1);

    return segments
      .slice(start, end)
      .map((s) => s.text)
      .join(" ")
      .trim();
  }

  // Save caption files
  async saveCaptionFiles(videoId, transcription) {
    const captionDir = path.join(
      __dirname,
      "../../outputs",
      videoId,
      "captions"
    );
    await fs.mkdir(captionDir, { recursive: true });

    const vttContent = this.convertToVTT(transcription);
    const srtContent = this.convertToSRT(transcription);

    const vttPath = path.join(captionDir, "captions.vtt");
    const srtPath = path.join(captionDir, "captions.srt");

    await fs.writeFile(vttPath, vttContent, "utf-8");
    await fs.writeFile(srtPath, srtContent, "utf-8");

    return {
      vtt: vttPath,
      srt: srtPath,
    };
  }
}

module.exports = new CaptionService();
