// server/services/emailService.js
// In a real app, use SendGrid, AWS SES, or Supabase Auth mailer.
// For this prototype, we'll log to console (Mock) or use a basic nodemailer setup if updated later.

export const sendReviewRequestEmail = async (toEmail, checkInData) => {
    console.log(`
    ========================================
    [MOCK EMAIL SERVICE]
    To: ${toEmail}
    Subject: How was your study session?
    
    Hi there!
    
    We noticed you just finished studying at ${checkInData.location_id || 'StudySphere Spot'}.
    We'd love to hear about your experience!
    
    Please leave a review here:
    http://localhost:5173/spots/${checkInData.location_id}/floors/FLOOR_ID_HERE/review?checkInId=${checkInData.id}
    
    (Note: In production this link would be dynamic based on actual floor data)
    
    Thanks,
    The StudySphere Team
    ========================================
    `);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    return true; // Success
};
