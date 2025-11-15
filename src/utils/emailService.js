import { Resend } from "resend";
import { ApiError } from "./apiError.js";

const resend = new Resend(process.env.RESEND_API_KEY);


// Send welcome email to new user
const sendWelcomeEmail = async (email, name) => {
  try {
    const { data, error } = await resend.emails.send({
      from: `Saavi Support <${process.env.EMAIL_FROM}>`,
      to: [email],
      subject: "Welcome to SaaviGen.AI!",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to SaaviGen.AI! 🎉</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>Thank you for joining SaaviGen.AI! We're excited to have you on board.</p>
              <p>We're dedicated to helping you unlock the power of Generative AI safely, responsibly, and compliantly.</p>
              <p>Here's what you can do next:</p>
              <ul>
                <li>Explore our AI training programs</li>
                <li>Check out our latest articles on GenAI</li>
                <li>Book a consultation with our experts</li>
              </ul>
              <a href="https://saavigen.ai" class="button">Visit Our Website</a>
              <p style="margin-top: 30px;">If you have any questions, feel free to reach out to us at <a href="mailto:contact@saavigen.ai">contact@saavigen.ai</a></p>
            </div>
            <div class="footer">
              <p>&copy; 2024 SaaviGen.AI. All rights reserved.</p>
              <p>Gurugram, Haryana, India</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Email service error:", error);
    return { success: false, error: error.message };
  }
};

// Send contact form notification to admin
const sendContactNotificationToAdmin = async (contactData) => {
  try {
    const { name, email, company, service, message, phone } = contactData;

    const { data, error } = await resend.emails.send({
      from: `Saavi Support <${process.env.EMAIL_FROM}>`,
      to: ["contact@saavigen.ai"], // Admin email
      subject: `🔔 New Contact Form Submission from ${name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border-radius: 10px; }
            .header { background: #667eea; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .info-row { margin: 15px 0; padding: 15px; background: white; border-radius: 5px; }
            .label { font-weight: bold; color: #667eea; }
            .message-box { background: white; padding: 20px; border-left: 4px solid #667eea; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>📩 New Contact Form Submission</h2>
            </div>
            <div style="padding: 20px;">
              <div class="info-row">
                <span class="label">Name:</span> ${name}
              </div>
              <div class="info-row">
                <span class="label">Email:</span> <a href="mailto:${email}">${email}</a>
              </div>
              ${company ? `<div class="info-row"><span class="label">Company:</span> ${company}</div>` : ""}
              ${phone ? `<div class="info-row"><span class="label">Phone:</span> ${phone}</div>` : ""}
              <div class="info-row">
                <span class="label">Service Interest:</span> ${service || "Not specified"}
              </div>
              <div class="message-box">
                <span class="label">Message:</span>
                <p>${message}</p>
              </div>
              <div class="info-row" style="text-align: center;">
                <a href="https://admin.saavigen.ai/contacts" style="display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px;">View in Admin Panel</a>
              </div>
            </div>
            <div class="footer">
              <p>This is an automated notification from SaaviGen.AI contact form</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Email service error:", error);
    return { success: false, error: error.message };
  }
};

// Send contact form confirmation to user
const sendContactConfirmationToUser = async (email, name) => {
  try {
    const { data, error } = await resend.emails.send({
      from: `Saavi Support <${process.env.EMAIL_FROM}>`,
      to: [email],
      subject: "Thank You for Contacting SaaviGen.AI",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Thank You for Reaching Out! 💙</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>We've received your message and appreciate you taking the time to contact us.</p>
              <p>Our team will review your inquiry and get back to you within <strong>24-48 hours</strong>.</p>
              <p>In the meantime, feel free to:</p>
              <ul>
                <li>Explore our <a href="https://saavigen.ai/articles">latest articles</a> on GenAI</li>
                <li>Check out our <a href="https://saavigen.ai/events">upcoming events</a></li>
                <li>Follow us on <a href="https://www.linkedin.com/company/saavigen">LinkedIn</a></li>
              </ul>
              <p style="margin-top: 30px;">Best regards,<br><strong>The SaaviGen.AI Team</strong></p>
            </div>
            <div class="footer">
              <p>&copy; 2024 SaaviGen.AI. All rights reserved.</p>
              <p>contact@saavigen.ai | +91 9742266597</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Email service error:", error);
    return { success: false, error: error.message };
  }
};

// Send event registration confirmation
const sendEventRegistrationEmail = async (email, name, eventDetails) => {
  try {
    const { data, error } = await resend.emails.send({
      from: `Saavi Support <${process.env.EMAIL_FROM}>`,
      to: [email],
      subject: `Event Registration Confirmed: ${eventDetails.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; }
            .event-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
            .event-detail { margin: 10px 0; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Registration Confirmed!</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>You're all set! Your registration for the following event has been confirmed:</p>
              <div class="event-card">
                <h3>${eventDetails.title}</h3>
                <div class="event-detail"><strong>📅 Date:</strong> ${new Date(eventDetails.startDate).toLocaleDateString()}</div>
                <div class="event-detail"><strong>🕐 Time:</strong> ${new Date(eventDetails.startDate).toLocaleTimeString()}</div>
                <div class="event-detail"><strong>📍 Mode:</strong> ${eventDetails.mode}</div>
                ${eventDetails.registrationLink ? `<a href="${eventDetails.registrationLink}" class="button">Join Event</a>` : ""}
              </div>
              <p>We look forward to seeing you there!</p>
              <p style="margin-top: 30px;">Best regards,<br><strong>The SaaviGen.AI Team</strong></p>
            </div>
            <div class="footer">
              <p>&copy; 2024 SaaviGen.AI. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Email service error:", error);
    return { success: false, error: error.message };
  }
};

// Send password reset email
const sendPasswordResetEmail = async (email, name, resetToken) => {
  try {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

    const { data, error } = await resend.emails.send({
      from: "SaaviGen.AI <noreply@saavigen.ai>",
      to: [email],
      subject: "Password Reset Request - SaaviGen.AI",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #667eea; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Password Reset Request</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>We received a request to reset your password for your SaaviGen.AI account.</p>
              <p>Click the button below to reset your password:</p>
              <a href="${resetUrl}" class="button">Reset Password</a>
              <div class="warning">
                <strong>⚠️ Security Note:</strong> This link will expire in 1 hour. If you didn't request this, please ignore this email.
              </div>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #667eea;">${resetUrl}</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 SaaviGen.AI. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Email service error:", error);
    return { success: false, error: error.message };
  }
};

export {
  sendWelcomeEmail,
  sendContactNotificationToAdmin,
  sendContactConfirmationToUser,
  sendEventRegistrationEmail,
  sendPasswordResetEmail,
};