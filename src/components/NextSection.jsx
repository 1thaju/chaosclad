import { useState } from 'react';

/**
 * NextSection
 * A drop announcement layout with a strong central headline, email
 * capture form, and a single Instagram social call-to-action.
 */
export default function NextSection() {
  const [email, setEmail] = useState('');
  const [popover, setPopover] = useState({
    visible: false,
    title: '',
    body: '',
    type: 'success',
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setPopover({
        visible: true,
        title: 'Hold up.',
        body: 'Enter your email to be notified when Drop 001 lands.',
        type: 'error',
      });
      return;
    }

    setPopover({
      visible: true,
      title: "You're in.",
      body: `We'll email ${trimmedEmail} the moment Drop 001 goes live.`,
      type: 'success',
    });
  };

  return (
    <section className="next-section">
      <div className="next-section__panel">
        <p className="next-section__eyebrow">THE CHAOS IS CONTINUING.</p>
        <h2>CHAOSCLAD</h2>
        <p className="next-section__subheading">Stay Awake. Become Chaos.</p>

        <div className="next-section__status">
          <span className="next-section__drop">DROP 001</span>
          <span className="next-section__coming">COMING SOON</span>
        </div>

        <form className="next-section__form" onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Enter your email"
            aria-label="Email for drop notification"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button type="submit">Notify me</button>
        </form>

        {popover.visible && (
          <div
            className={`next-section__popover next-section__popover--${popover.type}`}
            role="status"
            aria-live="polite"
          >
            <div className="next-section__popover__content">
              <div className="next-section__popover__icon" aria-hidden="true">
                {popover.type === 'success' ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M20 6.5L9 17.5 4 12.5" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M12 7.5v4.5" strokeLinecap="round" />
                    <path d="M12 16.5h.01" />
                  </svg>
                )}
              </div>

              <div className="next-section__popover__text">
                <strong className="next-section__popover__title">{popover.title}</strong>
                <p className="next-section__popover__body">{popover.body}</p>
              </div>
            </div>
          </div>
        )}

        <div className="next-section__social">
          <a
            href="https://www.instagram.com/chaosclad?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw=="
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 2.163c3.204 0 3.584.012 4.849.07 1.366.062 2.633.343 3.608 1.319.976.976 1.257 2.243 1.319 3.608.058 1.265.07 1.645.07 4.849s-.012 3.584-.07 4.849c-.062 1.366-.343 2.633-1.319 3.608-.976.976-2.243 1.257-3.608 1.319-1.265.058-1.645.07-4.849.07s-3.584-.012-4.849-.07c-1.366-.062-2.633-.343-3.608-1.319-.976-.976-1.257-2.243-1.319-3.608C2.175 15.584 2.163 15.204 2.163 12s.012-3.584.07-4.849c.062-1.366.343-2.633 1.319-3.608.976-.976 2.243-1.257 3.608-1.319C8.416 2.175 8.796 2.163 12 2.163zm0-2.163C8.741 0 8.332.013 7.052.072 5.773.13 4.627.422 3.678 1.371c-.949.949-1.241 2.095-1.299 3.374C2.013 6.668 2 7.077 2 10.333v3.334c0 3.256.013 3.665.072 4.945.058 1.279.35 2.425 1.299 3.374.949.949 2.095 1.241 3.374 1.299 1.28.059 1.688.072 4.945.072s3.665-.013 4.945-.072c1.279-.058 2.425-.35 3.374-1.299.949-.949 1.241-2.095 1.299-3.374.059-1.28.072-1.688.072-4.945V10.333c0-3.256-.013-3.665-.072-4.945-.058-1.279-.35-2.425-1.299-3.374-.949-.949-2.095-1.241-3.374-1.299C15.665.013 15.256 0 12 0z"/>
              <path d="M12 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a3.999 3.999 0 1 1 0-7.998 3.999 3.999 0 0 1 0 7.998z"/>
              <circle cx="18.406" cy="5.594" r="1.44"/>
            </svg>
            @chaosclad
          </a>
        </div>
      </div>
    </section>
  );
}
