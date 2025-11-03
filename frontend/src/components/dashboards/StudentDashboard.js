import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { toast } from 'react-toastify';

const StudentDashboard = () => {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [interestStatus, setInterestStatus] = useState({});

  useEffect(() => {
    fetchEvents();

    // Only set up socket listeners if socket is available
    if (!socket) {
      return;
    }

    const handleEventApproved = (data) => {
      toast.success(`New event "${data.event.title}" is now available!`);
      fetchEvents();
    };

    const handleEventUpdated = (data) => {
      toast.info(`Event "${data.title}" has been updated`);
      fetchEvents();
    };

    const handleInterestUpdated = (data) => {
      setEvents(prevEvents =>
        prevEvents.map(event =>
          event._id === data.eventId
            ? { ...event, interestedCount: data.interestedCount }
            : event
        )
      );
      setInterestStatus(prev => ({
        ...prev,
        [data.eventId]: data.isInterested
      }));
    };

    socket.on('eventApproved', handleEventApproved);
    socket.on('eventUpdated', handleEventUpdated);
    socket.on('interestUpdated', handleInterestUpdated);

    return () => {
      if (socket) {
        socket.off('eventApproved', handleEventApproved);
        socket.off('eventUpdated', handleEventUpdated);
        socket.off('interestUpdated', handleInterestUpdated);
      }
    };
  }, [socket]);

  const fetchEvents = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/events');
      setEvents(response.data);
      
      // Fetch interest status for each event
      const statuses = {};
      for (const event of response.data) {
        try {
          const statusResponse = await axios.get(
            `http://localhost:5000/api/interests/${event._id}/status`
          );
          statuses[event._id] = statusResponse.data.isInterested;
        } catch (error) {
          statuses[event._id] = false;
        }
      }
      setInterestStatus(statuses);
    } catch (error) {
      toast.error('Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  const toggleInterest = async (eventId) => {
    try {
      const response = await axios.post(
        `http://localhost:5000/api/interests/${eventId}/interested`
      );
      
      const isInterested = response.data.isInterested;
      setInterestStatus(prev => ({
        ...prev,
        [eventId]: isInterested
      }));

      toast.success(isInterested ? 'Marked as interested!' : 'Removed interest');
    } catch (error) {
      toast.error('Failed to update interest');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Student Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={logout}
                className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Available Events ({events.length})
        </h2>

        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : events.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500">No events available at the moment.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map(event => (
              <EventCard
                key={event._id}
                event={event}
                isInterested={interestStatus[event._id] || false}
                onToggleInterest={() => toggleInterest(event._id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const EventCard = ({ event, isInterested, onToggleInterest }) => (
  <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
    <div className="mb-4">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{event.title}</h3>
      <p className="text-gray-600 text-sm mb-4 line-clamp-3">{event.description}</p>
      
      <div className="space-y-2 text-sm text-gray-700">
        <p><span className="font-medium">Organiser:</span> {event.organiserId?.name || 'N/A'}</p>
        <p><span className="font-medium">Venue:</span> {event.venue}</p>
        <p><span className="font-medium">Date:</span> {new Date(event.date).toLocaleDateString()}</p>
        <p><span className="font-medium">Time:</span> {event.time}</p>
        <p><span className="font-medium">Category:</span> {event.category}</p>
        <p className="text-indigo-600 font-medium">
          💚 {event.interestedCount} students interested
        </p>
      </div>
    </div>

    <button
      onClick={onToggleInterest}
      className={`w-full py-2 px-4 rounded-md font-medium transition-colors ${
        isInterested
          ? 'bg-green-600 text-white hover:bg-green-700'
          : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
      }`}
    >
      {isInterested ? '✅ Interested' : '❌ Not Interested'}
    </button>
  </div>
);

export default StudentDashboard;
