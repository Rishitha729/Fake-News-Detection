import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './src/config/db.js';
import newsRoutes from './src/routes/newsRouters.js';
import authRoutes from './src/routes/auth.js';   // ← add this

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/news', newsRoutes);
app.use('/api/auth', authRoutes);               // ← add this

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`Server running on port ${PORT} 🚀`));