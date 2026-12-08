const EventEmitter = require('events');

class AppointmentEmitter extends EventEmitter {}

// Export a single shared EventEmitter instance across the application
module.exports = new AppointmentEmitter();
