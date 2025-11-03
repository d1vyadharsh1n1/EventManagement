import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { toast } from 'react-toastify';

const FacultyDashboard = () => {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const [pendingEvents, setPendingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingEvent, setApprovingEvent] = useState(null);

  useEffect(() => {
    fetchPendingEvents();

    // Only set up socket listeners if socket is available
    if (!socket) {
      return;
    }

    const handleEventApproved = () => {
      fetchPendingEvents();
    };

    socket.on('eventApproved', handleEventApproved);

    return () => {
      if (socket) {
        socket.off('eventApproved', handleEventApproved);
      }
    };
  }, [socket]);

  const fetchPendingEvents = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/approvals/pending');
      setPendingEvents(response.data);
    } catch (error) {
      toast.error('Failed to fetch pending events');
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (eventId, action, remarks = '') => {
    setApprovingEvent(eventId);
    try {
      const endpoint = action === 'approve'
        ? `http://localhost:5000/api/approvals/${eventId}/approve`
        : `http://localhost:5000/api/approvals/${eventId}/reject`;

      const response = await axios.post(endpoint, { remarks });
      
      if (action === 'approve') {
        toast.success('Event approved successfully!');
      } else {
        toast.success('Event rejected');
      }

      fetchPendingEvents();
    } catch (error) {
      if (error.response?.status === 409) {
        toast.error(`Cannot approve: ${error.response.data.message}. Venue conflict detected.`);
      } else {
        toast.error(error.response?.data?.message || 'Action failed');
      }
    } finally {
      setApprovingEvent(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Faculty Dashboard</h1>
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
          Pending Events for Approval ({pendingEvents.length})
        </h2>

        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : pendingEvents.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500">No pending events at the moment.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {pendingEvents.map(event => (
              <PendingEventCard
                key={event._id}
                event={event}
                onApprove={(remarks) => handleApproval(event._id, 'approve', remarks)}
                onReject={(remarks) => handleApproval(event._id, 'reject', remarks)}
                isProcessing={approvingEvent === event._id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const PendingEventCard = ({ event, onApprove, onReject, isProcessing }) => {
  const [remarks, setRemarks] = useState('');
  const [showRemarks, setShowRemarks] = useState(false);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{event.title}</h3>
        <p className="text-gray-600 text-sm mb-4">{event.description}</p>
        
        <div className="space-y-2 text-sm text-gray-700">
          <p><span className="font-medium">Organiser:</span> {event.organiserId?.name || 'N/A'}</p>
          <p><span className="font-medium">Venue:</span> {event.venue}</p>
          <p><span className="font-medium">Date:</span> {new Date(event.date).toLocaleDateString()}</p>
          <p><span className="font-medium">Time:</span> {event.time}</p>
          <p><span className="font-medium">Category:</span> {event.category}</p>
          <p><span className="font-medium">Expected Participants:</span> {event.expectedParticipants}</p>
        </div>
      </div>

      {showRemarks && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Remarks (optional):
          </label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm"
            rows="2"
            placeholder="Add remarks..."
          />
        </div>
      )}

      <div className="flex space-x-2">
        <button
          onClick={() => {
            if (!showRemarks) {
              setShowRemarks(true);
            } else {
              onApprove(remarks);
            }
          }}
          disabled={isProcessing}
          className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 text-sm"
        >
          {isProcessing ? 'Processing...' : 'Approve'}
        </button>
        <button
          onClick={() => {
            if (!showRemarks) {
              setShowRemarks(true);
            } else {
              onReject(remarks || 'Event rejected');
            }
          }}
          disabled={isProcessing}
          className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 text-sm"
        >
          {isProcessing ? 'Processing...' : 'Reject'}
        </button>
      </div>
    </div>
  );
};

export default FacultyDashboard;
