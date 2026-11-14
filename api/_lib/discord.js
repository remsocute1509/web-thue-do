// api/lib/discord.js
// Gửi thông báo đơn hàng mới + thanh toán thành công qua Discord Webhook
// URL được lưu trong .env - không hardcode

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || '';
const DISCORD_ORDER_WEBHOOK_URL = process.env.DISCORD_ORDER_WEBHOOK_URL || DISCORD_WEBHOOK_URL;

/**
 * Gửi embed thông báo thanh toán lên Discord
 * @param {Object} orderData - Thông tin đơn hàng đã thanh toán
 */
export async function sendPaymentNotification(orderData) {
  if (!DISCORD_WEBHOOK_URL) {
    console.warn('[DISCORD] DISCORD_WEBHOOK_URL not set in .env, skipping notification');
    return false;
  }

  const { orderId, amount, content, gateway, time, customerName, email, phone } = orderData;

  const formattedAmount = new Intl.NumberFormat('vi-VN').format(amount || 0);
  const timestamp = new Date().toISOString();

  const embed = {
    title: '✅ Thanh toán thành công!',
    color: 0x00d26a, // xanh lá
    fields: [
      { name: '📋 Mã đơn hàng', value: `\`${orderId || 'N/A'}\``, inline: true },
      { name: '💰 Số tiền', value: `**${formattedAmount} VNĐ**`, inline: true },
      { name: '🏦 Ngân hàng', value: gateway || 'N/A', inline: true },
      { name: '📝 Nội dung CK', value: content ? `\`${content}\`` : 'N/A', inline: false },
    ],
    footer: { text: 'Mochymoon Cosplay Payment System' },
    timestamp,
  };

  // Thêm thông tin khách hàng nếu có
  if (customerName) embed.fields.push({ name: '👤 Khách hàng', value: customerName, inline: true });
  if (email)        embed.fields.push({ name: '📧 Email',      value: email,        inline: true });
  if (phone)        embed.fields.push({ name: '📞 SĐT',        value: phone,        inline: true });
  if (time)         embed.fields.push({ name: '🕐 Thời gian',  value: String(time), inline: false });

  try {
    const res = await fetch(DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MochymoonBot/1.0'
      },
      body: JSON.stringify({ embeds: [embed] }),
    });

    if (res.ok || res.status === 204) {
      console.log(`[DISCORD] Payment notification sent for order ${orderId}`);
      return true;
    } else {
      const errText = await res.text();
      console.error(`[DISCORD] Failed (${res.status}): ${errText}`);
      return false;
    }
  } catch (err) {
    console.error('[DISCORD] Error sending notification:', err.message);
    return false;
  }
}

/**
 * Gửi thông báo đơn hàng MỚI vừa đặt lên Discord (kênh #thông-báo-đơn-hàng)
 * @param {Object} bookingData - Thông tin đơn hàng mới
 */
export async function sendNewBookingNotification(bookingData) {
  if (!DISCORD_ORDER_WEBHOOK_URL) {
    console.warn('[DISCORD] DISCORD_WEBHOOK_URL not set, skipping new booking notification');
    return false;
  }

  const {
    orderId, customerName, email, phone, cccd,
    costumeId, costumeName, rentalDate, returnDate,
    deposit = 0, total = 0, notes = ''
  } = bookingData;

  const fmtDeposit = new Intl.NumberFormat('vi-VN').format(deposit);
  const fmtTotal = new Intl.NumberFormat('vi-VN').format(total);

  const embed = {
    title: '🎀 Đơn hàng mới vừa đặt!',
    color: 0xf472b6, // hồng pastel
    thumbnail: { url: 'https://cdn.discordapp.com/emojis/1234567890.gif' },
    fields: [
      { name: '📋 Mã đơn hàng', value: `\`${orderId || 'N/A'}\``, inline: true },
      { name: '🧾 Trạng thái', value: '⏳ Chờ xác nhận', inline: true },
      { name: '\u200b', value: '\u200b', inline: true },
      { name: '👤 Khách hàng', value: customerName || 'N/A', inline: true },
      { name: '📞 SĐT', value: phone || 'N/A', inline: true },
      { name: '📧 Email', value: email || 'N/A', inline: true },
      { name: '👗 Trang phục', value: `${costumeName || costumeId || 'N/A'}`, inline: false },
      { name: '📅 Ngày thuê', value: rentalDate || 'N/A', inline: true },
      { name: '🔄 Ngày trả', value: returnDate || 'N/A', inline: true },
      { name: '\u200b', value: '\u200b', inline: true },
      { name: '💰 Tiền cọc', value: `**${fmtDeposit} VNĐ**`, inline: true },
      { name: '💳 Tổng tiền', value: `**${fmtTotal} VNĐ**`, inline: true },
    ],
    footer: { text: '🌸 Mochimoon Cosplay Studio • Hệ thống đặt đồ tự động' },
    timestamp: new Date().toISOString(),
  };

  if (notes && notes.trim()) {
    embed.fields.push({ name: '📝 Ghi chú', value: notes.trim(), inline: false });
  }

  if (cccd) {
    embed.fields.push({ name: '🪪 CCCD', value: `||${cccd}||`, inline: true });
  }

  try {
    const res = await fetch(DISCORD_ORDER_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 MochimoonBot/1.0'
      },
      body: JSON.stringify({
        username: '🎀 Mochimoon Studio',
        content: '✨ **Có đơn hàng mới!** Vui lòng kiểm tra và xác nhận.',
        embeds: [embed]
      }),
    });

    if (res.ok || res.status === 204) {
      console.log(`[DISCORD] New booking notification sent for order ${orderId}`);
      return true;
    } else {
      const errText = await res.text();
      console.error(`[DISCORD] New booking failed (${res.status}): ${errText}`);
      return false;
    }
  } catch (err) {
    console.error('[DISCORD] Error sending new booking notification:', err.message);
    return false;
  }
}

/**
 * Gửi thông báo lỗi hệ thống lên Discord
 */
export async function sendSystemAlert(message, details = '') {
  if (!DISCORD_WEBHOOK_URL) return false;

  const embed = {
    title: '⚠️ System Alert',
    color: 0xff4444,
    description: message,
    fields: details ? [{ name: 'Details', value: `\`\`\`${details.slice(0, 1000)}\`\`\`` }] : [],
    timestamp: new Date().toISOString(),
    footer: { text: 'Mochymoon Cosplay System' },
  };

  try {
    await fetch(DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [embed] }),
    });
    return true;
  } catch (err) {
    console.error('[DISCORD] Alert error:', err.message);
    return false;
  }
}
