// src/CalendarPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpots } from './context/SpotsContext';

export default function CalendarPage() {
  const navigate = useNavigate();
  const { spots } = useSpots();
  const [events, setEvents] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list', 'calendar', 'week', 'day'
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Mock events for now - in production, you'd fetch these from Supabase
  useEffect(() => {
    // Example events structure
    const mockEvents = [
      {
        id: 1,
        title: "Study Group - CS101",
        description: "Join us for a collaborative study session",
        date: new Date(2026, 2, 5, 14, 0), // March 5, 2026, 2:00 PM
        endDate: new Date(2026, 2, 5, 16, 0),
        location: "Library Main Hall",
        spotId: 1,
        organizer: "Sarah Johnson",
        attendees: 12
      },
      {
        id: 2,
        title: "Math Tutoring Session",
        description: "Free tutoring for Calculus I students",
        date: new Date(2026, 2, 8, 10, 0),
        endDate: new Date(2026, 2, 8, 12, 0),
        location: "Student Center Room 204",
        spotId: 2,
        organizer: "Math Club",
        attendees: 8
      },
      {
        id: 3,
        title: "Final Exam Review",
        description: "Group review session for Biology finals",
        date: new Date(2026, 2, 15, 18, 0),
        endDate: new Date(2026, 2, 15, 20, 0),
        location: "Science Building Auditorium",
        spotId: 3,
        organizer: "Bio Study Group",
        attendees: 25
      }
    ];
    setEvents(mockEvents);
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
    setSelectedDay(day);
    const newDate = new Date(selectedYear, selectedMonth, day);
    setSelectedDate(newDate);
  };

  // Week and Day view navigation functions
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
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
  };

  const headerStyle = {
    marginBottom: '30px',
  };

  const titleStyle = {
    fontSize: '28px',
    fontWeight: 'bold',
    color: 'var(--text-primary)',
    marginBottom: '10px',
  };

  const subtitleStyle = {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    marginBottom: '20px',
  };

  const viewToggleStyle = {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
  };

  const toggleButtonStyle = (isActive) => ({
    padding: '8px 16px',
    backgroundColor: isActive ? '#007bff' : 'var(--bg-secondary)',
    color: isActive ? 'white' : 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.2s ease',
  });

  const eventCardStyle = {
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
    padding: '20px',
    marginBottom: '16px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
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

  const iconStyle = {
    width: '16px',
    height: '16px',
  };

  const eventDescriptionStyle = {
    fontSize: '14px',
    color: 'var(--text-secondary)',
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
    color: 'var(--text-secondary)',
  };

  const rsvpButtonStyle = {
    padding: '6px 16px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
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

  // Calendar-specific styles
  const calendarHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    padding: '15px',
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
  };

  const monthYearStyle = {
    fontSize: '20px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  };

  const navButtonStyle = {
    padding: '8px 16px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s ease',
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
    backgroundColor: isSelected ? 'rgba(0, 123, 255, 0.2)' : (isToday ? 'rgba(0, 123, 255, 0.1)' : 'var(--bg-secondary)'),
    border: isSelected ? '3px solid #007bff' : (isToday ? '2px solid #007bff' : '1px solid var(--border-color)'),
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
    color: isToday ? '#007bff' : 'var(--text-primary)',
    marginBottom: '4px',
  });

  const eventBadgeStyle = {
    fontSize: '10px',
    backgroundColor: '#007bff',
    color: 'white',
    padding: '2px 6px',
    borderRadius: '10px',
    marginTop: '4px',
    display: 'inline-block',
    fontWeight: '600',
  };

  const EventCard = ({ event }) => (
    <div
      key={event.id}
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
          <h3 style={eventTitleStyle}>{event.title}</h3>
          <div style={eventMetaStyle}>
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
        <p style={eventDescriptionStyle}>{event.description}</p>
      )}

      <div style={eventFooterStyle}>
        <span style={attendeesStyle}>
          {event.attendees} {event.attendees === 1 ? 'person' : 'people'} attending
        </span>
        <button
          style={rsvpButtonStyle}
          onMouseEnter={(e) => (e.target.style.backgroundColor = '#218838')}
          onMouseLeave={(e) => (e.target.style.backgroundColor = '#28a745')}
          onClick={(e) => {
            e.stopPropagation();
            alert('RSVP feature coming soon!');
          }}
        >
          RSVP
        </button>
      </div>
    </div>
  );

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <h1 style={titleStyle}>Events Calendar</h1>
        <p style={subtitleStyle}>
          Discover study groups, tutoring sessions, and campus events
        </p>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={viewToggleStyle}>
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
      </div>

      {viewMode === 'list' && (
        <div>
          {upcomingEvents.length === 0 ? (
            <div style={emptyStateStyle}>
              <h3 style={{ fontSize: '18px', marginBottom: '10px' }}>No Upcoming Events</h3>
              <p style={{ fontSize: '14px' }}>Check back later for new study sessions and events!</p>
            </div>
          ) : (
            upcomingEvents.map((event) => <EventCard key={event.id} event={event} />)
          )}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div style={{ display: 'flex', gap: '20px', flexDirection: selectedDay ? 'row' : 'column' }}>
          {/* Calendar Section */}
          <div style={{ flex: selectedDay ? '0 0 60%' : '1' }}>
            {/* Calendar Navigation Header */}
            <div style={calendarHeaderStyle}>
              <button
                style={navButtonStyle}
                onClick={previousMonth}
                onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
                onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
              >
                ← Previous
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <h2 style={monthYearStyle}>
                  {monthNames[selectedMonth]} {selectedYear}
                </h2>
                <button
                  style={{ ...navButtonStyle, backgroundColor: '#28a745' }}
                  onClick={goToToday}
                  onMouseEnter={(e) => (e.target.style.backgroundColor = '#218838')}
                  onMouseLeave={(e) => (e.target.style.backgroundColor = '#28a745')}
                >
                  Today
                </button>
              </div>

              <button
                style={navButtonStyle}
                onClick={nextMonth}
                onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
                onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
              >
                Next →
              </button>
            </div>

            {/* Calendar Grid */}
            <div style={calendarGridStyle}>
              {/* Day Headers */}
              {dayNames.map((day) => (
                <div key={day} style={dayHeaderStyle}>
                  {day}
                </div>
              ))}

              {/* Empty cells for days before month starts */}
              {Array.from({ length: getFirstDayOfMonth(selectedMonth, selectedYear) }).map((_, index) => (
                <div key={`empty-${index}`} style={{ minHeight: '80px' }} />
              ))}

              {/* Calendar Days */}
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
                    <div style={dateNumberStyle(isToday)}>{day}</div>

                    {/* Event indicators */}
                    {dayEvents.length > 0 && (
                      <div style={{ textAlign: 'center' }}>
                        {dayEvents.slice(0, 2).map((event) => (
                          <div
                            key={event.id}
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
                          <div style={eventBadgeStyle}>
                            +{dayEvents.length - 2} more
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Events list for selected month/day */}
          <div style={{ flex: '1', marginTop: selectedDay ? '0' : '30px' }}>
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

      {/* Week View */}
      {viewMode === 'week' && (
        <div>
          {/* Week Navigation Header */}
          <div style={calendarHeaderStyle}>
            <button
              style={navButtonStyle}
              onClick={previousWeek}
              onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
              onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
            >
              ← Previous
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <h2 style={monthYearStyle}>
                {formatWeekRange(getStartOfWeek(selectedDate))}
              </h2>
              <button
                style={{ ...navButtonStyle, backgroundColor: '#28a745' }}
                onClick={goToToday}
                onMouseEnter={(e) => (e.target.style.backgroundColor = '#218838')}
                onMouseLeave={(e) => (e.target.style.backgroundColor = '#28a745')}
              >
                Today
              </button>
            </div>

            <button
              style={navButtonStyle}
              onClick={nextWeek}
              onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
              onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
            >
              Next →
            </button>
          </div>

          {/* Week Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px' }}>
            {getWeekDays(getStartOfWeek(selectedDate)).map((day, index) => {
              const dayEvents = getEventsForDay(day);
              const today = new Date();
              const isToday = day.getDate() === today.getDate() &&
                day.getMonth() === today.getMonth() &&
                day.getFullYear() === today.getFullYear();

              return (
                <div key={index} style={{
                  backgroundColor: isToday ? 'rgba(0, 123, 255, 0.1)' : 'var(--bg-secondary)',
                  border: isToday ? '2px solid #007bff' : '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '12px',
                  minHeight: '200px',
                }}>
                  <div style={{
                    fontSize: '12px',
                    fontWeight: '700',
                    color: 'var(--text-secondary)',
                    marginBottom: '8px',
                  }}>
                    {dayNames[day.getDay()]}
                  </div>
                  <div style={{
                    fontSize: '20px',
                    fontWeight: '700',
                    color: isToday ? '#007bff' : 'var(--text-primary)',
                    marginBottom: '12px',
                  }}>
                    {day.getDate()}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {dayEvents.map((event) => (
                      <div
                        key={event.id}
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
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        <div>
          {/* Day Navigation Header */}
          <div style={calendarHeaderStyle}>
            <button
              style={navButtonStyle}
              onClick={previousDay}
              onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
              onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
            >
              ← Previous
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <h2 style={monthYearStyle}>
                {formatDayDate(selectedDate)}
              </h2>
              <button
                style={{ ...navButtonStyle, backgroundColor: '#28a745' }}
                onClick={goToToday}
                onMouseEnter={(e) => (e.target.style.backgroundColor = '#218838')}
                onMouseLeave={(e) => (e.target.style.backgroundColor = '#28a745')}
              >
                Today
              </button>
            </div>

            <button
              style={navButtonStyle}
              onClick={nextDay}
              onMouseEnter={(e) => (e.target.style.backgroundColor = '#0056b3')}
              onMouseLeave={(e) => (e.target.style.backgroundColor = '#007bff')}
            >
              Next →
            </button>
          </div>

          {/* Day Schedule */}
          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: '12px',
            border: '1px solid var(--border-color)',
            padding: '20px',
          }}>
            {getEventsForDay(selectedDate).length === 0 ? (
              <div style={emptyStateStyle}>
                <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>No Events Today</h3>
                <p style={{ fontSize: '14px' }}>You have a free day!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {getEventsForDay(selectedDate)
                  .sort((a, b) => a.date - b.date)
                  .map((event) => <EventCard key={event.id} event={event} />)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
