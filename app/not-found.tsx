import { ActionLink, PageIntro } from '@/components/site/Editorial';
import styles from '@/components/site/editorial.module.css';

export default function NotFound() {
  return <main id="main-content" tabIndex={-1} className={styles.page}>
    <PageIntro title="PAGE NOT FOUND" eyebrow="404"><p>This page is unavailable. Browse the current lineup for event details.</p></PageIntro>
    <ActionLink href="/events">Explore the lineup</ActionLink>
  </main>;
}
