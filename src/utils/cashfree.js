import Swal from 'sweetalert2';
import { apiRequest } from '../lib/api';

let sdkPromise = null;

export function loadCashfreeSdk() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'));
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-cashfree-sdk="v3"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Cashfree));
      existing.addEventListener('error', () => reject(new Error('Failed to load Cashfree SDK')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.dataset.cashfreeSdk = 'v3';
    script.onload = () => {
      if (window.Cashfree) resolve(window.Cashfree);
      else reject(new Error('Cashfree SDK loaded without window.Cashfree'));
    };
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error('Failed to load Cashfree Checkout SDK'));
    };
    document.head.appendChild(script);
  });

  return sdkPromise;
}

export async function startClientCashfreePayment({
  purpose,
  amount,
  invoice_id,
  booking_payload,
  title = 'Cashfree Payment'
}) {
  const orderRes = await apiRequest('CLIENT', '/api/client/cashfree/order', {
    method: 'POST',
    body: {
      purpose,
      amount,
      invoice_id,
      booking_payload,
      return_url: typeof window !== 'undefined' ? window.location.href : undefined
    }
  });

  if (orderRes.mode === 'CASHFREE_PG') {
    const CashfreeFactory = await loadCashfreeSdk();
    const cashfree = CashfreeFactory({
      mode: orderRes.cashfree_env === 'production' ? 'production' : 'sandbox'
    });
    const result = await cashfree.checkout({
      paymentSessionId: orderRes.payment_session_id,
      redirectTarget: '_modal'
    });
    if (result?.error) {
      throw new Error(result.error.message || 'Cashfree payment was cancelled or failed.');
    }
  } else {
    const confirm = await Swal.fire({
      title,
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.5;color:#334155;">
          <div style="background:#EEF2FF;border:1px solid #C7D2FE;border-radius:10px;padding:10px 12px;margin-bottom:10px;">
            <strong style="color:#3730A3;">Cashfree Checkout (Test Mode)</strong><br/>
            Order ID: <code>${orderRes.order_id}</code><br/>
            Amount: <strong>₹${Number(orderRes.order?.amount || amount || 0).toLocaleString('en-IN')}</strong>
          </div>
          <div style="font-size:12px;color:#64748B;">
            Live/Sandbox Cashfree popup ke liye <code>Backend/.env</code> me <code>CASHFREE_APP_ID</code> aur <code>CASHFREE_SECRET_KEY</code> add karein. Abhi aap test payment confirm kar sakte hain.
          </div>
        </div>
      `,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: `Pay ₹${Number(orderRes.order?.amount || amount || 0).toLocaleString('en-IN')} (Cashfree)`,
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#5B21B6'
    });
    if (!confirm.isConfirmed) {
      throw new Error('Cashfree payment cancelled');
    }
  }

  return apiRequest('CLIENT', '/api/client/cashfree/verify', {
    method: 'POST',
    body: { order_id: orderRes.order_id }
  });
}
