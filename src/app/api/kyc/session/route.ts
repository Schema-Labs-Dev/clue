import { NextRequest, NextResponse } from 'next/server';

const DIDIT_API_KEY = process.env.DIDIT_API_KEY || '';
const DIDIT_WORKFLOW_ID = process.env.DIDIT_WORKFLOW_ID || '';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://useclue.com';

export async function POST(req: NextRequest) {
  try {
    const { walletAddress } = await req.json();

    if (!walletAddress) {
      return NextResponse.json({ error: 'Wallet address required' }, { status: 400 });
    }

    if (!DIDIT_API_KEY || !DIDIT_WORKFLOW_ID) {
      return NextResponse.json({ error: 'KYC service not configured' }, { status: 503 });
    }

    const response = await fetch('https://verification.didit.me/v3/session/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': DIDIT_API_KEY,
      },
      body: JSON.stringify({
        workflow_id: DIDIT_WORKFLOW_ID,
        vendor_data: walletAddress,
        callback: `${APP_URL}/console/kyc?status=complete`,
        metadata: {
          platform: 'clue',
          chain: 'bnb',
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Didit session creation failed:', response.status, err);
      return NextResponse.json(
        { error: 'Failed to create verification session', detail: err, status: response.status },
        { status: 500 }
      );
    }

    const data = await response.json();

    // Didit v3 returns session_url, map to url for frontend
    const url = data.url || data.session_url || data.verification_url;
    return NextResponse.json({ ...data, url });
  } catch (error) {
    console.error('KYC session error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
