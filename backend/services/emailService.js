const nodemailer = require('nodemailer');
const pool = require('../config/db');

let transporter = null;

function clean(value = '') {
  return String(value ?? '').trim();
}

function escapeHtml(value = '') {
  return clean(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function money(value) {
  return Number(value || 0).toLocaleString('en-LK', { maximumFractionDigits: 2 });
}

function hasRealSmtp() {
  const emailPass = clean(process.env.EMAIL_PASS).replace(/\s+/g, '');
  return Boolean(clean(process.env.EMAIL_HOST || 'smtp.gmail.com') && clean(process.env.EMAIL_USER) && emailPass);
}

function getTransporter() {
  if (transporter) return transporter;
  const emailPass = clean(process.env.EMAIL_PASS).replace(/\s+/g, '');
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT || 587),
    secure: String(process.env.EMAIL_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: emailPass
    }
  });
  return transporter;
}

async function logEmail({ to, subject, body, status = 'demo_saved', error = '' }) {
  try {
    await pool.query(
      'INSERT INTO email_logs (recipient_email, subject, body, status, error_message) VALUES (?, ?, ?, ?, ?)',
      [clean(to), clean(subject), body || '', status, clean(error)]
    );
  } catch (err) {
    console.log('Email log skipped:', err.message);
  }
}

async function deliverEmail({ to, subject, text, html }) {
  if (!clean(to)) {
    return { status: 'skipped', message: 'Customer email address is not available' };
  }

  if (!hasRealSmtp()) {
    await logEmail({ to, subject, body: html, status: 'demo_saved' });
    console.log(`\n===== NATUREBLOOM DEMO EMAIL =====\nTo: ${to}\nSubject: ${subject}\nSaved to email_logs\n==================================\n`);
    return {
      status: 'demo_saved',
      message: 'Email content saved in email_logs. Add Gmail SMTP settings to send real emails.'
    };
  }

  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || `NatureBloom <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html
    });
    await logEmail({ to, subject, body: html, status: 'sent' });
    return { status: 'sent', message: 'Email sent successfully' };
  } catch (err) {
    await logEmail({ to, subject, body: html, status: 'failed', error: err.message });
    console.error('Email sending failed:', err.message);
    return { status: 'failed', message: err.message };
  }
}

function emailShell({ preheader, bannerColor = '#166534', bannerBackground = '#f0fdf4', icon = '🌿', title, subtitle, content }) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f6f3;font-family:Arial,Helvetica,sans-serif;color:#243127;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader || subtitle || title)}</div>
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f3f6f3;padding:28px 12px;">
    <tr><td align="center">
      <table width="620" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;max-width:620px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 10px 35px rgba(20,70,42,.10);">
        <tr>
          <td style="background:linear-gradient(135deg,#163d2b,#2f7d50);padding:30px 34px;text-align:center;">
            <div style="font-size:29px;font-weight:900;color:#ffffff;letter-spacing:-.8px;">🌿 NatureBloom</div>
            <div style="color:#c9f2d4;font-size:13px;margin-top:6px;">Plant Nursery & Islandwide Delivery</div>
          </td>
        </tr>
        <tr>
          <td style="background:${bannerBackground};padding:25px 34px;text-align:center;border-bottom:1px solid #e5eee7;">
            <div style="font-size:42px;line-height:1;">${icon}</div>
            <h1 style="color:${bannerColor};font-size:25px;margin:10px 0 5px;">${escapeHtml(title)}</h1>
            <p style="color:#53705c;font-size:14px;margin:0;">${escapeHtml(subtitle || '')}</p>
          </td>
        </tr>
        <tr><td style="padding:30px 34px;">${content}</td></tr>
        <tr>
          <td style="background:#f8faf8;padding:22px 34px;text-align:center;border-top:1px solid #e7ece8;">
            <b style="color:#25623f;">NatureBloom Plant Nursery</b><br/>
            <span style="color:#7c8b80;font-size:12px;line-height:1.7;">Healthy plants, careful packing and islandwide delivery.<br/>This is an automatic order notification.</span>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function buildItemsTable(items = [], subtotal, deliveryFee, total) {
  const rows = items.map(item => `
    <tr>
      <td style="padding:11px 8px;border-bottom:1px solid #edf1ee;">
        <b style="color:#234b34;">${escapeHtml(item.name)}</b><br/>
        <small style="color:#718077;">${item.type === 'package' || item.item_type === 'package' ? '📦 Package' : '🌿 Plant'} · Qty ${Number(item.quantity || 1)}</small>
      </td>
      <td style="padding:11px 8px;border-bottom:1px solid #edf1ee;text-align:right;font-weight:700;color:#2d6a4f;">Rs. ${money(Number(item.price || 0) * Number(item.quantity || 1))}</td>
    </tr>`).join('');

  return `
    <div style="border:1px solid #e8eee9;border-radius:13px;overflow:hidden;margin:22px 0;">
      <div style="background:#2d6a4f;color:#ffffff;padding:12px 17px;font-size:13px;font-weight:800;">ORDER ITEMS</div>
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="padding:0 10px;">
        ${rows}
        <tr><td style="padding:9px 8px;color:#647269;">Subtotal</td><td style="padding:9px 8px;text-align:right;">Rs. ${money(subtotal)}</td></tr>
        <tr><td style="padding:9px 8px;color:#647269;">Delivery fee</td><td style="padding:9px 8px;text-align:right;">${Number(deliveryFee || 0) === 0 ? '<b style="color:#15803d;">FREE</b>' : `Rs. ${money(deliveryFee)}`}</td></tr>
        <tr style="background:#eff9f1;"><td style="padding:13px 8px;font-weight:900;color:#194c30;">Total</td><td style="padding:13px 8px;text-align:right;font-size:18px;font-weight:900;color:#1f6a40;">Rs. ${money(total)}</td></tr>
      </table>
    </div>`;
}

function paymentDisplay(paymentMethod, paymentStatus) {
  const status = clean(paymentStatus) || 'Pending';
  if (status === 'Paid') return { label: 'Payment successful', color: '#15803d' };
  if (status === 'Pay on Delivery') return { label: 'Pay when delivered', color: '#b45309' };
  return { label: 'Payment pending verification', color: '#b45309' };
}

function buildOrderEmailHtml({ customerName, orderCode, paymentMethod, paymentStatus, paymentReference, total, subtotal, deliveryFee, items = [], address, city, phone, orderStatus }) {
  const payment = paymentDisplay(paymentMethod, paymentStatus);
  const paid = paymentStatus === 'Paid';
  const title = paid ? 'Payment Successful & Order Confirmed!' : 'Order Placed Successfully!';
  const subtitle = `${orderCode} · ${payment.label}`;

  const content = `
    <p style="font-size:15px;line-height:1.7;margin:0 0 18px;">Hello <b>${escapeHtml(customerName)}</b>,<br/><br/>
    Your NatureBloom order has been received successfully. ${paid ? 'Your demo card payment is marked as successful.' : 'You can pay the delivery person when the order arrives.'}</p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:18px;">
      <tr>
        <td style="background:#f7faf7;border-radius:12px;padding:15px 17px;vertical-align:top;">
          <b style="color:#2d6a4f;font-size:12px;">PAYMENT</b><br/><br/>
          <span style="font-size:14px;">${escapeHtml(paymentMethod)}</span><br/>
          <b style="color:${payment.color};font-size:13px;">${escapeHtml(payment.label)}</b>
          ${paymentReference ? `<br/><small style="color:#758177;">Ref: ${escapeHtml(paymentReference)}</small>` : ''}
        </td>
        <td width="12"></td>
        <td style="background:#f7faf7;border-radius:12px;padding:15px 17px;vertical-align:top;">
          <b style="color:#2d6a4f;font-size:12px;">ORDER STATUS</b><br/><br/>
          <span style="font-size:14px;font-weight:700;">${escapeHtml(orderStatus || 'Processing')}</span><br/>
          <small style="color:#758177;">You will receive emails as delivery progresses.</small>
        </td>
      </tr>
    </table>

    ${buildItemsTable(items, subtotal, deliveryFee, total)}

    <div style="background:#f8faf8;border-radius:12px;padding:17px;margin-top:18px;font-size:14px;line-height:1.75;">
      <b style="color:#2d6a4f;">🚚 Delivery details</b><br/>
      ${escapeHtml(address || 'Address not provided')}, ${escapeHtml(city || '')}<br/>
      Phone: ${escapeHtml(phone || 'Not provided')}
    </div>

    <div style="margin-top:20px;padding:17px;border-left:4px solid #2d6a4f;background:#f1f8f3;font-size:14px;line-height:1.8;">
      <b>Delivery notification flow</b><br/>
      Processing → Ready for Delivery → Out for Delivery → Delivered
    </div>`;

  return emailShell({
    preheader: subtitle,
    icon: paid ? '✅' : '🪴',
    title,
    subtitle,
    content
  });
}

const STATUS_META = {
  Pending: {
    icon: '⏳',
    title: 'Order Received - Payment Pending',
    message: 'Your order is saved. We will begin processing after payment verification.',
    color: '#9a6700',
    bg: '#fff8db'
  },
  'Payment Confirmed': {
    icon: '💳',
    title: 'Payment Successful',
    message: 'Your payment has been confirmed and the order can now move to preparation.',
    color: '#166534',
    bg: '#f0fdf4'
  },
  Processing: {
    icon: '🌱',
    title: 'Your Order Is Being Prepared',
    message: 'Our nursery team is checking, packing and preparing your plants for delivery.',
    color: '#166534',
    bg: '#f0fdf4'
  },
  'Ready for Delivery': {
    icon: '📦',
    title: 'Order Ready for Delivery',
    message: 'Your plants are packed safely and ready to leave the nursery.',
    color: '#1d4ed8',
    bg: '#eff6ff'
  },
  'Out for Delivery': {
    icon: '🚚',
    title: 'Your Order Is On the Way',
    message: 'The delivery person has collected your order and is travelling to your delivery address.',
    color: '#b45309',
    bg: '#fff7ed'
  },
  Delivered: {
    icon: '✅',
    title: 'Order Delivered Successfully',
    message: 'Your NatureBloom order has been marked as delivered. Thank you for choosing us!',
    color: '#166534',
    bg: '#f0fdf4'
  },
  Cancelled: {
    icon: '❌',
    title: 'Order Cancelled',
    message: 'This order has been cancelled. Contact NatureBloom if you need assistance.',
    color: '#b91c1c',
    bg: '#fef2f2'
  }
};

function buildDeliveryStatusEmailHtml({ order, status, deliveryPerson, notes }) {
  const meta = STATUS_META[status] || STATUS_META.Processing;
  const isDelivered = status === 'Delivered';
  const codPaidText = isDelivered && order.payment_method === 'Cash on Delivery'
    ? '<div style="margin-top:13px;color:#166534;font-weight:700;">✓ Cash on Delivery payment marked as received.</div>'
    : '';

  const content = `
    <p style="font-size:15px;line-height:1.75;margin:0 0 20px;">Hello <b>${escapeHtml(order.customer_name)}</b>,<br/><br/>${escapeHtml(meta.message)}</p>

    <div style="background:#f7faf7;border:1px solid #e6eee8;border-radius:13px;padding:18px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="font-size:14px;line-height:1.8;">
        <tr><td style="color:#718077;">Order ID</td><td style="text-align:right;font-weight:800;color:#234b34;">${escapeHtml(order.order_code)}</td></tr>
        <tr><td style="color:#718077;">Current status</td><td style="text-align:right;font-weight:800;color:${meta.color};">${escapeHtml(status)}</td></tr>
        <tr><td style="color:#718077;">Order total</td><td style="text-align:right;font-weight:800;">Rs. ${money(order.total)}</td></tr>
        <tr><td style="color:#718077;">Delivery city</td><td style="text-align:right;">${escapeHtml(order.city || '')}</td></tr>
        ${order.estimated_delivery ? `<tr><td style="color:#718077;">Estimated date</td><td style="text-align:right;">${escapeHtml(order.estimated_delivery)}</td></tr>` : ''}
      </table>
      ${codPaidText}
    </div>

    ${deliveryPerson ? `
      <div style="margin-top:18px;background:#eef7f1;border-radius:12px;padding:16px;font-size:14px;line-height:1.7;">
        <b style="color:#2d6a4f;">🚚 Delivery person</b><br/>
        ${escapeHtml(deliveryPerson.full_name || deliveryPerson.name || '')}
        ${deliveryPerson.phone ? `<br/>Phone: ${escapeHtml(deliveryPerson.phone)}` : ''}
      </div>` : ''}

    ${notes ? `
      <div style="margin-top:18px;border-left:4px solid #2d6a4f;background:#f8faf8;padding:15px 17px;font-size:14px;line-height:1.7;">
        <b>Delivery update</b><br/>${escapeHtml(notes)}
      </div>` : ''}

    <p style="font-size:13px;line-height:1.7;color:#77847b;margin:20px 0 0;">Delivery address: ${escapeHtml(order.address || '')}, ${escapeHtml(order.city || '')}<br/>We will continue to email you when the next delivery stage is updated.</p>`;

  return emailShell({
    preheader: `${order.order_code} is now ${status}`,
    bannerColor: meta.color,
    bannerBackground: meta.bg,
    icon: meta.icon,
    title: meta.title,
    subtitle: `${order.order_code} · ${status}`,
    content
  });
}

async function sendOrderConfirmation({ to, customerName, orderCode, paymentMethod, paymentStatus, paymentReference, total, subtotal, deliveryFee, items = [], address, city, phone, orderStatus }) {
  const paid = paymentStatus === 'Paid';
  const subject = paid
    ? `✅ Payment Successful - NatureBloom ${orderCode}`
    : `🪴 Order Placed Successfully - NatureBloom ${orderCode}`;
  const html = buildOrderEmailHtml({ customerName, orderCode, paymentMethod, paymentStatus, paymentReference, total, subtotal, deliveryFee, items, address, city, phone, orderStatus });
  const text = `Hello ${customerName},\n\nYour NatureBloom order ${orderCode} was placed successfully.\nPayment method: ${paymentMethod}\nPayment status: ${paymentStatus}\nOrder status: ${orderStatus}\nTotal: Rs. ${money(total)}\n\nDelivery address: ${address}, ${city}\n\nYou will receive email updates during the delivery process.`;
  return deliverEmail({ to, subject, text, html });
}

async function sendDeliveryStatusNotification({ order, status, deliveryPerson = null, notes = '' }) {
  if (!order || !order.email) return { status: 'skipped', message: 'Customer email address is not available' };
  const meta = STATUS_META[status] || STATUS_META.Processing;
  const subject = `${meta.icon} ${meta.title} - ${order.order_code}`;
  const html = buildDeliveryStatusEmailHtml({ order, status, deliveryPerson, notes });
  const text = `Hello ${order.customer_name},\n\n${meta.message}\n\nOrder: ${order.order_code}\nStatus: ${status}\nTotal: Rs. ${money(order.total)}${notes ? `\nUpdate: ${notes}` : ''}\n\nNatureBloom Plant Nursery`;
  return deliverEmail({ to: order.email, subject, text, html });
}

module.exports = {
  sendOrderConfirmation,
  sendDeliveryStatusNotification,
  hasRealSmtp
};
