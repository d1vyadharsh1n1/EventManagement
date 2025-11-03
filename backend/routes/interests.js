const express = require('express');
const Event = require('../models/Event');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Mark interest (Student only)
router.post('/:eventId/interested', authenticate, authorize('student'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.approvalStatus !== 'approved') {
      return res.status(400).json({ message: 'Event is not approved yet' });
    }

    const isAlreadyInterested = event.interestedStudents.includes(req.user._id);

    if (isAlreadyInterested) {
      // Remove interest
      event.interestedStudents = event.interestedStudents.filter(
        id => id.toString() !== req.user._id.toString()
      );
      event.interestedCount = Math.max(0, event.interestedCount - 1);
    } else {
      // Add interest
      event.interestedStudents.push(req.user._id);
      event.interestedCount += 1;
    }

    await event.save();
    const populatedEvent = await Event.findById(event._id).populate('organiserId', 'name email');

    // Emit real-time update via Socket.io
    const io = req.app.get('io');
    io.emit('interestUpdated', {
      eventId: event._id,
      interestedCount: event.interestedCount,
      isInterested: !isAlreadyInterested
    });

    // Notify organiser
    io.to(`organiser_${event.organiserId}`).emit('notification', {
      type: 'interest',
      message: `A student ${!isAlreadyInterested ? 'marked interest' : 'removed interest'} in your event "${event.title}"`,
      event: populatedEvent
    });

    res.json({
      event: populatedEvent,
      isInterested: !isAlreadyInterested,
      interestedCount: event.interestedCount
    });
  } catch (error) {
    console.error('Toggle interest error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get interest status for current user
router.get('/:eventId/status', authenticate, authorize('student'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const isInterested = event.interestedStudents.includes(req.user._id);

    res.json({
      isInterested,
      interestedCount: event.interestedCount
    });
  } catch (error) {
    console.error('Get interest status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
