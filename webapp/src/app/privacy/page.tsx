import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactCard, type LegalSection } from "@/components/legal/LegalPage";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Privacy Policy | BoardPrep",
  description: "What BoardPrep, the platform of Chinmaya Vidyalaya, Bokaro, collects about students and teachers, why, and your rights.",
};

const sections: LegalSection[] = [
  {
    id: "who",
    title: "Who we are and what this covers",
    body: (
      <>
        <p>
          BoardPrep is run by <strong>Chinmaya Vidyalaya, Bokaro</strong> (“CV Bokaro”, “the school”, “we”). For the personal information
          described here, the school decides why and how it is used, which makes the school the “data fiduciary” under India’s Digital
          Personal Data Protection Act, 2023 (the “DPDP Act”).
        </p>
        <p>
          This policy applies to everyone who uses BoardPrep: students of Class 10 and 12, teachers and administrators. Most users are
          students under 18, so we explain things plainly and handle their information with extra care. See also our{" "}
          <Link href="/terms">Terms of Service</Link>.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "What information we collect",
    body: (
      <>
        <p>We collect only what BoardPrep needs to work. Here is everything, by kind:</p>
        <table>
          <thead>
            <tr><th>Kind</th><th>What it includes</th></tr>
          </thead>
          <tbody>
            <tr><td>Account</td><td>Full name, school email, registration number (students) or Employee ID (teachers), role, class (10 or 12), section, and for teachers the subject and the classes they teach. This comes from the school’s roster.</td></tr>
            <tr><td>Signing in</td><td>The 6-digit code we email you, when you last signed in, and a signed “keep me signed in” cookie that lasts 3 days.</td></tr>
            <tr><td>Mock tests</td><td>Your answers, scores, start and finish times, saved progress, and the number of times you left full screen during a test (warnings).</td></tr>
            <tr><td>Daily practice</td><td>Your answers to the Question of the Day, and which revision sheets and previous-year papers you opened.</td></tr>
            <tr><td>Time and streak</td><td>The seconds you spend actively using BoardPrep each day (not what you do in other tabs or apps), and from that your streak and points.</td></tr>
            <tr><td>Doubts</td><td>The doubts you write (with class and subject), their status, and your teacher’s answer.</td></tr>
            <tr><td>AI tutor</td><td>Your questions and the AI’s replies, with your class. Photos or PDFs you attach are sent to Google for that one reply, and are <strong>not</strong> saved by us.</td></tr>
            <tr><td>Suspensions</td><td>If an account is suspended: the reason, who did it and when.</td></tr>
            <tr><td>Teacher content</td><td>What teachers upload or post: papers, revision sheets, tests and answer keys, announcements, and the Question of the Day.</td></tr>
            <tr><td>Technical and security</td><td>Your device’s IP address and browser details, which reach our servers with every request. We use the IP address to limit repeated sign-in attempts and stop abuse. For successful sign-ins, we keep the account, role, full IP address, time and sign-in method in a log that administrators can review. These login records are retained indefinitely. Our hosting provider may also keep ordinary server logs.</td></tr>
          </tbody>
        </table>
        <p>We do not ask for your phone number, address, photo, location, date of birth, Aadhaar or any ID number other than your school registration number or Employee ID.</p>
      </>
    ),
  },
  {
    id: "not",
    title: "What we do not do",
    body: (
      <ul>
        <li>We show <strong>no advertisements</strong> and do not build advertising profiles.</li>
        <li>We do <strong>not sell</strong> or rent personal information, ever.</li>
        <li>We use <strong>no analytics or tracking tools</strong> from advertisers or social networks. The fonts are bundled with the site, so your browser does not contact Google to load them.</li>
        <li>We never use your camera, microphone, contacts or location.</li>
        <li>We do not read what you do in other tabs or apps. We only know whether a BoardPrep page is open and being used.</li>
      </ul>
    ),
  },
  {
    id: "why",
    title: "Why we use your information",
    body: (
      <>
        <p>We use it only for learning at the school:</p>
        <ul>
          <li>to let you sign in, keep your account safe, and show you the right class’s papers, tests and announcements;</li>
          <li>to run and mark mock tests, show you your results, and let teachers see how a class is doing;</li>
          <li>to count your streak and work out the class rank, so steady practice is rewarded;</li>
          <li>to answer your doubts and your AI questions;</li>
          <li>to keep tests fair, including the full-screen warnings and the automatic suspension after three;</li>
          <li>to fix problems, prevent misuse, keep BoardPrep running, and keep school records;</li>
          <li>to follow the law.</li>
        </ul>
        <p>
          We rely on your consent, given through the school when you receive an account (for students under 18, through a parent or
          guardian), and on uses the DPDP Act allows for a school’s educational work. We will ask again before using information for
          anything new.
        </p>
      </>
    ),
  },
  {
    id: "see",
    title: "Who can see what",
    body: (
      <>
        <table>
          <thead>
            <tr><th>Who</th><th>What they can see</th></tr>
          </thead>
          <tbody>
            <tr><td>You</td><td>All of your own information.</td></tr>
            <tr><td>Your classmates</td><td>Your name, points, streak and rank on the class board, and the section. They cannot see your marks, answers, doubts or AI chats.</td></tr>
            <tr><td>Teachers</td><td>Student results, answers, activity and ranks, doubts, and AI tutor chats. They can answer doubts and post announcements.</td></tr>
            <tr><td>Administrators</td><td>Everything above, plus the ability to manage accounts, classes, suspensions and content, and to review successful sign-in history including account, IP address, time and sign-in method.</td></tr>
            <tr><td>Nobody else</td><td>People outside the school cannot see student information, and files in storage are private to signed-in users.</td></tr>
          </tbody>
        </table>
        <div className="legal-note">Because teachers can read AI tutor chats and doubts, please keep them about your studies, and do not write personal or private details in them. BoardPrep also records when you come online and how long you spend on each screen, test, paper and revision sheet, which administrators can see. AI tutor messages that are off topic, unsafe or not in English or Hinglish are flagged to administrators, and stay on record even if you clear the chat.</div>
      </>
    ),
  },
  {
    id: "share",
    title: "Who we share it with",
    body: (
      <>
        <p>
          Running a website needs outside companies. They handle information only to provide their service to us, under their own terms. The
          kinds of provider are:
        </p>
        <ul>
          <li><strong>Hosting and network providers</strong>, which run the BoardPrep website and deliver it to your device.</li>
          <li><strong>A database, sign-in and file-storage provider</strong>, which keeps accounts, results and uploaded files.</li>
          <li><strong>An email delivery provider</strong>, which sends your 6-digit sign-in codes.</li>
          <li><strong>Google</strong>, whose Gemini AI service answers AI tutor questions and helps teachers draft test questions (see the next section).</li>
        </ul>
        <p>
          The school may change these providers over time, for example to run BoardPrep on its own computers. Some providers store information
          on servers outside India. We will also share information if the law, a court or a government authority requires it, or to protect someone’s safety.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "The AI features",
    body: (
      <>
        <p>
          When you ask the AI tutor something, we send Google <strong>your question, your class level and any photo or PDF you attached</strong>,
          and Google sends back a reply. When a teacher uses the question-drafting helper, the files they upload are sent the same way.
        </p>
        <ul>
          <li>We save the text of your question and the reply. We do not save the attached file.</li>
          <li>Google handles what is sent under its own terms. Please do not include names, phone numbers, addresses or other private details in questions or files.</li>
          <li>AI replies can be wrong. Teachers read and correct any AI-drafted test question before students see it.</li>
          <li>The AI makes no decisions about you. It does not mark tests or choose your rank.</li>
        </ul>
      </>
    ),
  },
  {
    id: "children",
    title: "Children’s information",
    body: (
      <>
        <p>
          Most BoardPrep users are under 18. We therefore: collect only what is needed for their schooling; never show advertising to them or
          build profiles for advertising; never track them for anything other than their own learning progress; and keep what other students can see
          to a name, points, streak and rank. Their parents or guardians can contact the school about their child’s information at any time.
        </p>
        <p>The rank and streak are shown to classmates to encourage practice. If a student or parent is uncomfortable with this, contact the school and we will look at it.</p>
      </>
    ),
  },
  {
    id: "keep",
    title: "How long we keep information",
    body: (
      <>
        <ul>
          <li><strong>Accounts, results and learning activity:</strong> while the student is at the school, and for up to one year after they leave or finish Class 12. After that we delete them or make them anonymous.</li>
          <li><strong>Doubts and AI tutor chats:</strong> kept with the account and deleted along with it.</li>
          <li><strong>Suspension records:</strong> kept with the account, and for school records afterwards where needed.</li>
          <li><strong>Login audit records:</strong> account, role, IP address, sign-in method and timestamp are retained indefinitely, including after an account is removed.</li>
          <li><strong>Sign-in cookie:</strong> 3 days. Emailed codes expire after a short time.</li>
          <li><strong>Server logs:</strong> kept by our hosting provider for a short period only.</li>
        </ul>
        <p>We may keep something longer if the law requires, or for a dispute or investigation that is still open.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we keep it safe",
    body: (
      <>
        <ul>
          <li>There are no passwords to steal. Sign-in uses one-time codes emailed to you.</li>
          <li>The “keep me signed in” cookie is signed and cannot be read by scripts in your browser.</li>
          <li>The database lets each person see only what their role needs. Students cannot read other students’ data.</li>
          <li>Uploaded papers and sheets are in private storage, and only signed-in users can open them.</li>
          <li>Repeated sign-in attempts and heavy AI use are limited, and administrator access needs a separate secret key.</li>
          <li>Accounts can be suspended straight away if something looks wrong.</li>
        </ul>
        <p>
          No system is perfectly safe. If we learn of a breach that affects your information, we will tell the school and the affected people,
          and the authorities if the law requires, as soon as we reasonably can.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights and choices",
    body: (
      <>
        <p>Under the DPDP Act, you (or a parent or guardian, for a child) can ask us to:</p>
        <ul>
          <li>tell you what personal information we hold and how we use it;</li>
          <li>correct information that is wrong or out of date, or complete it;</li>
          <li>erase information we no longer need (we may keep some for school records or where the law requires);</li>
          <li>stop using your information, by withdrawing your consent (BoardPrep may then no longer work for you);</li>
          <li>nominate another person to use your rights if you die or cannot act for yourself;</li>
          <li>answer a complaint, and escalate it to the Data Protection Board of India if you are not satisfied.</li>
        </ul>
        <p>
          To use a right, contact the school using the details below. We may need to check who you are first. We aim to reply within 30
          days. You can also change the theme and “lite mode” in BoardPrep at any time, and clear your browser’s saved data to remove what is stored on your device.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and data stored in your browser",
    body: (
      <>
        <p>BoardPrep keeps a few small items on your device. None is for advertising or tracking.</p>
        <table>
          <thead>
            <tr><th>Item</th><th>What it does</th><th>How long</th></tr>
          </thead>
          <tbody>
            <tr><td>Sign-in cookie (<code>bp_login</code>)</td><td>Keeps you signed in on this device.</td><td>3 days</td></tr>
            <tr><td>Sign-in session</td><td>Saved by our sign-in provider so pages know who you are.</td><td>Until you sign out</td></tr>
            <tr><td>Settings</td><td>Your theme (light or dark), lite mode, and a note that your device is slow.</td><td>Until you clear them</td></tr>
            <tr><td>Saved AI chat</td><td>A copy of your recent AI conversation, so it appears at once.</td><td>Until you clear it</td></tr>
            <tr><td>Page flags</td><td>Remember that the welcome animation and today’s announcement popup were already shown.</td><td>Until you close the tab or sign out</td></tr>
            <tr><td>Offline copies</td><td>A service worker saves pages, the logo and the intro video so BoardPrep can open with a weak connection.</td><td>Until updated or cleared</td></tr>
          </tbody>
        </table>
        <p>Because these items are needed for BoardPrep to work, there is no cookie banner. You can delete them in your browser settings, but you will then be signed out.</p>
      </>
    ),
  },
  {
    id: "links",
    title: "Other websites",
    body: (
      <p>
        Some teacher content may link to other websites, such as a video. We are not responsible for their privacy practices. Please read
        theirs before you share anything.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy as BoardPrep changes or the law changes. The “Last updated” date at the top shows the latest version. For
        important changes we will show a notice on BoardPrep or announce them, and ask for consent again if the law needs it.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact and complaints",
    body: (
      <>
        <p>For questions about this policy, to use any right above, or to make a complaint about how your information is handled, contact the school:</p>
        <ContactCard />
        <p>If you are not happy with our reply, you may complain to the Data Protection Board of India, once it is set up to receive complaints.</p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lead="What BoardPrep collects about students and teachers, why, who can see it, and what you can do about it."
      summary={[
        "We collect only what a school study platform needs: your name, school email, registration number or Employee ID, class, and your learning activity.",
        "No ads, no tracking tools, and we never sell information.",
        "Classmates can see only your name, points, streak and rank. Teachers and administrators can see results, doubts and AI chats.",
        "AI questions, and any file you attach, are sent to Google to get a reply. Attached files are not saved by us.",
        "You or a parent can ask to see, correct or delete your information through the school.",
      ]}
      sections={sections}
      other={{ href: "/terms", label: "Terms of Service" }}
    />
  );
}
