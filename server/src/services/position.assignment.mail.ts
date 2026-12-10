import { jobseekerAssignmentTextTemplate } from "../email-templates/jobseeker-assignment-txt.js";
import { jobseekerAssignmentHtmlTemplate } from "../email-templates/jobseeker-assignment-html.js";
import { jobseekerRemovalHtmlTemplate } from "../email-templates/jobseeker-removal-html.js";
import { jobseekerRemovalTextTemplate } from "../email-templates/jobseeker-removal-txt.js";

// The two mails a position assignment sends to the jobseeker, built from what the route already looked up:
// no database, no network. Moved out of routes/positions.ts unchanged (R-8s); the route fetches the
// candidate's address and the handbook, passes the sender address it got from getAssignmentFromEmail(),
// and hands the result to emailNotifier.

export function buildAssignmentEmail({
  candidateName,
  position,
  candidateEmail,
  from,
  handbookAttachment,
  attachHandbook,
}: {
  candidateName: string | undefined;
  position: any;
  candidateEmail: string;
  from: string;
  handbookAttachment: Record<string, string> | null;
  attachHandbook: boolean;
}) {
  // Prepare variables for template
  const templateVars = {
    jobseeker_first_name: candidateName?.split(" ")[0] || "Candidate",
    title: position?.title || "",
    client_name: position?.client_name || "",
    street_address: position?.street_address || "",
    city: position?.city || "",
    province: position?.province || "",
    postal_code: position?.postal_code || "",
    employment_type: position?.employment_type || "",
    employment_term: position?.employment_term || "",
    start_date: position?.start_date || "",
    end_date: position?.end_date || "",
    position_category: position?.position_category || "",
    experience: position?.experience || "",
    payrate_type: position?.payrate_type || "",
    regular_pay_rate: position?.regular_pay_rate || "",
    premium_pay_rate: position?.premium_pay_rate || "",
    task_time: position?.task_time || "",
  };
  // Use template functions
  const html = jobseekerAssignmentHtmlTemplate(templateVars);
  const text = jobseekerAssignmentTextTemplate(templateVars);
  // Extract subject (first line from text template)
  const [subjectLine, ...bodyLines] = text.split("\n");
  const subject = subjectLine.replace("Subject:", "").trim();

  // Prepare email data with attachment if available
  const emailData: any = {
    to: candidateEmail,
    from,
    subject,
    text: bodyLines.join("\n").trim(),
    html,
  };

  // Add attachment if handbook was downloaded successfully
  if (handbookAttachment) {
    emailData.attachments = [handbookAttachment];
    console.log("[EmailNotifier] Added employee handbook attachment to email");
  } else if (attachHandbook) {
    console.log(
      "[EmailNotifier] No handbook attachment available, sending email without attachment"
    );
  }

  return emailData;
}

export function buildRemovalEmail({
  candidateName,
  position,
  candidateEmail,
  from,
}: {
  candidateName: string | undefined;
  position: any;
  candidateEmail: string;
  from: string;
}) {
  // Prepare variables for template
  const templateVars = {
    jobseeker_first_name: candidateName?.split(" ")[0] || "Candidate",
    title: position?.title || "",
    city: position?.city || "",
    province: position?.province || "",
    employment_type: position?.employment_type || "",
    employment_term: position?.employment_term || "",
    start_date: position?.start_date || "",
    end_date: position?.end_date || "",
    position_category: position?.position_category || "",
    experience: position?.experience || "",
    number_of_positions: position?.number_of_positions || "",
  };
  const html = jobseekerRemovalHtmlTemplate(templateVars);
  const text = jobseekerRemovalTextTemplate(templateVars);
  // Extract subject (first line from text template)
  const [subjectLine, ...bodyLines] = text.split("\n");
  const subject = subjectLine.replace("Subject:", "").trim();
  return {
    to: candidateEmail,
    from,
    subject,
    text: bodyLines.join("\n").trim(),
    html,
  };
}
