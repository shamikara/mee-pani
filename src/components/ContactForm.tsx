"use client";

import { useState } from "react";

/** Concept contact form: checks the fields, sends nothing. */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
        e.currentTarget.reset();
      }}
    >
      <div className="form-row">
        <label>
          Name
          <input name="name" required autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
      </div>
      <label>
        I&apos;d like to
        <select name="topic" defaultValue="Book a tasting">
          <option>Book a tasting</option>
          <option>Order for a café or hotel</option>
          <option>Ask about gifts</option>
          <option>Something else</option>
        </select>
      </label>
      <label>
        Message
        <textarea name="message" rows={5} required />
      </label>
      <button className="btn" type="submit">
        Send
      </button>
      {sent ? (
        <p className="form-note" role="status">
          Thank you. Mee Pani is a concept site, so this message wasn&apos;t sent anywhere.
        </p>
      ) : null}
    </form>
  );
}
