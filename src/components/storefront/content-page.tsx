import type { ReactNode } from "react";

export function ContentPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: string | null;
  children: ReactNode;
}) {
  return (
    <main className="content-page store-container">
      <header className="page-heading">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </header>
      {children}
    </main>
  );
}

export function ContentBody({ body }: { body: string }) {
  const paragraphs = body.trim().split(/\r?\n(?:[^\S\r\n]*\r?\n)+/);
  return paragraphs.map((paragraph, index) => paragraph && (
    <p className="whitespace-pre-line" key={index}>{paragraph}</p>
  ));
}
