import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { ContactCard, type LegalSection } from "@/components/legal/LegalPage";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Terms of Service | BoardPrep",
  description: "The rules for using BoardPrep, the board-exam practice platform of Chinmaya Vidyalaya, Bokaro.",
};

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About these terms",
    body: (
      <>
        <p>
          BoardPrep is the board-exam practice platform of <strong>Chinmaya Vidyalaya, Bokaro</strong> (“CV Bokaro”, “the school”, “we”,
          “us”). These Terms of Service (“Terms”) are the rules for using it. By signing in or using BoardPrep you agree to them. If you are
          a student, please read them with a parent or guardian. If you do not agree, please do not use BoardPrep and tell your class
          teacher.
        </p>
        <p>
          BoardPrep is a school service. It is free for CV Bokaro students and staff, it has no advertising, and it is run for teaching and
          learning only.
        </p>
      </>
    ),
  },
  {
    id: "who",
    title: "Who can use BoardPrep",
    body: (
      <>
        <p>There are three kinds of accounts:</p>
        <ul>
          <li><strong>Students</strong> of Class 10 and Class 12 at CV Bokaro, signed in with their school email and registration number.</li>
          <li><strong>Teachers</strong> of CV Bokaro, signed in with their email and Employee ID.</li>
          <li><strong>Administrators</strong>, chosen by the school, who manage accounts, classes and content.</li>
        </ul>
        <p>
          Accounts are for people on the school’s roster. The school decides who gets an account and may remove one at any time, for
          example when a student leaves the school. If you are under 18, your parent or guardian knows that you use BoardPrep through the
          school.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account and signing in",
    body: (
      <>
        <p>
          There is no password. BoardPrep emails you a 6-digit code, and typing it in signs you in. You agree to:
        </p>
        <ul>
          <li>give your own correct email and registration number or Employee ID;</li>
          <li>keep your code and your email inbox private, and never give your code to anyone;</li>
          <li>use only your own account, and not let another person sign in as you or sign in as someone else;</li>
          <li>tell your class teacher or the school at once if you think someone else has used your account.</li>
        </ul>
        <p>
          To save you from asking for a code every time, BoardPrep can remember a device for <strong>3 days</strong>. Do not use that on a
          shared or public computer. When you are done on such a computer, sign out.
        </p>
        <p>You are responsible for what happens under your account, unless someone used it without your permission and you told the school promptly.</p>
      </>
    ),
  },
  {
    id: "services",
    title: "What BoardPrep offers",
    body: (
      <>
        <p>BoardPrep may include any of the following, and the school can add, change or remove features at any time:</p>
        <ul>
          <li>previous-year CBSE question papers and teacher-uploaded revision sheets and videos;</li>
          <li>timed mock tests and a record of your results;</li>
          <li>a Question of the Day posted by your teachers;</li>
          <li>an AI tutor, and (for teachers) an AI helper that drafts test questions;</li>
          <li>a place to write your doubts and read your teachers’ answers;</li>
          <li>announcements from the school and your teachers;</li>
          <li>a streak and a class rank, based on how you use the platform.</li>
        </ul>
        <p>BoardPrep is a study aid. It does not replace your teachers, your textbooks or the official CBSE material.</p>
      </>
    ),
  },
  {
    id: "use",
    title: "How you must behave",
    body: (
      <>
        <p>Use BoardPrep honestly and kindly. You must not:</p>
        <ul>
          <li>cheat, for example by getting answers from another person during a mock test, using several accounts, or sharing test questions or answers;</li>
          <li>post anything abusive, hateful, threatening, sexual, or that bullies, harasses or embarrasses another person;</li>
          <li>post someone else’s private information, or your own private details (phone numbers, addresses, passwords) in doubts or AI chats;</li>
          <li>try to break into BoardPrep, look at other people’s accounts or data, bypass limits, overload the service, or run automated tools against it;</li>
          <li>upload viruses, or files you have no right to share;</li>
          <li>use BoardPrep for anything unrelated to school learning, or for anything unlawful.</li>
        </ul>
        <p>If you find a security problem, please tell the school and do not use it or share it.</p>
      </>
    ),
  },
  {
    id: "tests",
    title: "Mock tests and fair play",
    body: (
      <>
        <p>
          Mock tests are meant to feel like a real exam. While a test is running, BoardPrep asks your device to stay in full screen. Each
          time you leave full screen, BoardPrep counts a <strong>warning</strong> and shows it to you. The warning count is saved with your attempt.
        </p>
        <div className="legal-note">
          <strong>Three warnings in one attempt suspend your account automatically.</strong> The test stops, you are signed out, and the
          reason is saved and shown to you the next time you try to sign in.
        </div>
        <p>
          Warnings are a fair-play aid, not proof of cheating, and they can be set off by accident. If you think a suspension is a mistake,
          speak to your class teacher, who can ask the school to review it.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "The AI tutor and AI-drafted questions",
    body: (
      <>
        <p>BoardPrep uses artificial intelligence (Google’s Gemini) to answer questions and to help teachers draft test questions. You understand and accept that:</p>
        <ul>
          <li><strong>AI can be wrong.</strong> Always check important answers against your textbook or ask your teacher. Do not rely on the AI alone for exam preparation.</li>
          <li>What you type, and any photo or PDF you attach, is sent to Google to produce a reply. Do not include personal details or anything private. See the <Link href="/privacy">Privacy Policy</Link>.</li>
          <li>Your AI questions and the answers are saved, and your teachers and the school’s administrators can read them.</li>
          <li>Only attach material you may share, such as your own notes or textbook pages. Do not attach other people’s private documents.</li>
          <li>Questions drafted by AI for a mock test are only drafts. A teacher must read, correct and publish them. Teachers are responsible for the tests they publish.</li>
          <li>There are limits on how often you can use the AI, so it stays available to everyone.</li>
        </ul>
      </>
    ),
  },
  {
    id: "content",
    title: "What you post and upload",
    body: (
      <>
        <p>
          You keep ownership of what you write (doubts, answers, notes). By posting it on BoardPrep you give CV Bokaro permission to store
          it, show it to the teachers, administrators and (where the feature says so) classmates who are meant to see it, and use it to run
          BoardPrep and help students learn. We do not sell it or use it for advertising.
        </p>
        <p>
          Teachers and administrators who upload papers, revision sheets, videos or books promise that they have the right to share them
          with students, and that they are suitable for school use. The school may remove any content at any time.
        </p>
      </>
    ),
  },
  {
    id: "ip",
    title: "Study material and ownership",
    body: (
      <>
        <p>
          Previous-year question papers belong to the Central Board of Secondary Education (CBSE) and other owners. BoardPrep shows them for
          students’ own study only. Revision sheets, books and videos belong to their authors or to the school.
        </p>
        <p>
          The BoardPrep software, design, logo and name belong to the school and the students and teachers who built it. You may use
          BoardPrep for your own learning. You may not copy, sell, republish or hand out its content or software, or share study material
          outside the school, unless the owner allows it.
        </p>
      </>
    ),
  },
  {
    id: "ranks",
    title: "Streaks, points and rankings",
    body: (
      <>
        <p>
          BoardPrep shows a <strong>streak</strong> (days in a row on which you spent at least 15 minutes on the platform) and a{" "}
          <strong>rank</strong> in your class, worked out from your activity: tests, the Question of the Day, revision sheets and papers
          you opened, and your streak. The aim is to reward steady practice and not only marks.
        </p>
        <ul>
          <li>Your name, points, streak and rank are visible to your classmates on the class board, and to teachers and administrators.</li>
          <li>Time on the platform is counted only while a page is open and you are actively using it. Trying to fake time or activity is cheating.</li>
          <li>The school may change how points are worked out, correct mistakes, or reset a rank, and its decision is final.</li>
          <li>Ranks and streaks have no money value and no prize is promised unless the school announces one.</li>
        </ul>
      </>
    ),
  },
  {
    id: "suspension",
    title: "Suspension and removal",
    body: (
      <>
        <p>
          The school, through teachers and administrators, may suspend or remove an account if these Terms are broken, if cheating or
          misuse is suspected, to protect other users, or because the student has left the school. A suspension always has a written
          reason, which you will see when you try to sign in, together with who suspended you and when.
        </p>
        <p>
          You can ask your class teacher or the school to review a suspension. We may restore the account, or confirm it. Records of a suspension may be kept for the school’s records.
        </p>
      </>
    ),
  },
  {
    id: "availability",
    title: "Availability and changes to the service",
    body: (
      <>
        <p>
          We try to keep BoardPrep running, but we cannot promise that it will always be available, error-free or fast. It may be paused for
          maintenance, or stop working because of the internet, our service providers, or events we cannot control. Parts of BoardPrep may
          work offline from saved copies, and these can be out of date.
        </p>
        <p>The school may add, change or end any feature, or end BoardPrep altogether, with notice where reasonably possible.</p>
      </>
    ),
  },
  {
    id: "privacy",
    title: "Your privacy",
    body: (
      <p>
        How we collect and use your information is explained in our <Link href="/privacy">Privacy Policy</Link>, which is part of these Terms.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and limits on our responsibility",
    body: (
      <>
        <p>
          BoardPrep is provided “as it is” for school practice. We do not promise that using it will give you any particular marks, rank or
          result, that questions, answers or AI replies are always correct, or that the service will be uninterrupted.
        </p>
        <p>
          As far as the law allows, CV Bokaro, its teachers, staff and the students and others who built BoardPrep are not responsible for
          loss that comes from using or not being able to use it, such as lost study time or lost test attempts, or for mistakes in AI replies or in material uploaded
          by others. Nothing in these Terms limits any right you have under law that cannot be limited, and nothing limits responsibility for
          anything that the law says cannot be excluded.
        </p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <>
        <p>These Terms are governed by the laws of India. If you have a complaint, please first raise it with your class teacher or the contact below, so we can try to sort it out fairly and quickly.</p>
        <p>If a dispute cannot be settled that way, the courts at Bokaro, Jharkhand, have jurisdiction.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: (
      <p>
        We may update these Terms from time to time. The “Last updated” date at the top shows the latest version. For important changes we
        will show a notice on BoardPrep or announce them. If you keep using BoardPrep after a change, you accept the new Terms.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <>
        <p>Questions about these Terms, a suspension, or anything on BoardPrep? Contact:</p>
        <ContactCard />
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      lead="The rules for using BoardPrep, written in plain words so every student, parent and teacher can follow them."
      summary={[
        "BoardPrep is the free study platform of Chinmaya Vidyalaya, Bokaro, for Class 10 and 12 students and their teachers.",
        "You sign in with an emailed code. Keep it private, and use only your own account.",
        "Be honest in mock tests: leaving full screen three times suspends your account automatically.",
        "The AI tutor can be wrong, and your AI chats can be read by your teachers. Do not share private details.",
        "Your name, points, streak and rank are visible to your class. The school can suspend or remove an account, always with a written reason.",
      ]}
      sections={sections}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
