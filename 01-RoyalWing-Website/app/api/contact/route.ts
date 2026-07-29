import nodemailer from "nodemailer";
import { NextResponse } from "next/server";

type ContactPayload = {
  type?: "contact" | "consultation";
  fullName?: string;
  name?: string;
  phone?: string;
  email?: string;
  vehicleBrand?: string;
  serviceRequired?: string;
  service?: string;
  message?: string;
  category?: string;
};

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || user;
  const to = process.env.CONTACT_TO?.trim() || "info@royalwing.org";

  return { host, port, user, pass, from, to };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ContactPayload;
    const formType = body.type === "consultation" ? "consultation" : "contact";

    const fullName = String(body.fullName ?? body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = String(body.email ?? "").trim();
    const message = String(body.message ?? "").trim();
    const vehicleBrand = String(body.vehicleBrand ?? "").trim();
    const serviceRequired = String(
      body.serviceRequired ?? body.service ?? "",
    ).trim();
    const category = String(body.category ?? "").trim() || "General";
    const submittedAt = new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Dubai",
      dateStyle: "full",
      timeStyle: "short",
    });

    if (!fullName || !phone || !email || !message) {
      return NextResponse.json(
        { ok: false, error: "All required fields must be filled." },
        { status: 400 },
      );
    }

    if (formType === "consultation" && (!vehicleBrand || !serviceRequired)) {
      return NextResponse.json(
        { ok: false, error: "All fields are required." },
        { status: 400 },
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const { host, port, user, pass, from, to } = getSmtpConfig();

    if (!host || !user || !pass || !from) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Email service is not configured. Add SMTP credentials to .env.local.",
        },
        { status: 503 },
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const safe = {
      fullName: escapeHtml(fullName),
      phone: escapeHtml(phone),
      email: escapeHtml(email),
      message: escapeHtml(message),
      vehicleBrand: escapeHtml(vehicleBrand),
      serviceRequired: escapeHtml(serviceRequired),
      category: escapeHtml(category),
      submittedAt: escapeHtml(submittedAt),
    };

    const isConsultation = formType === "consultation";
    const subject = isConsultation
      ? `Royal Wing Consultation — ${fullName}${vehicleBrand ? ` (${vehicleBrand})` : ""}`
      : "New Contact Enquiry - Royal Wing Auto Garage";

    const html = isConsultation
      ? `
      <div style="font-family: Arial, sans-serif; color: #111;">
        <h2 style="color:#F65F06;margin:0 0 16px;">New Brand Consultation Enquiry</h2>
        <p><strong>Category:</strong> ${safe.category}</p>
        <p><strong>Full Name:</strong> ${safe.fullName}</p>
        <p><strong>Phone Number:</strong> ${safe.phone}</p>
        <p><strong>Email:</strong> ${safe.email}</p>
        <p><strong>Vehicle Brand:</strong> ${safe.vehicleBrand}</p>
        <p><strong>Service Required:</strong> ${safe.serviceRequired}</p>
        <p><strong>Message:</strong></p>
        <p style="white-space:pre-wrap;">${safe.message}</p>
        <p style="margin-top:20px;color:#666;"><strong>Date &amp; Time:</strong> ${safe.submittedAt}</p>
      </div>
    `
      : `
      <div style="font-family: Arial, sans-serif; color: #111; line-height: 1.6;">
        <h2 style="color:#F65F06;margin:0 0 16px;">New Contact Enquiry - Royal Wing Auto Garage</h2>
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><strong>Full Name</strong></td><td style="padding:8px 0;border-bottom:1px solid #eee;">${safe.fullName}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><strong>Phone Number</strong></td><td style="padding:8px 0;border-bottom:1px solid #eee;">${safe.phone}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><strong>Email</strong></td><td style="padding:8px 0;border-bottom:1px solid #eee;">${safe.email}</td></tr>
          ${
            serviceRequired
              ? `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><strong>Service</strong></td><td style="padding:8px 0;border-bottom:1px solid #eee;">${safe.serviceRequired}</td></tr>`
              : ""
          }
          <tr><td style="padding:8px 0;border-bottom:1px solid #eee;vertical-align:top;"><strong>Message</strong></td><td style="padding:8px 0;border-bottom:1px solid #eee;white-space:pre-wrap;">${safe.message}</td></tr>
          <tr><td style="padding:8px 0;"><strong>Date &amp; Time</strong></td><td style="padding:8px 0;">${safe.submittedAt}</td></tr>
        </table>
      </div>
    `;

    const textLines = [
      isConsultation
        ? "New Brand Consultation Enquiry"
        : "New Contact Enquiry - Royal Wing Auto Garage",
      "",
      `Full Name: ${fullName}`,
      `Phone Number: ${phone}`,
      `Email: ${email}`,
    ];

    if (isConsultation) {
      textLines.push(`Category: ${category}`);
      textLines.push(`Vehicle Brand: ${vehicleBrand}`);
      textLines.push(`Service Required: ${serviceRequired}`);
    } else if (serviceRequired) {
      textLines.push(`Service: ${serviceRequired}`);
    }

    textLines.push("", "Message:", message, "", `Date & Time: ${submittedAt}`);

    await transporter.sendMail({
      from,
      to,
      replyTo: email,
      subject,
      text: textLines.join("\n"),
      html,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[contact API]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to send enquiry. Please try again later." },
      { status: 500 },
    );
  }
}
