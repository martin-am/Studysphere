// server/cron/checkInExpiration.js
// Simplified "cron" for demo purposes - runs on interval
import { supabase } from '../index.js';
import { sendReviewRequestEmail } from '../services/emailService.js';

const CHECK_INTERVAL_MS = 60 * 1000; // Check every minute

console.log('Starting Check-in Expiration Monitor...');

setInterval(async () => {
    console.log('Running expiration check...');

    // 1. Find expired check-ins that haven't been emailed yet
    // "Expired" means: (created_at + duration) < now AND checked_out_at is NOT null (or is null but time passed?)
    // The requirement says "When a user's check-in expires" -> usually means they auto-checkout or manually checkout.
    // Let's assume we target people who have effectively "finished".

    // For simplicity: We look for rows where 'checked_out_at' is set (user left) OR time elapsed.
    // Let's target: Users who have checked_out_at set, but review_email_sent is false.
    // AND users who have an email address (either user_id->email or contact_email).

    const { data: expiredCheckIns, error } = await supabase
        .from('check_ins')
        .select(`
            *,
            users:user_id (email)
        `)
        .not('checked_out_at', 'is', null) // They have left
        .eq('review_email_sent', false)
        .not('contact_email', 'is', null); // Must have an email (this covers the anonymous case with email provided)
    // Note: For logged in users, we need to handle the join logic or fetch email separately if needed, 
    // but for now let's focus on the `contact_email` column which we will populate for both if possible, 
    // OR handle the joined user email.

    if (error) {
        console.error('Error fetching expired check-ins:', error);
        return;
    }

    if (expiredCheckIns && expiredCheckIns.length > 0) {
        console.log(`Found ${expiredCheckIns.length} check-ins to process.`);

        for (const checkIn of expiredCheckIns) {
            const email = checkIn.contact_email || checkIn.users?.email;

            if (email) {
                const success = await sendReviewRequestEmail(email, checkIn);

                if (success) {
                    await supabase
                        .from('check_ins')
                        .update({ review_email_sent: true })
                        .eq('id', checkIn.id);

                    console.log(`Email sent and processed for check-in ${checkIn.id}`);
                }
            }
        }
    }

}, CHECK_INTERVAL_MS);
