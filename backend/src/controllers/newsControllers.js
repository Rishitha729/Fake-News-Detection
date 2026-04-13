import axios from 'axios';
import News from '../models/news.js';

const ML_SERVICE_URL = 'http://localhost:5003';

// POST - Detect fake news (protected)
export const detect = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.length < 20) {
      return res.status(400).json({ error: 'Text too short' });
    }

    const mlResponse = await axios.post(`${ML_SERVICE_URL}/predict`, { text });
    const { svm, distilbert, ensemble } = mlResponse.data;

    // MongoDB lo save
    const news = await News.create({
      text,
      prediction: ensemble.verdict,
      confidence: ensemble.confidence,
      user: req.user.id,
    });

    // Frontend ki anni models data send cheyyandi
    res.status(201).json({
      ...news.toObject(),
      svm,
      distilbert,
      ensemble
    });

  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'ML service not running. Start python app.py' });
    }
    res.status(500).json({ error: err.message });
  }
};

// GET - Only current user's history (protected)
export const getAll = async (req, res) => {
  try {
    const news = await News.find({ user: req.user.id }).sort({ date: -1 });
    res.json(news);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
