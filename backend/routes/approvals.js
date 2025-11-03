const express = require('express');
const Event = require('../models/Event');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get pending events (Faculty only)
router.get('/pending', authenticate, authorize('faculty'), async (req, res) => {
  try {
    const pendingEvents = await Event.find({ approvalStatus: 'pending' })
      .populate('organiserId', 'name email')
      .sort({ createdAt: -1 });

    res.json(pendingEvents);
  } catch (error) {
    console.error('Get pending events error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Approve event (Faculty only)
router.post('/:id/approve', authenticate, authorize('faculty'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.approvalStatus !== 'pending') {
      return res.status(400).json({ message: 'Event is not pending approval' });
    }

    // Check for venue/date conflicts with other approved events
    const eventDate = new Date(event.date);
    const startOfDay = new Date(eventDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(eventDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    const conflictingEvent = await Event.findOne({
      venue: event.venue,
      date: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      approvalStatus: 'approved',
      _id: { $ne: req.params.id }
    });

    if (conflictingEvent) {
      return res.status(409).json({ 
        message: 'Cannot approve: Venue conflict detected',
        conflictDetails: {
          existingEvent: conflictingEvent.title,
          venue: conflictingEvent.venue,
          date: conflictingEvent.date,
          time: conflictingEvent.time
        }
      });
    }

    event.approvalStatus = 'approved';
    event.facultyRemarks = req.body.remarks || '';
    await event.save();

    const populatedEvent = await Event.findById(event._id).populate('organiserId', 'name email');

    // Emit real-time updates via Socket.io
    const io = req.app.get('io');
    io.emit('eventApproved', {
      event: populatedEvent,
      organiserId: event.organiserId.toString()
    });
    
    // Notify the specific organiser
    io.to(`organiser_${event.organiserId}`).emit('notification', {
      type: 'approval',
      message: `Your event "${event.title}" has been approved!`,
      event: populatedEvent
    });

    res.json(populatedEvent);
  } catch (error) {
    console.error('Approve event error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Reject event (Faculty only)
router.post('/:id/reject', authenticate, authorize('faculty'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.approvalStatus !== 'pending') {
      return res.status(400).json({ message: 'Event is not pending approval' });
    }

    event.approvalStatus = 'rejected';
    event.facultyRemarks = req.body.remarks || 'Event rejected';
    await event.save();

    const populatedEvent = await Event.findById(event._id).populate('organiserId', 'name email');

    // Emit real-time updates via Socket.io
    const io = req.app.get('io');
    
    // Notify the specific organiser
    io.to(`organiser_${event.organiserId}`).emit('notification', {
      type: 'rejection',
      message: `Your event "${event.title}" has been rejected.`,
      remarks: event.facultyRemarks,
      event: populatedEvent
    });

    res.json(populatedEvent);
  } catch (error) {
    console.error('Reject event error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
