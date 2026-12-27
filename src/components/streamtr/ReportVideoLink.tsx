import { Flag } from "lucide-react";
import { Link } from "react-router-dom";

export function ReportVideoLink({ videoId, className = "", compact = false }: { videoId: string; className?: string; compact?: boolean }) {
  return (
    <Link to={`/yasal-uyari?video=${encodeURIComponent(videoId)}#bildirim`}
      aria-label="Bu videoyu bildir" title="Bu videoyu bildir"
      className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-white/75 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}>
      <Flag aria-hidden="true" className="h-4 w-4" />{!compact && <span>Bildir</span>}
    </Link>
  );
}
