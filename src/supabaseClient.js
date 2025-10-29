// src/supabaseClient.js
import { createClient } from '@supabase/supabase-js'

// Get these from your Supabase project settings
const supabaseUrl = 'https://ezzzhvzjhybvbhmdsobw.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6enpodnpqaHlidmJobWRzb2J3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1OTIxMDcsImV4cCI6MjA3NzE2ODEwN30.96lWQdKQsctHGOK57VQ9lAi3TZ_cpH9nzR6kMSzxtWw'

export const supabase = createClient(supabaseUrl, supabaseKey)