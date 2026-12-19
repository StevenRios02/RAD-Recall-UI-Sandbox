import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import styles from "./coming-soon.module.css";
import { WaitlistForm } from "./waitlist-form";

export const metadata: Metadata = {
  title: "RAD Recall | Coming Soon",
  description: "A focused way to prepare for the ARRT Radiography exam.",
};

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <section className={styles.hero} aria-labelledby="coming-soon-title">
          <h1 className={styles.visuallyHidden} id="coming-soon-title">
            Coming soon
          </h1>
          <figure className={styles.heroArtwork}>
            <Image
              className={styles.mockupImage}
              src="/radrecall/coming-soon-hero-art.png"
              alt=""
              width={1536}
              height={669}
              preload
              sizes="(max-width: 1536px) 100vw, 1536px"
            />
            <figcaption className={styles.visuallyHidden}>
              RAD Recall logo. Radiography exam preparation. Cram less. Recall
              more. A smarter way to prepare for the ARRT Radiography exam.
              Concept preview: a study app displayed on a laptop and phone.
            </figcaption>
          </figure>
        </section>

        <section className={styles.signup} aria-labelledby="waitlist-title">
          <div className={styles.signupCopy}>
            <p className={styles.sectionEyebrow}>RAD Recall updates</p>
            <h2 id="waitlist-title">Join the email waitlist</h2>
            <p>
              Get occasional email about the RAD Recall launch and waitlist.
              Joining does not create an account or provide beta access.
              Questions or removal requests: email{" "}
              <a href="mailto:support@radrecallapp.com">support@radrecallapp.com</a>.
            </p>
          </div>
          <WaitlistForm />
        </section>

        <footer className={styles.footer}>
          <span>RAD Recall</span>
          <Link className={styles.privacyLink} href="/privacy">
            Privacy notice
          </Link>
          <span>Focused radiography exam preparation</span>
        </footer>
      </div>
    </main>
  );
}
