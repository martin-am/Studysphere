// src/FloorDetailPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import { getCurrentUser } from './services/authService';
import ReviewForm from './components/ReviewForm';
import CommentThread from './components/CommentThread';
import floorImage from './assets/default.png';


export default function FloorDetailPage() {
   const { spotId, floorId } = useParams();
   const navigate = useNavigate();
   const [user, setUser] = useState(null);
   const [reviews, setReviews] = useState([]);
   const [loading, setLoading] = useState(true);
   const [showReviewForm, setShowReviewForm] = useState(false);


   // Parse spotId as number since URL params are strings
   const buildingId = parseInt(spotId);


   useEffect(() => {
       getCurrentUser().then(setUser);
       fetchReviews();
   }, [floorId]);


   const fetchReviews = async () => {
       setLoading(true);
       const { data, error } = await supabase
           .from('reviews')
           .select('*')
           .eq('floor_id\t', floorId)
           .order('created_at', { ascending: false });


       if (!error) {
           setReviews(data || []);
       }
       setLoading(false);
   };


   const calculateAverage = (field) => {
       if (!reviews || reviews.length === 0) return 0;
       const sum = reviews.reduce((acc, rev) => acc + (rev[field] || 0), 0);
       return (sum / reviews.length).toFixed(1);
   };


   const categories = [
       { key: 'rating_outlets', label: 'Outlets', icon: '🔌' },
       { key: 'rating_temperature', label: 'Temp', icon: '🌡️' },
       { key: 'rating_bathroom', label: 'Restrooms', icon: '🚻' },
       { key: 'rating_food', label: 'Food', icon: '☕' }
   ];


   const handleReviewSubmitted = () => {
       setShowReviewForm(false);
       fetchReviews(); // Refresh
   };
   const rawFloorIdPart = floorId.split('_').pop();      // e.g. "Floor4"
   const floorNumber = rawFloorIdPart.replace(/^\D+/, ''); // remove non-digits -> "4"


   return (
       <div style={{ padding: '20px', paddingBottom: '80px', maxWidth: '800px', margin: '0 auto' }}>


           {/* Header */}
           <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
               <button
                   onClick={() => navigate(-1)}
                   style={{
                       background: 'none',
                       border: 'none',
                       fontSize: '24px',
                       cursor: 'pointer',
                       color: 'var(--text-primary)'
                   }}
               >
                   ←
               </button>
               <h1 style={{ fontSize: '24px', margin: 0, color: 'var(--text-primary)' }}>
               Floor {floorNumber} Details
               </h1>


           </div>



{/* Floor / spot image */}
<div style={{ marginBottom: '20px' }}>
  <img
    src={floorImage}
    alt="Homer Babbidge Library Floor 4"
    style={{
      width: '100%',
      height: '220px',
      objectFit: 'cover',
      borderRadius: '16px'
    }}
  />
</div>


{/* Ratings Summary Card */}
<div style={{
   backgroundColor: 'var(--bg-secondary)',
   borderRadius: '16px',
   padding: '20px',
   marginBottom: '20px',
   boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
}}>
   <h2 style={{ fontSize: '18px', marginTop: 0, color: 'var(--text-primary)' }}>Feature Ratings</h2>
   <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
       {categories.map(cat => (
           <div key={cat.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px', backgroundColor: 'var(--bg-primary)', borderRadius: '12px' }}>
               <span style={{ fontSize: '24px', marginBottom: '5px' }}>{cat.icon}</span>
               <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                   {calculateAverage(cat.key)} <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>/ 5</span>
               </span>
               <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{cat.label}</span>
           </div>
       ))}
   </div>
   <div style={{ marginTop: '15px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
       Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
   </div>
</div>




           {/* Action Button */}
           {!showReviewForm && (
               <button
                   onClick={() => setShowReviewForm(true)}
                   style={{
                       width: '100%',
                       padding: '14px',
                       backgroundColor: '#007bff',
                       color: 'white',
                       border: 'none',
                       borderRadius: '12px',
                       fontSize: '16px',
                       fontWeight: '600',
                       marginBottom: '30px',
                       cursor: 'pointer',
                       boxShadow: '0 4px 12px rgba(0, 123, 255, 0.3)'
                   }}
               >
                   Write a Review
               </button>
           )}


           {/* Review Form */}
           {showReviewForm && (
               <div style={{ marginBottom: '30px' }}>
                   <ReviewForm
                       floorId={floorId}
                       buildingId={buildingId}
                       user={user}
                       onReviewSubmitted={handleReviewSubmitted}
                       onCancel={() => setShowReviewForm(false)}
                   />
               </div>
           )}


           {/* Comments / Discussion */}
           <CommentThread floorId={floorId} />


           <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '30px 0' }} />


           {/* Recent Reviews List */}
           <h3 style={{ color: 'var(--text-primary)' }}>Recent Reviews</h3>
           {reviews.length === 0 ? (
               <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>No detailed reviews yet.</p>
           ) : (
               <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                   {reviews.map(review => (
                       <div key={review.id} style={{
                           backgroundColor: 'var(--bg-secondary)',
                           padding: '15px',
                           borderRadius: '12px',
                           border: '1px solid var(--border-color)'
                       }}>
                           <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
                               {/* Mini Badges for ratings */}
                               {categories.map(cat => (
                                   <span key={cat.key} title={cat.label} style={{ fontSize: '12px', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)', padding: '2px 6px', borderRadius: '4px' }}>
                                       {cat.icon} {review[cat.key]}
                                   </span>
                               ))}
                           </div>
                           {review.text && (
                               <p style={{ margin: '5px 0', fontSize: '14px', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                                   "{review.text}"
                               </p>
                           )}
                           <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                               {new Date(review.created_at).toLocaleDateString()}
                           </div>
                       </div>
                   ))}
               </div>
           )}


       </div>
   );
}
