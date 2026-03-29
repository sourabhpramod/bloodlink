const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendMatchEmail({ donorEmail, donorName, bloodGroup, hospitalName, contactNumber, urgencyLevel, unitsNeeded, notes }) {
  const urgencyColor = urgencyLevel === 'Emergency' ? '#E84040' : '#27AE60';

  await transporter.sendMail({
    from: `"Blood Link" <${process.env.EMAIL_USER}>`,
    to: donorEmail,
    subject: `🩸 Blood Request Match — ${bloodGroup} needed nearby`,
    html: `
      <div style="font-family:'DM Sans',Arial,sans-serif;max-width:560px;margin:auto;background:#0D0D0D;color:#F5F0E8;border-radius:12px;overflow:hidden">
        
        <div style="background:#C0392B;padding:28px 36px">
          <div style="font-size:22px;font-weight:700;letter-spacing:3px">🩸 BLOOD LINK</div>
          <div style="font-size:13px;opacity:0.8;margin-top:4px">You have a new blood request match</div>
        </div>

        <div style="padding:36px">
          <p style="margin:0 0 8px;font-size:13px;letter-spacing:2px;color:#6B6B6B">HELLO,</p>
          <h2 style="margin:0 0 24px;font-size:24px;font-weight:600">${donorName || 'Donor'}</h2>

          <p style="color:#9B9B9B;line-height:1.7;margin:0 0 28px">
            A hospital near you needs <strong style="color:#F5F0E8">${bloodGroup}</strong> blood. 
            You're seeing this because your blood group matches and you're within range.
          </p>

          <div style="background:#1C1C1C;border-radius:10px;overflow:hidden;margin-bottom:28px">
            
            <div style="display:flex;justify-content:space-between;padding:14px 20px;border-bottom:1px solid #2A2A2A">
              <span style="font-size:11px;letter-spacing:2px;color:#6B6B6B">BLOOD GROUP</span>
              <span style="font-weight:700;color:#C0392B;font-size:18px">${bloodGroup}</span>
            </div>

            <div style="display:flex;justify-content:space-between;padding:14px 20px;border-bottom:1px solid #2A2A2A">
              <span style="font-size:11px;letter-spacing:2px;color:#6B6B6B">URGENCY</span>
              <span style="font-weight:600;color:${urgencyColor}">${urgencyLevel.toUpperCase()}</span>
            </div>

            <div style="display:flex;justify-content:space-between;padding:14px 20px;border-bottom:1px solid #2A2A2A">
              <span style="font-size:11px;letter-spacing:2px;color:#6B6B6B">HOSPITAL</span>
              <span style="font-weight:500">${hospitalName}</span>
            </div>

            <div style="display:flex;justify-content:space-between;padding:14px 20px;border-bottom:1px solid #2A2A2A">
              <span style="font-size:11px;letter-spacing:2px;color:#6B6B6B">CONTACT</span>
              <span style="font-weight:500">${contactNumber}</span>
            </div>

            <div style="display:flex;justify-content:space-between;padding:14px 20px${notes ? ';border-bottom:1px solid #2A2A2A' : ''}">
              <span style="font-size:11px;letter-spacing:2px;color:#6B6B6B">UNITS NEEDED</span>
              <span style="font-weight:500">${unitsNeeded}</span>
            </div>

            ${notes ? `
            <div style="padding:14px 20px">
              <span style="font-size:11px;letter-spacing:2px;color:#6B6B6B;display:block;margin-bottom:6px">NOTES</span>
              <span style="color:#F5F0E8">${notes}</span>
            </div>` : ''}

          </div>

          <p style="color:#6B6B6B;font-size:13px;line-height:1.6;margin:0">
            Log in to your Blood Link dashboard to accept or decline this request.
          </p>
        </div>

        <div style="padding:20px 36px;border-top:1px solid #1C1C1C;font-size:11px;color:#6B6B6B;text-align:center">
          © Blood Link · You received this because your blood group matched a nearby request.
        </div>

      </div>
    `,
  });
}

module.exports = { sendMatchEmail };