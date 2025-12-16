import nodemailer from 'nodemailer';

// Email configuration from environment variables
const getEmailConfig = () => ({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

// Create transporter (reusable)
let transporter: nodemailer.Transporter | null = null;

const getTransporter = () => {
  if (!transporter) {
    const config = getEmailConfig();
    
    // If no SMTP credentials, use ethereal for testing (emails go to ethereal.email)
    if (!config.auth.user || !config.auth.pass) {
      console.warn('⚠️  No SMTP credentials provided. Emails will be logged to console.');
      return null;
    }
    
    transporter = nodemailer.createTransport(config);
  }
  return transporter;
};

// App name for emails
const APP_NAME = 'UniXchange';

interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Send an email
 */
export const sendEmail = async (options: SendEmailOptions): Promise<boolean> => {
  const transport = getTransporter();
  
  // If no transporter (no SMTP config), log to console instead
  if (!transport) {
    console.log('\n📧 ===== EMAIL (DEV MODE) =====');
    console.log(`To: ${options.to}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Body: ${options.text}`);
    console.log('================================\n');
    return true;
  }
  
  try {
    await transport.sendMail({
      from: `"${APP_NAME}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    return false;
  }
};

/**
 * Send OTP verification email
 */
export const sendOTPEmail = async (email: string, otp: string): Promise<boolean> => {
  const subject = `Your ${APP_NAME} verification code`;
  
  const text = `
Hi there!

Your verification code for ${APP_NAME} is: ${otp}

This code will expire in 10 minutes.

If you didn't request this code, you can safely ignore this email.

Cheers,
The ${APP_NAME} Team
  `.trim();
  
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .code { 
      font-size: 32px; 
      font-weight: bold; 
      letter-spacing: 8px; 
      background: #f5f5f5; 
      padding: 20px; 
      text-align: center; 
      border-radius: 8px;
      margin: 20px 0;
    }
    .footer { color: #888; font-size: 12px; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="container">
    <h2>Verify your email</h2>
    <p>Hi there!</p>
    <p>Your verification code for <strong>${APP_NAME}</strong> is:</p>
    <div class="code">${otp}</div>
    <p>This code will expire in <strong>10 minutes</strong>.</p>
    <p>If you didn't request this code, you can safely ignore this email.</p>
    <div class="footer">
      <p>Cheers,<br>The ${APP_NAME} Team</p>
    </div>
  </div>
</body>
</html>
  `.trim();
  
  return sendEmail({ to: email, subject, text, html });
};

/**
 * Send password reset email (for future use)
 */
export const sendPasswordResetEmail = async (email: string, otp: string): Promise<boolean> => {
  const subject = `Reset your ${APP_NAME} password`;
  
  const text = `
Hi there!

We received a request to reset your ${APP_NAME} password.

Your reset code is: ${otp}

This code will expire in 10 minutes.

If you didn't request this, you can safely ignore this email - your password won't be changed.

Cheers,
The ${APP_NAME} Team
  `.trim();
  
  return sendEmail({ to: email, subject, text });
};
