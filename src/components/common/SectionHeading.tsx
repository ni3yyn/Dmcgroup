
export function SectionHeading({ title, text }: { eyebrow?: string; title: string; text: string }) {
  return <div className="section-heading">
    <div className="section-heading-main"><h2>{title}</h2><p>{text}</p></div>
  </div>;
}
