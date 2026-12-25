import Link from "next/link";

export default function NotFound() {
  return (
    <div className="section container-prose flex flex-col items-center gap-5 text-center">
      <p className="text-eyebrow text-muted">Error 404</p>
      <h1 className="heading-title">This page could not be found</h1>
      <p className="text-muted">
        The piece you were looking for may have moved or is no longer available.
      </p>
      <Link href="/" className="btn btn-primary mt-4">
        Return to the homepage
      </Link>
    </div>
  );
}
