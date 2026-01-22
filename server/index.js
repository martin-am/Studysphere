// server/index.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Supabase Admin Client (for reliable backend operations bypassing RLS if needed)
// Note: In production, use SERVICE_ROLE_KEY. For now, we reuse available keys or expect them in .env
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://ezzzhvzjhybvbhmdsobw.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
// WARN: using anon key in backend is limited by RLS. Ideally use Service Role Key for background jobs.

const supabase = createClient(supabaseUrl, supabaseKey);

// Basic Health Check
app.get('/', (req, res) => {
    res.send('StudySphere Backend is running');
});

// Import Cron Jobs
import './cron/checkInExpiration.js';

// Import Routes
import reviewRoutes from './routes/reviews.js';
app.use('/api/reviews', reviewRoutes);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

export { supabase };
