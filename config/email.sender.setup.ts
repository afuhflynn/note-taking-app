import { resend, RESEND_FROM_EMAIL } from "./resend.config";

export const sendEmail = async (
  to: string,
  subject: string,
  htmlContent: string,
  headers: {
    "X-Category": string;
  },
  attachments?: Array<{
    filename: string;
    path?: string;
    content?: string;
    cid?: string;
    contentType?: string;
  }>,
): Promise<void> => {
  try {
    const data = await resend.emails.send({
      from: RESEND_FROM_EMAIL,
      to,
      subject,
      html: htmlContent,
      headers,
      attachments,
    });
    console.log("Email sent successfully!", data);
  } catch (error: any | { message: string }) {
    console.error("Error sending email:", error);
  }
};
