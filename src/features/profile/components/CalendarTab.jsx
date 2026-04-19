import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';
import { getAppClientIdSync } from '../../../services/authService';
import { feedApi } from '../../feed/api/feedApi';
import '../../feed/Feed.css'; // For status-badge styles

export default function CalendarTab() {
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list', 'calendar', 'week', 'day'
  const [selectedDate, setSelectedDate] = useState(new Date());

  const parseFeedEventPost = (post) => {
    const text = post?.text || '';
    const titleMatch = text.match(/EVENT:\s*(.+)/i);
    const startMatch = text.match(/Start:\s*(\d{4}-\d{2}-\d{2})\s+at\s+(\d{1,2}:\d{2})/i);
    const endMatch = text.match(/End:\s*(.+)/i);
    const locationMatch = text.match(/Location:\s*(.+)/i);

    if (!startMatch) return null;

    const [, datePart, timePart] = startMatch;
    const startDate = new Date(`${datePart}T${timePart}`);
    if (Number.isNaN(startDate.getTime())) return null;

    let endDate = new Date(startDate);
    if (endMatch && endMatch[1] && endMatch[1].trim().toUpperCase() !== 'TBD') {
      const maybeEnd = new Date(`${datePart}T${endMatch[1].trim()}`);
      if (!Number.isNaN(maybeEnd.getTime())) endDate = maybeEnd;
    }

    const cleanedDescription = text
      .replace(/EVENT:\s*.+/i, '')
      .replace(/Start:\s*.+/i, '')
      .replace(/End:\s*.+/i, '')
      .replace(/Location:\s*.+/i, '')
      .replace(/\bJoin!\s*/gi, '')
      .trim();

    return {
      id: `feed-${post.id}`,
      title: titleMatch?.[1]?.trim() || 'Untitled Event',
      description: cleanedDescription || '',
      date: startDate,
      endDate,
      location: locationMatch?.[1]?.trim() || 'Campus',
      organizer: 'You',
      attendees: 0,
    };
  };

  const loadFeedCalendarEvents = async (userId, clientId) => {
    let ownPostsQuery = supabase
      .from('feed_posts')
      .select('id, text, created_at, user_id, client_id')
      .eq('post_type', 'event')
      .order('created_at', { ascending: true });

    if (userId && clientId) {
      ownPostsQuery = ownPostsQuery.or(`user_id.eq.${userId},client_id.eq.${clientId}`);
    } else if (userId) {
      ownPostsQuery = ownPostsQuery.eq('user_id', userId);
    } else if (clientId) {
      ownPostsQuery = ownPostsQuery.eq('client_id', clientId);
    }

    const { data: ownPosts, error: ownPostsError } = await ownPostsQuery;
    if (ownPostsError) throw ownPostsError;

    let attendingPostIds = [];
    if (userId || clientId) {
      let eventAttendanceQuery = supabase
        .from('event_attendees')
        .select(`
          event_id,
          events:event_id (
            feed_post_id
          )
        `)
        .eq('status', 'attending');
      eventAttendanceQuery = userId
        ? eventAttendanceQuery.eq('user_id', userId)
        : eventAttendanceQuery.eq('client_id', clientId);

      const { data: eventAttendanceRows, error: eventAttendanceError } = await eventAttendanceQuery;
      if (eventAttendanceError) throw eventAttendanceError;
      attendingPostIds = (eventAttendanceRows || [])
        .map((row) => row?.events?.feed_post_id)
        .filter(Boolean);
    }

    const postMap = new Map((ownPosts || []).map((post) => [post.id, post]));
    const missingPostIds = attendingPostIds.filter((id) => !postMap.has(id));

    if (missingPostIds.length > 0) {
      const { data: extraPosts, error: extraPostsError } = await supabase
        .from('feed_posts')
        .select('id, text, created_at, user_id, client_id')
        .eq('post_type', 'event')
        .in('id', missingPostIds);
      if (extraPostsError) throw extraPostsError;
      (extraPosts || []).forEach((post) => postMap.set(post.id, post));
    }

    const allEventPostIds = Array.from(postMap.keys());
    const attendeeCounts = {};
    if (allEventPostIds.length > 0) {
      const { data: eventsRows, error: eventsRowsError } = await supabase
        .from('events')
        .select('event_id, feed_post_id')
        .in('feed_post_id', allEventPostIds);
      if (eventsRowsError) throw eventsRowsError;

      const eventIdToPostId = {};
      (eventsRows || []).forEach((row) => {
        eventIdToPostId[row.event_id] = row.feed_post_id;
      });

      const eventIds = Object.keys(eventIdToPostId);
      if (eventIds.length > 0) {
        const { data: eventAttendeeRows, error: eventAttendeeError } = await supabase
          .from('event_attendees')
          .select('event_id')
          .eq('status', 'attending')
          .in('event_id', eventIds);
        if (eventAttendeeError) throw eventAttendeeError;

        (eventAttendeeRows || []).forEach((row) => {
          const mappedPostId = eventIdToPostId[row.event_id];
          if (mappedPostId) {
            attendeeCounts[mappedPostId] = (attendeeCounts[mappedPostId] || 0) + 1;
          }
        });
      }
    }

    return Array.from(postMap.values())
      .map((post) => {
        const parsed = parseFeedEventPost(post);
        if (!parsed) return null;
        return {
          ...parsed,
          organizer: userId && post.user_id === userId ? 'You' : 'StudySphere',
          attendees: attendeeCounts[post.id] || 0,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.date - b.date);
  };

  useEffect(() => {
    let isCancelled = false;

    const loadCalendarEvents = async () => {
      try {
        setEventsLoading(true);
        setEventsError('');

        const { data: { user } } = await supabase.auth.getUser();
        const clientId = getAppClientIdSync();
        const mapped = await loadFeedCalendarEvents(user?.id || null, clientId || null);
        if (!isCancelled) setEvents(mapped);
      } catch (err) {
        console.error('Failed to load calendar events:', err);
        if (!isCancelled) {
          setEventsError('Unable to load events right now.');
        }
      } finally {
        if (!isCancelled) setEventsLoading(false);
      }
    };

    loadCalendarEvents();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      loadCalendarEvents();
    });

    return () => {
      isCancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const formatDate = (date) => {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const sortedEvents = [...events].sort((a, b) => a.date - b.date);
  const upcomingEvents = sortedEvents.filter(event => event.date >= new Date());

  // Calendar helper functions
  const getDaysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month, 1).getDay();
  };

  const getEventsForDate = (date) => {
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return eventDate.getDate() === date &&
        eventDate.getMonth() === selectedMonth &&
        eventDate.getFullYear() === selectedYear;
    });
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const NAVY = '#0c2340';
  const NAVY_HOVER = '#152f52';
  const NAVY_SOFT = 'rgba(12, 35, 64, 0.08)';
  const NAVY_SOFT_STRONG = 'rgba(12, 35, 64, 0.14)';

  const previousMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const nextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const goToToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setSelectedMonth(today.getMonth());
    setSelectedYear(today.getFullYear());
    setSelectedDay(today.getDate());
  };

  const getEventsForSelectedDay = () => {
    if (!selectedDay) return [];
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return eventDate.getDate() === selectedDay &&
        eventDate.getMonth() === selectedMonth &&
        eventDate.getFullYear() === selectedYear;
    }).sort((a, b) => a.date - b.date);
  };

  const handleDayClick = (day) => {
    if (selectedDay === day) {
      setSelectedDay(null);
      return;
    }
    setSelectedDay(day);
    const newDate = new Date(selectedYear, selectedMonth, day);
    setSelectedDate(newDate);
  };

  const previousWeek = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 7);
    setSelectedDate(newDate);
    setSelectedMonth(newDate.getMonth());
    setSelectedYear(newDate.getFullYear());
  };

  const nextWeek = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 7);
    setSelectedDate(newDate);
    setSelectedMonth(newDate.getMonth());
    setSelectedYear(newDate.getFullYear());
  };

  const previousDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
    setSelectedMonth(newDate.getMonth());
    setSelectedYear(newDate.getFullYear());
  };

  const nextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
    setSelectedMonth(newDate.getMonth());
    setSelectedYear(newDate.getFullYear());
  };

  const getStartOfWeek = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  };

  const getWeekDays = (startDate) => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const formatWeekRange = (startDate) => {
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    const options = { month: 'short', day: 'numeric' };
    return `${startDate.toLocaleDateString('en-US', options)} - ${endDate.toLocaleDateString('en-US', options)}, ${startDate.getFullYear()}`;
  };

  const formatDayDate = (date) => {
    const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };

  const getEventsForDay = (date) => {
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return eventDate.getDate() === date.getDate() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getFullYear() === date.getFullYear();
    });
  };

  const containerStyle = {
    maxWidth: '940px',
    margin: '0 auto',
    padding: '20px 20px 28px',
    fontFamily: 'Arial, sans-serif',
  };

  const headerStyle = {
    marginBottom: '30px',
  };

  const titleStyle = {
    fontSize: '34px',
    fontWeight: 'bold',
    color: 'var(--text-primary)',
    marginBottom: '8px',
    letterSpacing: '-0.02em',
  };

  const subtitleStyle = {
    fontSize: '18px',
    color: 'var(--text-secondary)',
    marginBottom: '22px',
  };

  const viewToggleStyle = {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap',
    width: '100%',
  };

  const toggleButtonStyle = (isActive) => ({
    padding: '9px 16px',
    backgroundColor: isActive ? NAVY : 'var(--bg-secondary)',
    color: isActive ? 'white' : 'var(--text-primary)',
    border: isActive ? `1px solid ${NAVY}` : '1px solid var(--border-color)',
    borderRadius: '10px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.2s ease',
  });

  const eventCardStyle = {
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: '14px',
    border: '1px solid var(--border-color)',
    padding: '20px',
    marginBottom: '16px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 6px 20px rgba(12, 35, 64, 0.06)',
  };

  const eventHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '12px',
  };

  const eventTitleStyle = {
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '4px',
  };

  const eventMetaStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '12px',
  };

  const metaItemStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    color: 'var(--text-secondary)',
  };

  const eventDescriptionStyle = {
    fontSize: '14px',
    color: 'var(--text-primary)',
    opacity: 0.92,
    marginBottom: '12px',
    lineHeight: '1.5',
  };

  const eventFooterStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '12px',
    borderTop: '1px solid var(--border-color)',
  };

  const attendeesStyle = {
    fontSize: '13px',
    color: 'var(--text-primary)',
    opacity: 0.88,
    fontWeight: 500,
  };

  const rsvpButtonStyle = {
    padding: '6px 16px',
    backgroundColor: NAVY,
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    transition: 'background-color 0.2s ease',
  };

  const emptyStateStyle = {
    textAlign: 'center',
    padding: '60px 20px',
    color: 'var(--text-secondary)',
  };

  const calendarHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    padding: '14px 16px',
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: '14px',
    border: '1px solid var(--border-color)',
    boxShadow: '0 6px 18px rgba(12, 35, 64, 0.05)',
    flexWrap: 'wrap',
    gap: '10px',
  };

  const monthYearStyle = {
    fontSize: '20px',
    fontWeight: '700',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    letterSpacing: '-0.01em',
  };

  const navButtonStyle = {
    padding: '9px 16px',
    backgroundColor: NAVY,
    color: 'white',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s ease',
    minWidth: '104px',
    whiteSpace: 'nowrap',
  };

  const calendarGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '8px',
    marginBottom: '20px',
  };

  const dayHeaderStyle = {
    textAlign: 'center',
    fontSize: '12px',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    padding: '10px 0',
  };

  const dayCellStyle = (hasEvents, isToday, isPastDay, isSelected) => ({
    minHeight: '80px',
    backgroundColor: isSelected ? NAVY_SOFT_STRONG : (isToday ? NAVY_SOFT : 'var(--bg-secondary)'),
    border: isSelected ? `2px solid ${NAVY}` : (isToday ? `2px solid ${NAVY}` : '1px solid var(--border-color)'),
    borderRadius: '8px',
    padding: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    opacity: isPastDay ? 0.5 : 1,
    position: 'relative',
  });

  const dateNumberStyle = (isToday) => ({
    fontSize: '14px',
    fontWeight: isToday ? '700' : '600',
    color: isToday ? NAVY : 'var(--text-primary)',
    marginBottom: '4px',
  });

  const eventBadgeStyle = {
    fontSize: '10px',
    backgroundColor: NAVY,
    color: 'white',
    padding: '2px 6px',
    borderRadius: '10px',
    marginTop: '4px',
    display: 'inline-block',
    fontWeight: '600',
  };

  // Render text with bold markers and status badges (same logic as FeedCard)
  const renderTextWithFormatting = (text) => {
    if (!text) return null;
    const parts = text.split(/(\*\*\[?Free\]?\*\*|\*\*\[?Available\]?\*\*|\*\*\[?Busy\]?\*\*|\*\*\[?Class\]?\*\*|\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      const cleanPart = part.replace(/\*\*/g, '').replace(/[\[\]]/g, '');
      if (cleanPart === 'Free' || cleanPart === 'Available') {
        return <span key={index} className="status-badge free">Available</span>;
      }
      if (cleanPart === 'Busy') {
        return <span key={index} className="status-badge busy">Busy</span>;
      }
      if (cleanPart === 'Class') {
        return <span key={index} className="status-badge class">Class</span>;
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      return <span key={index}>{part}</span>;
    });
  };

  const EventCard = ({ event }) => (
    <div
      key={event.id}
      className="responsive-event-card"
      style={eventCardStyle}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={eventHeaderStyle}>
        <div style={{ flex: 1 }}>
          <h3 style={eventTitleStyle} className="responsive-event-title">{event.title}</h3>
          <div style={eventMetaStyle} className="responsive-event-meta">
            <div style={metaItemStyle}>
              <span>{formatDate(event.date)}</span>
            </div>
            <div style={metaItemStyle}>
              <span>
                {formatTime(event.date)} - {formatTime(event.endDate)}
              </span>
            </div>
            <div style={metaItemStyle}>
              <span>{event.location}</span>
            </div>
            <div style={metaItemStyle}>
              <span>Organized by {event.organizer}</span>
            </div>
          </div>
        </div>
      </div>

      {event.description && (
        <div style={eventDescriptionStyle} className="responsive-event-description">{renderTextWithFormatting(event.description)}</div>
      )}

      <div style={eventFooterStyle} className="responsive-event-footer">
        <span style={attendeesStyle} className="responsive-attendees">
          {event.attendees} {event.attendees === 1 ? 'person' : 'people'} attending
        </span>
        <button
          style={rsvpButtonStyle}
          className="responsive-rsvp-btn"
          onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
          onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
          onClick={async (e) => {
            e.stopPropagation();
            try {
              const { data: { user } } = await supabase.auth.getUser();
              const clientId = getAppClientIdSync();
              const postId = event.id.replace('feed-', '');

              await feedApi.setPostEventAttendance({
                postId: parseInt(postId, 10),
                userId: user?.id || null,
                clientId: clientId,
                attending: false
              });
              // Optimistically clear it from the UI instantly
              setEvents(prev => prev.filter(ev => ev.id !== event.id));
            } catch (err) {
              console.error('Failed to unattend:', err);
              alert('Failed to unattend. Please try again.');
            }
          }}
        >
          Unattend
        </button>
      </div>
    </div>
  );

  return (
    <>
      <style>{`
        .calendar-scroll-container {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          padding-bottom: 8px;
          margin-bottom: 20px;
        }
        .calendar-grid-responsive {
          min-width: 600px;
        }
        .week-grid-responsive {
          min-width: 800px;
        }
        .mobile-day {
          display: none;
        }
        .nav-label-arrow {
          display: none;
        }
        @media (max-width: 600px) {
          .calendar-scroll-container {
            margin-bottom: 12px;
            padding-bottom: 4px;
            overflow-x: hidden !important;
          }
          .responsive-calendar-container {
            padding: 10px !important;
          }
          .calendar-header-responsive {
            margin-bottom: 12px !important;
            padding: 10px !important;
          }
          .calendar-grid-responsive {
            min-width: 100% !important;
            gap: 4px !important;
          }
          .desktop-day {
            display: none !important;
          }
          .mobile-day {
            display: inline !important;
          }
          .nav-label-full {
            display: none !important;
          }
          .nav-label-arrow {
            display: inline !important;
          }
          .calendar-grid-responsive {
            min-width: 100% !important;
            gap: 2px !important;
          }
          .calendar-grid-responsive .responsive-day-header {
            font-size: 10px !important;
            padding: 4px 0 !important;
          }
          .calendar-grid-responsive .responsive-day-cell {
            padding: 2px !important;
            min-height: 50px !important;
          }
          .calendar-grid-responsive .responsive-day-number {
            font-size: 12px !important;
          }
          .calendar-grid-responsive .responsive-event-item {
            font-size: 8px !important;
          }
          .calendar-grid-responsive .responsive-event-badge {
            font-size: 8px !important;
            padding: 1px 4px !important;
          }
          .week-grid-responsive {
            min-width: 100% !important;
            gap: 2px !important;
          }
          .week-grid-responsive > div {
            padding: 4px !important;
            min-height: 100px !important;
          }
          .week-grid-responsive .responsive-week-day {
            font-size: 10px !important;
            margin-bottom: 4px !important;
          }
          .week-grid-responsive .responsive-week-date {
            font-size: 14px !important;
            margin-bottom: 6px !important;
          }
          .week-grid-responsive .responsive-week-event {
            padding: 4px !important;
          }
          .week-grid-responsive .responsive-week-event > div:first-child {
            font-size: 9px !important;
          }
          .week-grid-responsive .responsive-week-event span {
            font-size: 8px !important;
          }
          .responsive-calendar-header {
            flex-wrap: wrap !important;
            padding: 12px !important;
            gap: 8px !important;
            justify-content: center !important;
          }
          .responsive-calendar-header > .responsive-nav-btn {
            flex: 1 !important;
            min-width: 0 !important;
          }
          .responsive-header-center {
            width: 100% !important;
            justify-content: center !important;
            margin-top: 4px;
          }
          .responsive-month-text {
            white-space: normal !important;
            text-align: center;
            font-size: 18px !important;
          }
          .responsive-nav-btn {
            flex: 0 0 auto !important;
            min-width: 80px;
          }
          .responsive-view-toggle {
            justify-content: center !important;
            width: 100%;
          }
          .responsive-view-toggle button {
            flex: 1;
            padding: 8px 4px !important;
            font-size: 13px !important;
          }
          /* Event Card Mobile Tweaks */
          .responsive-event-card {
            padding: 12px !important;
            margin-bottom: 12px !important;
          }
          .responsive-event-title {
            font-size: 16px !important;
          }
          .responsive-event-meta {
            gap: 4px !important;
            margin-bottom: 8px !important;
          }
          .responsive-event-meta > div {
            font-size: 12px !important;
          }
          .responsive-event-description {
            font-size: 13px !important;
            margin-bottom: 8px !important;
          }
          .responsive-event-footer {
            padding-top: 8px !important;
          }
          .responsive-attendees {
            font-size: 12px !important;
          }
          .responsive-rsvp-btn {
            padding: 4px 12px !important;
            font-size: 12px !important;
          }
        }
      `}</style>
      <div style={containerStyle} className="responsive-calendar-container">
        <div style={headerStyle}>
          <h1 style={titleStyle}>Events Calendar</h1>
          <p style={subtitleStyle}>
            Discover study groups, tutoring sessions, and campus events
          </p>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', width: '100%' }}>
            <div style={viewToggleStyle} className="responsive-view-toggle">
              <button
                style={toggleButtonStyle(viewMode === 'list')}
                onClick={() => setViewMode('list')}
              >
                List View
              </button>
              <button
                style={toggleButtonStyle(viewMode === 'calendar')}
                onClick={() => setViewMode('calendar')}
              >
                Calendar View
              </button>
              <button
                style={toggleButtonStyle(viewMode === 'day')}
                onClick={() => setViewMode('day')}
              >
                Day View
              </button>
            </div>
          </div>
          {eventsLoading && (
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '8px' }}>
              Loading your events...
            </p>
          )}
          {!!eventsError && (
            <p style={{ fontSize: '14px', color: '#b91c1c', marginTop: '8px' }}>
              {eventsError}
            </p>
          )}
        </div>

        {viewMode === 'list' && (
          <div>
            {sortedEvents.length === 0 ? (
              <div style={emptyStateStyle}>
                <h3 style={{ fontSize: '18px', marginBottom: '10px' }}>No Events</h3>
                <p style={{ fontSize: '14px' }}>Register for events in the feed to see them here!</p>
              </div>
            ) : (
              <>
                {upcomingEvents.length > 0 && (
                  <>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px' }}>Upcoming Events</h3>
                    {upcomingEvents.map((event) => <EventCard key={event.id} event={event} />)}
                  </>
                )}
                {sortedEvents.filter(e => e.date < new Date()).length > 0 && (
                  <>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-secondary)', marginTop: '20px', marginBottom: '12px' }}>Past Events</h3>
                    {sortedEvents.filter(e => e.date < new Date()).map((event) => <EventCard key={event.id} event={event} />)}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {viewMode === 'calendar' && (
          <div>
            <div>
              <div style={calendarHeaderStyle} className="responsive-calendar-header calendar-header-responsive">
                <button
                  style={navButtonStyle}
                  className="responsive-nav-btn"
                  onClick={previousMonth}
                  onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                  onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
                >
                  <span className="nav-label-full">← Previous</span><span className="nav-label-arrow">←</span>
                </button>

                <button
                  style={navButtonStyle}
                  className="responsive-nav-btn"
                  onClick={goToToday}
                  onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                  onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
                >
                  Today
                </button>

                <button
                  style={navButtonStyle}
                  className="responsive-nav-btn"
                  onClick={nextMonth}
                  onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                  onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
                >
                  <span className="nav-label-full">Next →</span><span className="nav-label-arrow">→</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }} className="responsive-header-center">
                  <h2 style={monthYearStyle} className="responsive-month-text">
                    {selectedDay ? formatDayDate(new Date(selectedYear, selectedMonth, selectedDay)) : `${monthNames[selectedMonth]} ${selectedYear}`}
                  </h2>
                </div>
              </div>

              <div className="calendar-scroll-container">
                <div style={{ ...calendarGridStyle, marginBottom: 0 }} className="calendar-grid-responsive">
                  {dayNames.map((day) => (
                    <div key={day} style={dayHeaderStyle} className="responsive-day-header">
                      <span className="desktop-day">{day}</span>
                      <span className="mobile-day">{day.charAt(0)}</span>
                    </div>
                  ))}

                  {Array.from({ length: getFirstDayOfMonth(selectedMonth, selectedYear) }).map((_, index) => (
                    <div key={`empty-${index}`} style={{ minHeight: '80px' }} />
                  ))}

                  {Array.from({ length: getDaysInMonth(selectedMonth, selectedYear) }).map((_, index) => {
                    const day = index + 1;
                    const dayEvents = getEventsForDate(day);
                    const today = new Date();
                    const isToday = day === today.getDate() &&
                      selectedMonth === today.getMonth() &&
                      selectedYear === today.getFullYear();
                    const cellDate = new Date(selectedYear, selectedMonth, day);
                    const isPastDay = cellDate < new Date().setHours(0, 0, 0, 0);
                    const isSelected = selectedDay === day;

                    return (
                      <div
                        key={day}
                        style={dayCellStyle(dayEvents.length > 0, isToday, isPastDay, isSelected)}
                        className="responsive-day-cell"
                        onClick={() => handleDayClick(day)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div style={dateNumberStyle(isToday)} className="responsive-day-number">{day}</div>

                        {dayEvents.length > 0 && (
                          <div style={{ textAlign: 'center' }}>
                            {dayEvents.slice(0, 2).map((event) => (
                              <div
                                key={event.id}
                                className="responsive-event-item"
                                style={{
                                  fontSize: '9px',
                                  color: 'var(--text-secondary)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  marginTop: '2px',
                                }}
                              >
                                {event.title}
                              </div>
                            ))}
                            {dayEvents.length > 2 && (
                              <div style={eventBadgeStyle} className="responsive-event-badge">
                                +{dayEvents.length - 2}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{
              marginTop: '18px',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              padding: '16px',
              boxShadow: '0 6px 18px rgba(12, 35, 64, 0.04)',
            }}>
              {selectedDay ? (
                <>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '15px' }}>
                    Events on {monthNames[selectedMonth]} {selectedDay}
                  </h3>
                  {getEventsForSelectedDay().length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No events scheduled.</p>
                  ) : (
                    getEventsForSelectedDay().map((event) => <EventCard key={event.id} event={event} />)
                  )}
                </>
              ) : (
                <>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '15px' }}>
                    Events in {monthNames[selectedMonth]}
                  </h3>
                  {events
                    .filter(event => {
                      const eventDate = new Date(event.date);
                      return eventDate.getMonth() === selectedMonth &&
                        eventDate.getFullYear() === selectedYear;
                    })
                    .sort((a, b) => a.date - b.date)
                    .map((event) => <EventCard key={event.id} event={event} />)}
                </>
              )}
            </div>
          </div>
        )}

        {viewMode === 'week' && (
          <div>
            <div style={calendarHeaderStyle} className="responsive-calendar-header calendar-header-responsive">
              <button
                style={navButtonStyle}
                className="responsive-nav-btn"
                onClick={previousWeek}
                onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
              >
                <span className="nav-label-full">← Previous</span><span className="nav-label-arrow">←</span>
              </button>

              <button
                style={navButtonStyle}
                className="responsive-nav-btn"
                onClick={goToToday}
                onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
              >
                Today
              </button>

              <button
                style={navButtonStyle}
                className="responsive-nav-btn"
                onClick={nextWeek}
                onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
              >
                <span className="nav-label-full">Next →</span><span className="nav-label-arrow">→</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }} className="responsive-header-center">
                <h2 style={monthYearStyle} className="responsive-month-text">
                  {formatWeekRange(getStartOfWeek(selectedDate))}
                </h2>
              </div>
            </div>

            <div className="calendar-scroll-container">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px' }} className="week-grid-responsive">
                {getWeekDays(getStartOfWeek(selectedDate)).map((day, index) => {
                  const dayEvents = getEventsForDay(day);
                  const today = new Date();
                  const isToday = day.getDate() === today.getDate() &&
                    day.getMonth() === today.getMonth() &&
                    day.getFullYear() === today.getFullYear();

                  return (
                    <div key={index} style={{
                      backgroundColor: isToday ? NAVY_SOFT : 'var(--bg-secondary)',
                      border: isToday ? `2px solid ${NAVY}` : '1px solid var(--border-color)',
                      borderRadius: '12px',
                      padding: '12px',
                      minHeight: '200px',
                    }}>
                      <div style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: 'var(--text-secondary)',
                        marginBottom: '8px',
                      }} className="responsive-week-day">
                        <span className="desktop-day">{dayNames[day.getDay()]}</span>
                        <span className="mobile-day">{dayNames[day.getDay()].charAt(0)}</span>
                      </div>
                      <div style={{
                        fontSize: '20px',
                        fontWeight: '700',
                        color: isToday ? NAVY : 'var(--text-primary)',
                        marginBottom: '12px',
                      }} className="responsive-week-date">
                        {day.getDate()}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {dayEvents.map((event) => (
                          <div
                            key={event.id}
                            className="responsive-week-event"
                            style={{
                              backgroundColor: 'var(--bg-primary)',
                              padding: '8px',
                              borderRadius: '8px',
                              fontSize: '11px',
                              border: '1px solid var(--border-color)',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            }}
                          >
                            <div style={{ fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                              {event.title}
                            </div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: '10px', display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <span>{formatTime(event.date)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {viewMode === 'day' && (
          <div>
            <div style={calendarHeaderStyle} className="responsive-calendar-header calendar-header-responsive">
              <button
                style={navButtonStyle}
                className="responsive-nav-btn"
                onClick={previousDay}
                onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
              >
                <span className="nav-label-full">← Previous</span><span className="nav-label-arrow">←</span>
              </button>

              <button
                style={navButtonStyle}
                className="responsive-nav-btn"
                onClick={goToToday}
                onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
              >
                Today
              </button>

              <button
                style={navButtonStyle}
                className="responsive-nav-btn"
                onClick={nextDay}
                onMouseEnter={(e) => (e.target.style.backgroundColor = NAVY_HOVER)}
                onMouseLeave={(e) => (e.target.style.backgroundColor = NAVY)}
              >
                <span className="nav-label-full">Next →</span><span className="nav-label-arrow">→</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }} className="responsive-header-center">
                <h2 style={monthYearStyle} className="responsive-month-text">
                  {formatDayDate(selectedDate)}
                </h2>
              </div>
            </div>

            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              padding: '20px',
            }}>
              {getEventsForDay(selectedDate).length === 0 ? (
                <div style={emptyStateStyle}>
                  <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>No Events Today</h3>
                  <p style={{ fontSize: '14px' }}>Enjoy your free day!</p>
                </div>
              ) : (
                getEventsForDay(selectedDate).map((event) => <EventCard key={event.id} event={event} />)
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
