import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: NextRequest) {
  try {
    const { feedback, email, pageUrl } = await req.json();

    if (!feedback || typeof feedback !== 'string' || feedback.trim().length === 0) {
      return NextResponse.json(
        { error: 'Feedback message cannot be empty' },
        { status: 400 }
      );
    }

    const trimmedFeedback = feedback.trim();
    const recipient = (process.env.FEEDBACK_RECIPIENT || 'fyntbox@gmail.com').replace(/^["']|["']$/g, '').trim();
    const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || '').replace(/^["']|["']$/g, '').trim();
    const smtpPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS || '').replace(/^["']|["']$/g, '').trim();
    const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').replace(/^["']|["']$/g, '').trim();
    const smtpPort = Number(process.env.SMTP_PORT) || 465;

    let emailSent = false;

    if (smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

        await transporter.sendMail({
          from: `"Synex Flow Feedback" <${smtpUser}>`,
          to: recipient,
          replyTo: email && email.includes('@') ? email : smtpUser,
          subject: `[Synex Flow] New User Feedback`,
          text: `User Feedback:\n\n${trimmedFeedback}\n\nSender Email: ${email || 'Not provided'}\nPage: ${pageUrl || 'N/A'}\nDate: ${new Date().toISOString()}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
              <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">New Feedback Received</h2>
              <div style="background-color: #f8fafc; border-left: 4px solid #6366f1; padding: 16px; border-radius: 4px; margin: 20px 0;">
                <p style="white-space: pre-wrap; font-size: 15px; color: #1e293b; line-height: 1.6; margin: 0;">${trimmedFeedback}</p>
              </div>
              <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #64748b;">
                <tr>
                  <td style="padding: 6px 0; font-weight: 600; width: 100px;">Sender:</td>
                  <td style="padding: 6px 0; color: #334155;">${email || 'Anonymous (Not provided)'}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: 600;">Page URL:</td>
                  <td style="padding: 6px 0; color: #334155;">${pageUrl || 'Application Root'}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: 600;">Timestamp:</td>
                  <td style="padding: 6px 0; color: #334155;">${new Date().toLocaleString()}</td>
                </tr>
              </table>
            </div>
          `,
        });
        emailSent = true;
        console.log(`[NODEMAILER] Feedback successfully emailed to ${recipient}`);
      } catch (err: any) {
        console.error('[NODEMAILER_ERROR] Failed to send email via SMTP:', err);
      }
    } else {
      console.log(`[FEEDBACK] Logged feedback for ${recipient}:`, {
        feedback: trimmedFeedback,
        email: email || 'Anonymous',
        pageUrl,
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      emailSent,
      message: 'Feedback received successfully. Thank you!',
    });
  } catch (err: any) {
    console.error('[FEEDBACK_API_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to submit feedback' },
      { status: 500 }
    );
  }
}

