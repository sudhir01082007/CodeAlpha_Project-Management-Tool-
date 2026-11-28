import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import CalendarEvent from './CalendarEvent';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarView = ({
  events = [],
  currentDate = new Date(),
  onDateChange,
  viewMode = 'month',
  onViewModeChange,
  onSelectEvent,
  onRescheduleTask,
}) => {
  const [draggedEvent, setDraggedEvent] = useState(null);
  const [dragOverDate, setDragOverDate] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers
  const handlePrev = () => {
    const nextDate = new Date(currentDate);
    if (viewMode === 'month') {
      nextDate.setMonth(nextDate.getMonth() - 1);
    } else if (viewMode === 'week') {
      nextDate.setDate(nextDate.getDate() - 7);
    } else if (viewMode === 'day') {
      nextDate.setDate(nextDate.getDate() - 1);
    }
    onDateChange(nextDate);
  };

  const handleNext = () => {
    const nextDate = new Date(currentDate);
    if (viewMode === 'month') {
      nextDate.setMonth(nextDate.getMonth() + 1);
    } else if (viewMode === 'week') {
      nextDate.setDate(nextDate.getDate() + 7);
    } else if (viewMode === 'day') {
      nextDate.setDate(nextDate.getDate() + 1);
    }
    onDateChange(nextDate);
  };

  const handleToday = () => {
    onDateChange(new Date());
  };

  // Drag and Drop rescheduling
  const handleDragStart = (e, event) => {
    setDraggedEvent(event);
    e.dataTransfer.setData('text/plain', event._id);
  };

  const handleDragOver = (e, dateStr) => {
    e.preventDefault();
    setDragOverDate(dateStr);
  };

  const handleDrop = (e, targetDate) => {
    e.preventDefault();
    setDragOverDate(null);
    if (draggedEvent && onRescheduleTask) {
      onRescheduleTask(draggedEvent._id, targetDate);
    }
    setDraggedEvent(null);
  };

  // Title formatting
  const formattedTitle = () => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    }
    if (viewMode === 'week') {
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return `${startOfWeek.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })} – ${endOfWeek.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`;
    }
    if (viewMode === 'day') {
      return currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    return 'Agenda Schedule';
  };

  // Helper to check if two dates are same calendar day
  const isSameDay = (d1, d2) => {
    if (!d1 || !d2) return false;
    const date1 = new Date(d1);
    const date2 = new Date(d2);
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  };

  // Generate Month Grid Days
  const generateMonthDays = () => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startDayOfWeek = firstDayOfMonth.getDay();
    const daysInMonth = lastDayOfMonth.getDate();

    const days = [];

    // Prev month padding
    const prevMonthLastDate = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDate - i);
      days.push({ date: d, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push({ date: d, isCurrentMonth: true });
    }

    // Next month padding to fill complete grid of 35 or 42 cells
    const remaining = 35 - days.length >= 0 ? 35 - days.length : 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ date: d, isCurrentMonth: false });
    }

    return days;
  };

  // Generate Week Days (Sun - Sat)
  const generateWeekDays = () => {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const today = new Date();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* Calendar Header Bar */}
      <div className="calendar-header-bar">
        <div className="calendar-header-left">
          <div className="calendar-nav-controls">
            <button
              className="calendar-nav-btn"
              onClick={handlePrev}
              title="Previous"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="calendar-today-btn"
              onClick={handleToday}
              title="Go to today"
            >
              Today
            </button>
            <button
              className="calendar-nav-btn"
              onClick={handleNext}
              title="Next"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <h2 className="calendar-current-title">{formattedTitle()}</h2>
        </div>

        {/* View Mode Tabs */}
        <div className="calendar-header-right">
          <div className="calendar-view-tabs">
            {['month', 'week', 'day', 'agenda'].map((mode) => (
              <button
                key={mode}
                className={`calendar-tab-btn ${viewMode === mode ? 'active' : ''}`}
                onClick={() => onViewModeChange(mode)}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* View: Month Grid */}
      {viewMode === 'month' && (
        <div className="calendar-month-grid">
          <div className="calendar-weekdays-row">
            {WEEKDAYS.map((day) => (
              <div key={day} className="calendar-weekday-cell">
                {day}
              </div>
            ))}
          </div>

          <div className="calendar-days-grid">
            {generateMonthDays().map(({ date, isCurrentMonth }, idx) => {
              const dateStr = date.toISOString().slice(0, 10);
              const isToday = isSameDay(date, today);
              const isDragTarget = dragOverDate === dateStr;

              // Filter events for this day
              const dayEvents = events.filter((e) =>
                isSameDay(e.dueDate || e.date, date)
              );

              return (
                <div
                  key={idx}
                  className={`calendar-day-cell ${
                    !isCurrentMonth ? 'other-month' : ''
                  } ${isToday ? 'today' : ''} ${isDragTarget ? 'drag-over' : ''}`}
                  onDragOver={(e) => handleDragOver(e, dateStr)}
                  onDrop={(e) => handleDrop(e, date)}
                >
                  <div className="calendar-day-header">
                    <span className="calendar-day-num">{date.getDate()}</span>
                  </div>

                  <div className="calendar-day-events">
                    {dayEvents.map((ev) => (
                      <CalendarEvent
                        key={ev._id || ev.id}
                        event={ev}
                        viewMode="month"
                        onClick={onSelectEvent}
                        onDragStart={handleDragStart}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* View: Week Grid */}
      {viewMode === 'week' && (
        <div className="calendar-week-grid">
          {generateWeekDays().map((date, idx) => {
            const isToday = isSameDay(date, today);
            const dateStr = date.toISOString().slice(0, 10);
            const dayEvents = events.filter((e) =>
              isSameDay(e.dueDate || e.date, date)
            );

            return (
              <div
                key={idx}
                className={`calendar-week-col ${isToday ? 'today' : ''}`}
                onDragOver={(e) => handleDragOver(e, dateStr)}
                onDrop={(e) => handleDrop(e, date)}
              >
                <div className="calendar-week-col-head">
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {WEEKDAYS[date.getDay()]}
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.1rem' }}>
                    {date.getDate()}
                  </div>
                </div>

                <div className="calendar-week-col-body">
                  {dayEvents.length === 0 ? (
                    <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '1rem' }}>
                      No events
                    </div>
                  ) : (
                    dayEvents.map((ev) => (
                      <CalendarEvent
                        key={ev._id || ev.id}
                        event={ev}
                        viewMode="week"
                        onClick={onSelectEvent}
                        onDragStart={handleDragStart}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View: Day View */}
      {viewMode === 'day' && (
        <div className="calendar-day-view">
          <div className="calendar-day-view-head">
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                {currentDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </h3>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
                Deliverables, tasks, and project milestones scheduled for today
              </p>
            </div>
            {isSameDay(currentDate, today) && (
              <span className="badge badge-primary">Today</span>
            )}
          </div>

          <div className="calendar-day-events-list">
            {events.filter((e) => isSameDay(e.dueDate || e.date, currentDate)).length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <CalendarIcon size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
                <p>No deliverables or milestones scheduled for this date.</p>
              </div>
            ) : (
              events
                .filter((e) => isSameDay(e.dueDate || e.date, currentDate))
                .map((ev) => (
                  <CalendarEvent
                    key={ev._id || ev.id}
                    event={ev}
                    viewMode="day"
                    onClick={onSelectEvent}
                  />
                ))
            )}
          </div>
        </div>
      )}

      {/* View: Agenda / List View */}
      {viewMode === 'agenda' && (
        <div className="calendar-agenda-view">
          {events.length === 0 ? (
            <div className="calendar-agenda-group" style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <CalendarIcon size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
              <p>No scheduled tasks or milestones found matching current filters.</p>
            </div>
          ) : (
            (() => {
              // Group events by date string
              const groups = {};
              events.forEach((ev) => {
                const dateKey = ev.dueDate
                  ? new Date(ev.dueDate).toISOString().slice(0, 10)
                  : 'Unscheduled';
                if (!groups[dateKey]) groups[dateKey] = [];
                groups[dateKey].push(ev);
              });

              return Object.entries(groups).map(([dateKey, items]) => {
                const groupDate = dateKey !== 'Unscheduled' ? new Date(dateKey) : null;
                const formattedGroupDate = groupDate
                  ? groupDate.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Unscheduled Tasks';

                return (
                  <div key={dateKey} className="calendar-agenda-group">
                    <div className="calendar-agenda-group-head">
                      <span>{formattedGroupDate}</span>
                      <span className="badge">{items.length} events</span>
                    </div>
                    <div className="calendar-agenda-items">
                      {items.map((ev) => (
                        <div
                          key={ev._id || ev.id}
                          className="calendar-agenda-item"
                          onClick={() => onSelectEvent(ev)}
                        >
                          <CalendarEvent
                            event={ev}
                            viewMode="day"
                            onClick={onSelectEvent}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              });
            })()
          )}
        </div>
      )}
    </div>
  );
};

export default CalendarView;
