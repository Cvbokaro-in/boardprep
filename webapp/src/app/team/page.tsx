import Link from "next/link";
import type { Metadata } from "next";
import "@/styles/arc.css";
import "@/styles/team.css";
import TeamHeader from "@/components/landing/TeamHeader";
import TeamMap from "@/components/landing/TeamMap";
import LandingThemeToggle from "@/components/landing/LandingThemeToggle";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Team | BoardPrep",
  description: "The student-led team and mentor behind BoardPrep.",
};

const SCHOOL = "Chinmaya Vidyalaya, Bokaro Steel City";

export default function TeamPage() {
  return (
    <main className="arc tm-page">
      <TeamHeader />

      <TeamMap />

      <footer className="arc-foot tm-foot">
        <div className="arc-wrap arc-foot-in">
          <div className="arc-foot-brand">
            <b>BoardPrep</b>
            <p>Board exam practice for Class 10 and Class 12.</p>
          </div>
          <nav aria-label="Footer">
            <div>
              <h4>Product</h4>
              <Link href="/#features">Features</Link>
              <Link href="/#how">How it works</Link>
            </div>
            <div>
              <h4>School</h4>
              <Link href="/#school">Our school</Link>
              <Link href="/team">Team</Link>
            </div>
            <div>
              <h4>Legal</h4>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
            </div>
            <div>
              <h4>Account</h4>
              <Link href="/login">Log in</Link>
            </div>
          </nav>
        </div>
        <div className="arc-wrap tm-foot-bottom">
          <span>
            <Link href="/">Back to home</Link> · © 2026 BoardPrep. Built at {SCHOOL}.
          </span>
          <span className="tm-foot-links">
            <Link href="/terms">Terms</Link>
            <span aria-hidden="true">·</span>
            <Link href="/privacy">Privacy</Link>
          </span>
        </div>
      </footer>

      <LandingThemeToggle />
    </main>
  );
}
