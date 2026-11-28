"use client";

import { useState } from "react";
import { whatsappUrl } from "@/lib/storefront/navigation";

const topics = [
  { value: "product", label: "Product availability", message: "Hi iMart, I have a question about product availability." },
  { value: "order", label: "An existing order", message: "Hi iMart, I need help with an existing order." },
  { value: "returns", label: "Returns and support", message: "Hi iMart, I have a question about returns or product support." },
  { value: "business", label: "Business enquiries", message: "Hi iMart, I have a business enquiry." },
];

export function ContactTopics({ number, initialTopic }: { number: string; initialTopic?: string }) {
  const [topic, setTopic] = useState(() => topics.find(item => item.value === initialTopic) ?? topics[0]);
  const href = whatsappUrl(number, topic.message);

  return (
    <>
      <label htmlFor="contact-topic">What can we help you with?</label>
      <select id="contact-topic" value={topic.value} onChange={event => {
        const selected = topics.find(item => item.value === event.target.value);
        if (selected) setTopic(selected);
      }}>
        {topics.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
      </select>
      {href && <p><a className="store-button" href={href} target="_blank" rel="noopener noreferrer">Continue to WhatsApp</a></p>}
    </>
  );
}
