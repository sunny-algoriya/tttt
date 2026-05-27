import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="grid min-h-full place-items-center bg-slate-50 p-6">
      <div className="card max-w-md text-center">
        <p className="text-5xl font-extrabold text-brand-600">404</p>
        <h2 className="mt-2 text-xl font-bold text-slate-900">Page not found</h2>
        <p className="mt-1 text-sm text-slate-500">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/" className="btn-primary mt-6 inline-flex">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
