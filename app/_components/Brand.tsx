import Link from "next/link";
import { ConciergeBell } from "lucide-react";

export default function Brand() {
  return (
    <Link href="/" className="wordmark">
      <ConciergeBell strokeWidth={1.7} size={34} />
      Domus
    </Link>
  );
}
