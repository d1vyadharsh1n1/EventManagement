import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { toast } from 'react-toastify';
import CreateEventModal from '../modals/CreateEventModal';
import EditEventModal from '../modals/EditEventModal';

const OrganiserDashboard = () => {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    fetchEvents();
    
    // Only set up socket listeners if socket is available
    if (!socket || !user) {
      return;
    }

    // Join organiser room
    socket.emit('joinRoom', `organiser_${user.id}`);
    
    const handleEventApproved = (data) => {
      if (data.organiserId === user?.id) {
        toast.success(`Your event "${data.event.title}" has been approved!`);
        setNotifications(prev => [...prev, {
          type: 'approval',
          message: `Your event "${data.event.title}" has been approved!`,
          event: data.event
        }]);
        fetchEvents();
      }
    };

    const handleNotification = (data) => {
      if (data.type === 'interest') {
        toast.info(data.message);
        setNotifications(prev => [...prev, data]);
        fetchEvents();
      }
    };

    const handleInterestUpdated = (data) => {
      setEvents(prevEvents =>
        prevEvents.map(event =>
          event._id === data.eventId
            ? { ...event, interestedCount: data.interestedCount }
            : event
        )
      );
    };

    socket.on('eventApproved', handleEventApproved);
    socket.on('notification', handleNotification);
    socket.on('interestUpdated', handleInterestUpdated);

    return () => {
      if (socket) {
        socket.off('eventApproved', handleEventApproved);
        socket.off('notification', handleNotification);
        socket.off('interestUpdated', handleInterestUpdated);
      }
    };
  }, [socket, user]);

  const fetchEvents = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/events');
      setEvents(response.data);
    } catch (error) {
      toast.error('Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/events/${eventId}`);
      toast.success('Event deleted successfully');
      fetchEvents();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete event');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const approvedEvents = events.filter(e => e.approvalStatus === 'approved');
  const pendingEvents = events.filter(e => e.approvalStatus === 'pending');
  const rejectedEvents = events.filter(e => e.approvalStatus === 'rejected');

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Organiser Dashboard</h1>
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
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">My Events</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
          >
            Create New Event
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <>
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Approved Events ({approvedEvents.length})</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {approvedEvents.map(event => (
                  <EventCard
                    key={event._id}
                    event={event}
                    onEdit={() => setEditingEvent(event)}
                    onDelete={() => handleDelete(event._id)}
                    getStatusColor={getStatusColor}
                    canEdit={false}
                  />
                ))}
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Pending Approval ({pendingEvents.length})</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pendingEvents.map(event => (
                  <EventCard
                    key={event._id}
                    event={event}
                    onEdit={() => setEditingEvent(event)}
                    onDelete={() => handleDelete(event._id)}
                    getStatusColor={getStatusColor}
                    canEdit={true}
                  />
                ))}
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Rejected Events ({rejectedEvents.length})</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {rejectedEvents.map(event => (
                  <EventCard
                    key={event._id}
                    event={event}
                    onEdit={() => setEditingEvent(event)}
                    onDelete={() => handleDelete(event._id)}
                    getStatusColor={getStatusColor}
                    canEdit={false}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {showCreateModal && (
        <CreateEventModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchEvents();
          }}
        />
      )}

      {editingEvent && (
        <EditEventModal
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSuccess={() => {
            setEditingEvent(null);
            fetchEvents();
          }}
        />
      )}
    </div>
  );
};

const EventCard = ({ event, onEdit, onDelete, getStatusColor, canEdit }) => (
  <div className="bg-white rounded-lg shadow-md p-6">
    <div className="flex justify-between items-start mb-4">
      <h4 className="text-lg font-semibold text-gray-900">{event.title}</h4>
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(event.approvalStatus)}`}>
        {event.approvalStatus}
      </span>
    </div>
    <p className="text-gray-600 text-sm mb-4">{event.description}</p>
    <div className="space-y-2 text-sm text-gray-700">
      <p><span className="font-medium">Venue:</span> {event.venue}</p>
      <p><span className="font-medium">Date:</span> {new Date(event.date).toLocaleDateString()}</p>
      <p><span className="font-medium">Time:</span> {event.time}</p>
      <p><span className="font-medium">Category:</span> {event.category}</p>
      <p><span className="font-medium">Expected Participants:</span> {event.expectedParticipants}</p>
      {event.approvalStatus === 'approved' && (
        <p className="text-indigo-600 font-medium">
          💚 Interested: {event.interestedCount} students
        </p>
      )}
      {event.facultyRemarks && (
        <p className="text-sm text-red-600 mt-2">
          <span className="font-medium">Remarks:</span> {event.facultyRemarks}
        </p>
      )}
    </div>
    <div className="mt-4 flex space-x-2">
      {canEdit && (
        <button
          onClick={onEdit}
          className="flex-1 bg-indigo-600 text-white px-3 py-2 rounded-md hover:bg-indigo-700 text-sm"
        >
          Edit
        </button>
      )}
      {canEdit && (
        <button
          onClick={onDelete}
          className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md hover:bg-red-700 text-sm"
        >
          Delete
        </button>
      )}
    </div>
  </div>
);

export default OrganiserDashboard;
