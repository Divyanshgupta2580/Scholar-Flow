export function BrandFooter({ className = "" }: { className?: string }) {
  return (
    <footer
      className={`border-t border-[rgba(148,163,184,0.16)] py-5 text-xs text-[#7785A8] ${className}`.trim()}
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#AAB5D1]">ScholarFlow</span>
          <span aria-hidden="true">•</span>
          <span>Learn • Ask • Achieve</span>
        </div>
        <p>AI-powered academic knowledge workspace</p>
      </div>
    </footer>
  );
}
