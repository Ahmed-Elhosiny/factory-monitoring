const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

const sendUserCredentials = async (email, password, firstName, role) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: email,
      subject: "Your Factory Monitoring System Credentials",
      html: `
        <h2>Welcome to Factory Monitoring System</h2>
        <p>Hello ${firstName},</p>
        <p>Your account has been created with the role of <strong>${role}</strong>. Here are your login credentials:</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Password:</strong> ${password}</p>
        <p>Please change your password after your first login.</p>
        `,
    };
    // <p>Login at: <a href="http://localhost:3000/api/auth/login">Login Here</a></p>

    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent: " + info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: error.message };
  }
};

const sendTicketNotification = async (ticketType, ticketData) => {
  try {
    // Determine recipient email based on ticket type
    let recipientEmail;
    switch (ticketType.toLowerCase()) {
      case "quality":
        recipientEmail = "quality@factory.com";
        break;
      case "maintenance":
        recipientEmail = "maintenance@factory.com";
        break;
      case "other":
        recipientEmail = "supervisor@factory.com";
        break;
      default:
        recipientEmail = "supervisor@factory.com";
    }

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: recipientEmail,
      subject: `New ${ticketType} Ticket - Machine ${ticketData.machineNumber}`,
      html: `
        <h2>New Ticket Created</h2>
        <p><strong>Ticket Type:</strong> ${ticketType}</p>
        <p><strong>User Name:</strong> ${ticketData.userName}</p>
        <p><strong>Machine Number:</strong> ${ticketData.machineNumber}</p>
        <p><strong>Shift:</strong> ${ticketData.shift}</p>
        <p><strong>Date:</strong> ${new Date(ticketData.date).toLocaleString()}</p>
        <p><strong>Cause:</strong> ${ticketData.cause}</p>
        <p><strong>Status:</strong> ${ticketData.status}</p>
        ${ticketData.attachment && ticketData.attachment.length > 0 
          ? `<p><strong>Attachments:</strong> ${ticketData.attachment.length} file(s)</p>` 
          : ''}
        <p>Please review and take appropriate action.</p>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Ticket notification email sent: " + info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending ticket notification email:", error);
    return { success: false, error: error.message };
  }
};

module.exports = { sendUserCredentials, sendTicketNotification };
