const express = require('express');
const Event = require('../models/Event');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all events (filtered by role)
router.get('/', authenticate, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'organiser') {
      query = { organiserId: req.user._id };
    } else if (req.user.role === 'student') {
      query = { approvalStatus: 'approved' };
    } else if (req.user.role === 'faculty') {
      // Faculty can see all events
      query = {};
    }

    const events = await Event.find(query)
      .populate('organiserId', 'name email')
      .sort({ createdAt: -1 });

    res.json(events);
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single event
router.get('/:id', authenticate, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organiserId', 'name email');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Students can only see approved events
    if (req.user.role === 'student' && event.approvalStatus !== 'approved') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(event);
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create event (Organiser only)
router.post('/', authenticate, authorize('organiser'), async (req, res) => {
  try {
    const { title, description, venue, date, time, expectedParticipants, category } = req.body;

    if (!title || !description || !venue || !date || !time || !expectedParticipants || !category) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check for venue/date conflicts with approved events
    const eventDate = new Date(date);
    const startOfDay = new Date(eventDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(eventDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    const conflictingEvent = await Event.findOne({
      venue,
      date: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      approvalStatus: 'approved'
    });

    if (conflictingEvent) {
      return res.status(409).json({ 
        message: 'Venue conflict detected',
        conflictDetails: {
          existingEvent: conflictingEvent.title,
          venue: conflictingEvent.venue,
          date: conflictingEvent.date,
          time: conflictingEvent.time
        }
      });
    }

    const event = new Event({
      title,
      description,
      venue,
      date: new Date(date),
      time,
      expectedParticipants,
      category,
      organiserId: req.user._id,
      approvalStatus: 'pending'
    });

    await event.save();
    const populatedEvent = await Event.findById(event._id).populate('organiserId', 'name email');

    res.status(201).json(populatedEvent);
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update event (Organiser only, before approval)
router.put('/:id', authenticate, authorize('organiser'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.organiserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit your own events' });
    }

    if (event.approvalStatus === 'approved') {
      return res.status(400).json({ message: 'Cannot edit approved events' });
    }

    // Check for conflicts if venue/date is being changed
    if (req.body.venue || req.body.date) {
      const venue = req.body.venue || event.venue;
      const date = req.body.date ? new Date(req.body.date) : event.date;
      
      const eventDate = new Date(date);
      const startOfDay = new Date(eventDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(eventDate);
      endOfDay.setHours(23, 59, 59, 999);
      
      const conflictingEvent = await Event.findOne({
        venue,
        date: {
          $gte: startOfDay,
          $lte: endOfDay
        },
        approvalStatus: 'approved',
        _id: { $ne: req.params.id }
      });

      if (conflictingEvent) {
        return res.status(409).json({ 
          message: 'Venue conflict detected',
          conflictDetails: {
            existingEvent: conflictingEvent.title,
            venue: conflictingEvent.venue,
            date: conflictingEvent.date,
            time: conflictingEvent.time
          }
        });
      }
    }

    Object.assign(event, req.body);
    if (req.body.date) {
      event.date = new Date(req.body.date);
    }

    await event.save();
    const populatedEvent = await Event.findById(event._id).populate('organiserId', 'name email');

    // Emit update via Socket.io
    const io = req.app.get('io');
    io.emit('eventUpdated', populatedEvent);

    res.json(populatedEvent);
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete event (Organiser only, before approval)
router.delete('/:id', authenticate, authorize('organiser'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.organiserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own events' });
    }

    if (event.approvalStatus === 'approved') {
      return res.status(400).json({ message: 'Cannot delete approved events' });
    }

    await Event.findByIdAndDelete(req.params.id);

    // Emit deletion via Socket.io
    const io = req.app.get('io');
    io.emit('eventDeleted', { eventId: req.params.id });

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
