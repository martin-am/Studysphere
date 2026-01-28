// server/routes/reviews.js
import express from 'express';
import { supabase } from '../index.js';

const router = express.Router();

// GET all reviews for a floor
router.get('/:floorId', async (req, res) => {
    const { floorId } = req.params;

    const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('floor_id', floorId)
        .order('created_at', { ascending: false });

    if (error) {
        return res.status(500).json({ error: error.message });
    }

    res.json(data);
});

// POST a new review
router.post('/', async (req, res) => {
    const { floor_id, building_id, user_id, ratings, text } = req.body;

    // Validation
    if (!floor_id || !building_id || !ratings) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const { data, error } = await supabase
        .from('reviews')
        .insert({
            floor_id,
            building_id,
            user_id: user_id || null, // Handle anon
            rating_outlets: ratings.outlets,
            rating_temperature: ratings.temperature,
            rating_bathroom: ratings.bathroom,
            rating_food: ratings.food,
            text
        })
        .select()
        .single();

    if (error) {
        return res.status(500).json({ error: error.message });
    }

    res.json(data);
});

export default router;
