const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on(
  'appointment-booked',
  async ({ appointmentNo, doctorName, date, timeSlot }) => {
    try {
      const startTimestamp = new Date().toISOString();
      console.log(
        `[REMINDER] start [${startTimestamp}] Sending SMS reminder for ${appointmentNo} (${doctorName})`
      );

      // Simulate a 2-second asynchronous SMS gateway call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const doneTimestamp = new Date().toISOString();
      const dateStr =
        date instanceof Date ? date.toISOString().slice(0, 10) : String(date);
      console.log(
        `[REMINDER] done  [${doneTimestamp}] SMS reminder sent for ${appointmentNo} on ${dateStr} at ${timeSlot}`
      );
    } catch (error) {
      console.error(
        `[REMINDER] error [${new Date().toISOString()}] Failed to send reminder: ${error.message}`
      );
    }
  }
);
