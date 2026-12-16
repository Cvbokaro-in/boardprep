import Link from "next/link";
import Image from "next/image";
import "@/styles/landing.css";
import AnimatedContent from "@/components/reactbits/AnimatedContent/AnimatedContent";
import SplitText from "@/components/reactbits/SplitText/SplitText";
import Icon from "@/components/Icon";
import CountUp from "@/components/reactbits/CountUp/CountUp";
import LandingFx from "@/components/landing/LandingFx";
import LandingHeader from "@/components/landing/LandingHeader";

const SCHOOL = "Chinmaya Vidyalaya, Bokaro Steel City";

const glance = [
  { k: "Classes", v: "10 and 12, CBSE" },
  { k: "Roles", v: "Student, teacher, admin" },
  { k: "Works on", v: "Phone, tablet, laptop" },
  { k: "Status", v: "In use at our school" },
];

const people = [
  {
    cls: "teal",
    icon: "study",
    role: "Students",
    line: "Practise like it counts.",
    points: [
      "Real CBSE past papers and timed mock tests",
      "A new question every school day, with streaks and class rankings",
      "Ask a doubt and get the teacher's answer",
    ],
  },
  {
    cls: "gold",
    icon: "upload",
    role: "Teachers",
    line: "Set it up once.",
    points: [
      "Publish a test or revision sheet and the whole class gets it",
      "Answer doubts from one queue",
      "See who is active and which chapters need another look",
    ],
  },
  {
    cls: "navy",
    icon: "results",
    role: "School leaders",
    line: "See the whole picture.",
    points: [
      "One view of every class: activity, averages, weak chapters",
      "Add students and teachers and assign classes and sections",
      "Separate student, teacher and admin areas, so each person sees only their own",
    ],
  },
] as const;

const steps = [
  { n: "1", h: "Teachers publish", p: "A mock test, a revision sheet or the question of the day, for a class." },
  { n: "2", h: "Students practise", p: "On any phone or laptop, with timed tests, streaks and rankings." },
  { n: "3", h: "The school sees progress", p: "Class averages, active students and weak chapters, as they happen." },
];

// An illustration of the class view, not real data.
const bars = [
  { name: "Electricity", v: 82 },
  { name: "Life processes", v: 71 },
  { name: "Chemical reactions", v: 64 },
  { name: "Light", v: 48 },
];

const qualities = [
  { h: "Simple", p: "One menu and nothing to work out. A student opens it and knows where to start." },
  { h: "Always open", p: "Papers and tests wait for the student, on any evening or holiday before the exam." },
  { h: "Within everyone\u2019s reach", p: "It runs on the phone or laptop a student already has. Nothing to install." },
];

const beats = [
  {
    h: "The problem",
    p: "Past papers, mock tests and answers to doubts sit in different places, and one teacher cannot answer forty students at once.",
    tea: "Like a street where every shop sells one thing and none has everything.",
  },
  {
    h: "Our answer",
    p: "One simple place: real CBSE papers, timed mock tests, revision and a doubts desk, with the teacher one tap away.",
    tea: "Like one stall that serves the whole street.",
  },
  {
    h: "The proof",
    p: `It is already running at ${SCHOOL}, with Class 10 and Class 12 students and their teachers.`,
    tea: "Like the stall that already has its regulars.",
  },
  {
    h: "Why it will last",
    p: "No clutter and no fuss. Students open it, practise, and get on with their day, like a quick cup of chai.",
    tea: "Like a good stall: easy to use, so people keep coming back.",
  },
];

function Cup() {
  return (
    <svg className="land-cup" viewBox="0 0 140 130" aria-hidden="true">
      <path className="steam st1" d="M50 38c-8-9 8-14 0-26" />
      <path className="steam st2" d="M70 38c-8-9 8-14 0-26" />
      <path className="steam st3" d="M90 38c-8-9 8-14 0-26" />
      <path className="cup-body" d="M28 54h76v22a38 38 0 0 1-38 38 38 38 0 0 1-38-38z" />
      <path className="cup-handle" d="M104 62h6a14 14 0 0 1 0 28h-10" />
      <ellipse className="cup-saucer" cx="66" cy="118" rx="52" ry="7" />
    </svg>
  );
}

function Spark({ up }: { up?: boolean }) {
  return (
    <svg className="spark" viewBox="0 0 80 24" aria-hidden="true">
      <polyline points={up ? "0,20 14,17 26,18 40,12 54,13 66,6 80,4" : "0,16 14,12 26,15 40,8 54,10 66,5 80,3"} pathLength={1} />
    </svg>
  );
}

export default function HomePage() {
  return (
    <main className="land">
      <LandingFx />

      <LandingHeader active="idea" />

      {/* hero: the one idea, and what the school gets to see */}
      <section id="home" className="land-hero" aria-label="BoardPrep">
        <span className="land-glow g1" data-float aria-hidden="true" />
        <span className="land-glow g2" data-float aria-hidden="true" />
        <div className="land-wrap land-hero-in">
          <div className="land-hero-copy">
            <SplitText
              tag="h1"
              text="Know how ready your board class is."
              splitType="words"
              effect="rise"
              trigger="load"
              textAlign="left"
              mask={false}
              delay={60}
            />
            <AnimatedContent distance={30} delay={0.45} duration={0.8}>
              <p className="land-lead">
                BoardPrep is one platform where Class 10 and 12 students practise real CBSE papers every day, teachers
                publish tests in minutes, and school leaders see where every class stands.
              </p>
              <div className="land-cta">
                <a className="land-btn" href="#idea">See the idea</a>
                <Link className="land-btn ghost" href="/login">Log in</Link>
              </div>
            </AnimatedContent>
          </div>

          <AnimatedContent distance={50} direction="horizontal" reverse delay={0.25} duration={0.9}>
            <figure className="land-view" data-tilt aria-label="Illustration of the class view">
              <figcaption>
                <span>Class view</span>
                <em>Example, not real data</em>
              </figcaption>
              <div className="land-view-stats">
                <div>
                  <b><CountUp to={86} suffix="%" duration={1.8} delay={0.7} /></b>
                  <small>students active this week</small>
                  <Spark />
                </div>
                <div>
                  <b><CountUp to={71} suffix="%" duration={1.8} delay={0.8} /></b>
                  <small>class average</small>
                  <Spark up />
                </div>
              </div>
              <p className="land-view-h">Readiness by chapter</p>
              <ul>
                {bars.map((b) => (
                  <li key={b.name} className={b.v >= 70 ? "ok" : b.v >= 55 ? "mid" : "low"}>
                    <span>{b.name}</span>
                    <i style={{ ["--w" as string]: `${b.v}%` }} />
                    <b>{b.v}%</b>
                  </li>
                ))}
              </ul>
              <p className="land-view-note">Light needs another look before the exam.</p>
            </figure>
          </AnimatedContent>
        </div>

        <div className="land-wrap">
          <ul className="land-glance" data-reveal>
            {glance.map((g) => (
              <li key={g.k}>
                <small>{g.k}</small>
                <b>{g.v}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* the idea */}
      <section id="idea" className="land-idea" aria-labelledby="idea-h">
        <div className="land-wrap">
          <AnimatedContent distance={40}>
            <h2 id="idea-h">Board practice, in one place, with everyone able to see it.</h2>
          </AnimatedContent>
          <AnimatedContent distance={40} stagger={0.12} duration={0.8}>
            <div className="land-vs" data-reveal>
              <div className="before">
                <h3>Without it</h3>
                <ul>
                  <li>Past papers in one folder, tests on paper</li>
                  <li>Doubts lost in chat groups</li>
                  <li>No clear picture of who is ready</li>
                </ul>
              </div>
              <div className="after">
                <h3>With BoardPrep</h3>
                <ul>
                  <li>Papers, tests, revision and doubts in one place</li>
                  <li>Tests marked the moment they are submitted</li>
                  <li>Every class&rsquo;s progress visible to teachers and school leaders</li>
                </ul>
              </div>
            </div>
          </AnimatedContent>
        </div>
      </section>

      {/* the three people it serves */}
      <section id="people" className="land-sec" aria-labelledby="people-h">
        <div className="land-wrap">
          <AnimatedContent distance={40}>
            <h2 id="people-h">Three people, one platform.</h2>
            <p className="land-intro">Each one gets exactly what they need, and nothing they do not.</p>
          </AnimatedContent>
          <AnimatedContent distance={40} stagger={0.12} duration={0.8}>
            <ul className="land-people3" data-reveal>
              {people.map((p) => (
                <li key={p.role} className={p.cls}>
                  <span className="land-ico"><Icon name={p.icon} size={26} /></span>
                  <small>{p.role}</small>
                  <h3>{p.line}</h3>
                  <ul>
                    {p.points.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </AnimatedContent>
        </div>
      </section>

      {/* the tea-stall pitch */}
      <section id="pitch" className="land-pitch" aria-labelledby="pitch-h">
        <div className="land-wrap">
          <div className="land-pitch-head">
            <AnimatedContent distance={40}>
              <div>
                <h2 id="pitch-h">Our pitch: the tea stall of board-exam practice</h2>
                <p className="land-intro">
                  The best tea stall is simple, always open and within everyone&rsquo;s reach. That is the standard we
                  hold BoardPrep to.
                </p>
                <p className="land-intro">
                  Think of the tea stall at the corner of your street. You need no appointment, no membership and no
                  manual. You walk up, get what you came for, and carry on with your day. Board-exam practice should feel
                  the same.
                </p>
              </div>
            </AnimatedContent>
            <Cup />
          </div>
          <ul className="land-quals" data-reveal>
            {qualities.map((q) => (
              <li key={q.h}>
                <h3>{q.h}</h3>
                <p>{q.p}</p>
              </li>
            ))}
          </ul>
          <ol className="land-beats" data-reveal>
            {beats.map((b, i) => (
              <li key={b.h}>
                <span className="n">{i + 1}</span>
                <h3>{b.h}</h3>
                <p>{b.p}</p>
                <p className="tea">{b.tea}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="land-how" aria-labelledby="how-h">
        <div className="land-wrap">
          <AnimatedContent distance={40}>
            <h2 id="how-h">How it works</h2>
          </AnimatedContent>
          <AnimatedContent distance={40} stagger={0.12} duration={0.8}>
            <ol className="land-steps" data-reveal>
              {steps.map((s) => (
                <li key={s.n}>
                  <span>{s.n}</span>
                  <h3>{s.h}</h3>
                  <p>{s.p}</p>
                </li>
              ))}
            </ol>
          </AnimatedContent>
        </div>
      </section>

      {/* proof: it is running */}
      <section id="school" className="land-school" aria-labelledby="school-h">
        <div className="land-wrap land-school-in">
          <AnimatedContent distance={40}>
            <div className="land-school-row">
              <Image
                className="land-school-logo"
                src="/chinmaya-logo.webp"
                width={280}
                height={480}
                sizes="(max-width: 700px) 96px, 150px"
                alt="Chinmaya Vidyalaya crest"
              />
              <div>
              <h2 id="school-h">Already in use at {SCHOOL}.</h2>
              <p className="land-intro">
                Class 10 and Class 12 students and teachers sign in with their school email and registration number or Employee ID. It
                was built by students of the school with a mentor, in a steel town, for the students who will build
                what comes next.
              </p>
              </div>
            </div>
          </AnimatedContent>
          <div className="land-heat" data-reveal aria-hidden="true" />
        </div>
      </section>

      {/* closing call to action and footer */}
      <section className="land-end" aria-label="Get started">
        <div className="land-wrap">
          <div className="land-close">
            <h2>Want to see it working?</h2>
            <div className="land-cta">
              <Link className="land-btn on-dark" href="/login">Log in</Link>
              <Link className="land-btn ghost on-dark" href="/team">Meet the team</Link>
            </div>
          </div>
          <footer className="land-foot">
            <span>BoardPrep, for Class 10 and Class 12</span>
            <span>
              <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link>
            </span>
          </footer>
        </div>
      </section>
    </main>
  );
}
