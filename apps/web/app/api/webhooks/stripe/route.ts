import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature');

    // In local development or testing without live Stripe keys, handle mock / test webhook events
    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    console.log(`[Stripe Webhook] Received event: ${event.type || 'unknown'}`);

    if (event.type === 'checkout.session.completed') {
      const session = event.data?.object;
      const customerId = session?.customer;
      const subscriptionId = session?.subscription;
      const clientReferenceId = session?.client_reference_id; // workspaceId or user email

      if (clientReferenceId) {
        await db.workspace.updateMany({
          where: {
            OR: [
              { id: clientReferenceId },
              { slug: clientReferenceId },
            ],
          },
          data: {
            plan: 'PRO',
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
          },
        });
        console.log(`[Stripe Webhook] Upgraded workspace ${clientReferenceId} to PRO tier`);
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data?.object;
      if (subscription?.id) {
        await db.workspace.updateMany({
          where: { stripeSubscriptionId: subscription.id },
          data: { plan: 'FREE' },
        });
        console.log(`[Stripe Webhook] Downgraded workspace subscription ${subscription.id} to FREE tier`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('[Stripe Webhook] Error:', error);
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
