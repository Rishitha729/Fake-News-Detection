const { spawn } = require("child_process");
const path = require("path");

const predictScriptPath = path.join(__dirname, "C:\Users\rishi\OneDrive\文档\Fake_news_detection\ml_model\predict.py");
const mlModelDir = path.join(__dirname, "../ml_model");

function detectFakeNews(text) {
  return new Promise((resolve, reject) => {
    const python = spawn("python", [predictScriptPath, text], {
      cwd: mlModelDir
    });

    let output = "";
    let errorOutput = "";

    python.stdout.on("data", (data) => {
      output += data.toString();
    });

    python.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });

    python.on("close", (code) => {
      if (code !== 0) {
        console.error("Python error:", errorOutput);
        return reject(new Error("Python script failed: " + errorOutput));
      }

      try {
        const result = JSON.parse(output.trim());
        resolve(result);
      } catch (e) {
        reject(new Error("Failed to parse Python output: " + output));
      }
    });
  });
}

module.exports = { detectFakeNews };

const mongoose = require("mongoose");

const NewsSchema = new mongoose.Schema({
  text: String,
  prediction: String,
  confidence: Number,
  date: { type: Date, default: Date.now },
});

module.exports = mongoose.model("News", NewsSchema);