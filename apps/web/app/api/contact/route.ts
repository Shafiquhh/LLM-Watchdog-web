import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, message } = body;

    if (!email || !message) {
      return NextResponse.json(
        { error: 'Email and message are required.' },
        { status: 400 }
      );
    }

    // Destination email kept strictly secure on the server
    const targetEmail = process.env.CONTACT_RECIPIENT_EMAIL || 'shaqatwork@gmail.com';
    const senderName = name ? String(name).trim() : 'Website Visitor';
    const senderEmail = String(email).trim();
    const userMessage = String(message).trim();

    console.log(`[CONTACT FORM] Message from ${senderName} (${senderEmail}) to ${targetEmail}:`);
    console.log(userMessage);

    // 1. If RESEND_API_KEY is configured in Vercel, dispatch via Resend
    if (process.env.RESEND_API_KEY) {
      try {
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM || 'LLM Watchdog <contact@llmwatchdog.com>',
            to: [targetEmail],
            reply_to: senderEmail,
            subject: `[LLM Watchdog Inquiry] New message from ${senderName}`,
            text: `Name: ${senderName}\nEmail: ${senderEmail}\n\nMessage:\n${userMessage}`,
          }),
        });

        if (!resendRes.ok) {
          const errData = await resendRes.text();
          console.error('[Resend Error]', errData);
        }
      } catch (emailErr) {
        console.error('[Email Dispatch Error]', emailErr);
      }
    }

    // 2. If Web3Forms or webhook is configured
    if (process.env.CONTACT_WEBHOOK_URL) {
      try {
        await fetch(process.env.CONTACT_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: targetEmail,
            from: senderEmail,
            name: senderName,
            message: userMessage,
          }),
        });
      } catch (whErr) {
        console.error('[Webhook Error]', whErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your message has been received.',
    });
  } catch (error: any) {
    console.error('[Contact API Error]:', error);
    return NextResponse.json(
      { error: 'Failed to process contact message.' },
      { status: 500 }
    );
  }
}
