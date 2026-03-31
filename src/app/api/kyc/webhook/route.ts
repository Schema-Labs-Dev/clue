import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const DIDIT_WEBHOOK_SECRET = process.env.DIDIT_WEBHOOK_SECRET || '';
const BACKEND_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

function verifySignature(
  timestamp: string,
  sessionId: string,
  status: string,
  webhookType: string,
  signature: string,
): boolean {
  if (!DIDIT_WEBHOOK_SECRET) return false;
  const canonical = `${timestamp}:${sessionId}:${status}:${webhookType}`;
  const expected = crypto
    .createHmac('sha256', DIDIT_WEBHOOK_SECRET)
    .update(canonical)
    .digest('hex');
  return signature === expected;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const timestamp = req.headers.get('x-timestamp') || '';
    const signature = req.headers.get('x-signature-simple') || '';

    // 1. Verify Didit webhook signature
    if (DIDIT_WEBHOOK_SECRET) {
      const valid = verifySignature(
        timestamp,
        body.session_id,
        body.status,
        body.webhook_type,
        signature,
      );
      if (!valid) {
        console.error('[KYC Webhook] Invalid signature');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }

    const walletAddress = body.vendor_data;
    const status = body.status;
    const webhookType = body.webhook_type;

    console.log(
      `[KYC Webhook] type=${webhookType} wallet=${walletAddress} status=${status} session=${body.session_id}`,
    );

    // 2. On approval, forward to backend to write KYC status on-chain
    if (status === 'Approved') {
      try {
        const backendRes = await fetch(`${BACKEND_URL}/kyc/didit-approved`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            walletAddress,
            sessionId: body.session_id,
            decision: body.decision || null,
          }),
        });

        const result = await backendRes.json();

        if (result.success) {
          console.log(`[KYC Webhook] On-chain verified: tx=${result.txHash}`);
        } else {
          console.error(`[KYC Webhook] Backend rejected:`, result.error);
        }
      } catch (backendErr) {
        // Log but don't fail — return 200 to Didit to prevent unnecessary retries
        console.error('[KYC Webhook] Backend call failed:', backendErr);
      }
    }

    if (status === 'Declined') {
      console.log(`[KYC Webhook] DECLINED wallet=${walletAddress}`);
      // TODO: notify user via email/push that KYC was declined
    }

    // Always return 200 — Didit retries on non-200
    return NextResponse.json({ received: true, status }, { status: 200 });
  } catch (error) {
    console.error('[KYC Webhook] Error:', error);
    // Still return 200 to prevent Didit retry storm
    return NextResponse.json({ received: true, error: 'processing_error' }, { status: 200 });
  }
}
